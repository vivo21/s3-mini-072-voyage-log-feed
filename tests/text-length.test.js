// Fold threshold — the card must offer "Full text" exactly when the body
// exceeds six rendered lines. The decision is made on visual width (CJK and
// full-width forms count double, newline counts a full line), because the
// old raw-character rule under-counted Chinese: a 160-character Chinese body
// is ~6.4 lines and was clamped with no way to expand it.

const test = require("node:test");
const assert = require("node:assert/strict");

const { visualLength, needsFullTextToggle, CLAMP_UNITS, NEWLINE_UNITS } = require("../core/text-length");

test("AC1/scope: empty and short bodies need no control", () => {
  assert.equal(visualLength(""), 0);
  assert.equal(needsFullTextToggle(""), false);
  assert.equal(needsFullTextToggle("short body"), false);
});

test("scope: latin body crosses the threshold at exactly CLAMP_UNITS+1", () => {
  assert.equal(visualLength("a".repeat(CLAMP_UNITS)), CLAMP_UNITS);
  assert.equal(needsFullTextToggle("a".repeat(CLAMP_UNITS)), false, "exactly 6 lines stays clamped without control");
  assert.equal(needsFullTextToggle("a".repeat(CLAMP_UNITS + 1)), true);
});

test("scope: a 151-character Chinese body needs the control (old 170-char rule missed it)", () => {
  const zh150 = "航".repeat(150);
  const zh151 = "航".repeat(151);
  assert.equal(visualLength(zh150), 300);
  assert.equal(needsFullTextToggle(zh150), false, "150 CJK chars = 6 lines");
  assert.equal(needsFullTextToggle(zh151), true, "151 CJK chars = 6.04 lines");
  assert.equal(zh151.length > 170, false, "raw length is below the old rule — this is the regression case");
});

test("scope: mixed CJK/latin counts each script by its rendered width", () => {
  // 100 CJK (200 units) + 100 latin (100 units) = 300 -> no control
  const mixed = "航".repeat(100) + "a".repeat(100);
  assert.equal(visualLength(mixed), 300);
  assert.equal(needsFullTextToggle(mixed), false);
  assert.equal(needsFullTextToggle(mixed + "a"), true);
});

test("scope: an explicit newline costs one full line", () => {
  const twoLines = "a".repeat(50) + "\n" + "b".repeat(50);
  assert.equal(visualLength(twoLines), 100 + NEWLINE_UNITS);
  // five 50-char lines + 5 newlines = 250 + 250 = 500 -> control
  const fiveLines = Array.from({ length: 5 }, () => "x".repeat(50)).join("\n");
  assert.equal(visualLength(fiveLines), 250 + 4 * NEWLINE_UNITS);
  assert.equal(needsFullTextToggle(fiveLines), true);
});

test("scope: emoji and full-width punctuation count as double-width", () => {
  assert.equal(visualLength("🙂"), 2);
  assert.equal(visualLength("，"), 2);
  assert.equal(visualLength("a，"), 3);
});
