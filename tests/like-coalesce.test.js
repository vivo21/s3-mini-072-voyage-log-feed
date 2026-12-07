// AC3 — three taps inside 300 ms send exactly ONE request, carrying the
// final state. Uses a virtual clock so the timing is exact, not flaky.

const test = require("node:test");
const assert = require("node:assert/strict");

const { createLikeManager, DEFAULT_WINDOW_MS } = require("../core/like-manager");

function createFakeTimer() {
  let now = 0;
  let nextId = 1;
  const scheduled = new Map();
  return {
    setTimeout(cb, ms) {
      const id = nextId++;
      scheduled.set(id, { at: now + ms, cb });
      return id;
    },
    clearTimeout(handle) {
      scheduled.delete(handle);
    },
    advance(ms) {
      const target = now + ms;
      const due = Array.from(scheduled.entries())
        .filter(([, t]) => t.at <= target)
        .sort((a, b) => a[1].at - b[1].at);
      now = target;
      for (const [id, t] of due) {
        scheduled.delete(id);
        t.cb();
      }
    },
    pendingCount() {
      return scheduled.size;
    },
  };
}

test("AC3: taps at 0 / 120 / 280 ms produce exactly one request with the final state", () => {
  const requests = [];
  const api = {
    setLike(postId, payload) {
      requests.push({ postId, payload });
      return Promise.resolve({ ok: true });
    },
  };
  const timer = createFakeTimer();
  const mgr = createLikeManager({ api, timer });

  // start unliked, count 45
  mgr.tap("post-15", false, 45); // -> liked, 46
  timer.advance(120);
  mgr.tap("post-15", true, 46); // -> unlike, 45
  timer.advance(160); // t = 280 ms, still inside the window
  mgr.tap("post-15", false, 45); // -> liked, 46 (final state)

  assert.equal(requests.length, 0, "no request while the window is open");

  timer.advance(20); // t = 300 ms from the FIRST tap
  assert.equal(requests.length, 1, "exactly one request for the burst");
  assert.equal(requests[0].postId, "post-15");
  assert.deepEqual(requests[0].payload, { liked: true, count: 46 }, "body equals the state after the third tap");
});

test("AC3: the window is fixed from the first tap — a later burst opens a second request", () => {
  const requests = [];
  const api = {
    setLike(postId, payload) {
      requests.push(payload);
      return Promise.resolve({ ok: true });
    },
  };
  const timer = createFakeTimer();
  const mgr = createLikeManager({ api, timer });

  mgr.tap("post-15", false, 45);
  timer.advance(299);
  // tap at 299 ms is still in window 1 (inside 300 ms of the first tap)
  mgr.tap("post-15", true, 46);
  timer.advance(1); // window 1 fires at exactly 300 ms
  assert.equal(requests.length, 1, "the 299 ms tap joined window 1");

  // a tap after the boundary belongs to a new window
  mgr.tap("post-15", false, 45);
  timer.advance(300);
  assert.equal(requests.length, 2, "a burst across the boundary uses two windows");
});

test("AC3: default window is the ticket's 300 ms", () => {
  assert.equal(DEFAULT_WINDOW_MS, 300);
});

test("AC3: different posts keep independent windows", () => {
  const requests = [];
  const api = {
    setLike(postId, payload) {
      requests.push({ postId, payload });
      return Promise.resolve({ ok: true });
    },
  };
  const timer = createFakeTimer();
  const mgr = createLikeManager({ api, timer });

  mgr.tap("post-01", false, 3);
  mgr.tap("post-02", false, 9);
  timer.advance(300);
  assert.equal(requests.length, 2, "one request per post, not one per burst");
  const ids = requests.map((r) => r.postId).sort();
  assert.deepEqual(ids, ["post-01", "post-02"]);
});

test("flushAll forces every open window to send immediately", () => {
  const requests = [];
  const api = {
    setLike(postId, payload) {
      requests.push(payload);
      return Promise.resolve({ ok: true });
    },
  };
  const timer = createFakeTimer();
  const mgr = createLikeManager({ api, timer });
  mgr.tap("post-01", false, 1);
  mgr.tap("post-04", true, 8);
  assert.equal(requests.length, 0);
  mgr.flushAll();
  assert.equal(requests.length, 2);
  assert.equal(timer.pendingCount(), 0, "pending timers cleared by flushAll");
});
