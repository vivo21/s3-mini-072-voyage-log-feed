// Reverse validation (SOP 4.4): inject one known defect at a time into a
// COPY of the compiled sources, run the test file that should catch it, and
// require a RED result. A mutant that survives means the suite does not pin
// that behaviour. Run: node scripts/mutcheck.cjs
//
// Exit 0 = every mutant was killed. Exit 1 = at least one survived.

const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const SCRATCH = path.join(ROOT, ".mutcheck");

// Each mutant: which compiled file, an exact string swap, the single test
// file expected to fail, and why the defect matters.
const MUTANTS = [
  {
    name: "M1-ac2-no-rollback",
    file: "core/like-manager.js",
    from: "e.current = { liked: restored.liked, count: restored.count };",
    to: "e.current = { liked: e.current.liked, count: e.current.count }; // MUTANT: keep the optimistic state",
    test: "tests/like-rollback.test.js",
    reason: "failed like no longer restores state",
  },
  {
    name: "M2-ac2-rollback-point-follows-last-tap",
    file: "core/like-manager.js",
    from: "e.current = { liked: nextLiked, count: nextCount };",
    to: "e.current = { liked: nextLiked, count: nextCount }; e.confirmed = { liked: nextLiked, count: nextCount }; // MUTANT: rollback point drifts to the last tap",
    test: "tests/like-rollback.test.js",
    reason: "rollback point drifts to the last tap instead of the burst start",
  },
  {
    name: "M3-ac3-send-confirmed-state",
    file: "core/like-manager.js",
    from: "const want = { liked: e.current.liked, count: e.current.count };",
    to: "const want = { liked: e.confirmed.liked, count: e.confirmed.count }; // MUTANT: send the pre-window state",
    test: "tests/like-coalesce.test.js",
    reason: "request no longer carries the final state",
  },
  {
    name: "M4-late-failure-guard-off",
    file: "core/like-manager.js",
    from: "if (mySeq !== e.seq)\n                return;",
    to: "if (false)\n                return; // MUTANT: late failures roll back newer states",
    test: "tests/like-rollback.test.js",
    reason: "generation guard disabled",
  },
  {
    name: "M5-ac4-pin-noop",
    file: "core/pin.js",
    from: "if (!detailPost || detailPost.id !== postId)\n        return loadedPosts.slice();",
    to: "return loadedPosts.slice(); // MUTANT: never pin anything",
    test: "tests/deep-link.test.js",
    reason: "deep link stops moving the post to the top",
  },
  {
    name: "M6-7day-boundary-off-by-one",
    file: "core/relative-time.js",
    from: "if (diff < 7 * DAY)",
    to: "if (diff < 8 * DAY) // MUTANT: day band swallows the first dated day",
    test: "tests/relative-time.test.js",
    reason: "7-day boundary renders the wrong branch",
  },
  {
    name: "M7-grid-5imgs-two-columns",
    file: "core/grid-rule.js",
    from: "if (imageCount <= 4)\n        return 2;",
    to: "if (imageCount <= 6)\n        return 2; // MUTANT: 5-6 images fall to two columns",
    test: "tests/image-grid.test.js",
    reason: "three-column band shrinks",
  },
  {
    name: "M8-fab-overlaps-concierge",
    file: "core/layout.js",
    from: "bottom: exports.CONCIERGE.bottom + exports.CONCIERGE.size + 16,",
    to: "bottom: CONCIERGE.bottom + 8, // MUTANT: FAB drops onto the concierge",
    test: "tests/layout.test.js",
    reason: "floating entries collide",
  },
];

function copyTree(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const name of fs.readdirSync(src)) {
    const s = path.join(src, name);
    const d = path.join(dst, name);
    if (name === ".mutcheck" || name === "node_modules" || name === "evidence") continue;
    if (fs.statSync(s).isDirectory()) copyTree(s, d);
    else fs.copyFileSync(s, d);
  }
}

function main() {
  // compiled output must exist before mutating it
  for (const probe of ["core/like-manager.js", "core/pin.js", "services/feed-store.js"]) {
    if (!fs.existsSync(path.join(ROOT, probe))) {
      console.error("compiled output missing — run: tsc -p tsconfig.json");
      process.exit(2);
    }
  }

  // exact-match sanity: a mutant whose anchor drifted must not silently no-op
  for (const m of MUTANTS) {
    const src = fs.readFileSync(path.join(ROOT, m.file), "utf8");
    if (!src.includes(m.from)) {
      console.error("anchor drift in " + m.name + " — string not found in " + m.file);
      process.exit(2);
    }
  }

  fs.rmSync(SCRATCH, { recursive: true, force: true });
  let killed = 0;
  const survived = [];

  for (const m of MUTANTS) {
    const dir = path.join(SCRATCH, m.name);
    copyTree(ROOT, dir);
    const target = path.join(dir, m.file);
    const src = fs.readFileSync(target, "utf8");
    fs.writeFileSync(target, src.replace(m.from, m.to), "utf8");

    let red = false;
    try {
      execFileSync(process.execPath, ["--test", "tests/*.test.js"], {
        cwd: dir,
        stdio: "pipe",
        env: { ...process.env, MUTCHECK: "1" },
      });
    } catch (e) {
      red = true; // non-zero exit = the suite caught the defect
    }
    if (red) {
      killed += 1;
      console.log("killed   " + m.name + "  (" + m.reason + ")");
    } else {
      survived.push(m);
      console.log("SURVIVED " + m.name + "  (" + m.reason + ") — tests still green!");
    }
  }

  console.log("\n" + killed + "/" + MUTANTS.length + " mutants killed");
  if (survived.length) {
    console.log("survivors: " + survived.map((m) => m.name).join(", "));
    process.exit(1);
  }
  fs.rmSync(SCRATCH, { recursive: true, force: true });
}

main();
