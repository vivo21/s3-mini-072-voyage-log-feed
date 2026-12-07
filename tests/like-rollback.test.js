// AC2 — like request fails: optimistic state and count roll back, toast shown.
// The stub api rejects; the manager must restore the pre-tap snapshot and
// surface a toast. Test file name pins the AC (SOP 4.1).

const test = require("node:test");
const assert = require("node:assert/strict");

const { createLikeManager } = require("../core/like-manager");

// Virtual clock: no real waiting, and timer callbacks are fully observable.
function createFakeTimer() {
  let now = 0;
  let nextId = 1;
  const scheduled = new Map(); // id -> { at, cb }
  return {
    now: () => now,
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

function settle() {
  // drain promise chains (the manager wraps api calls in Promise.resolve)
  return new Promise((r) => setImmediate(r));
}

test("AC2: failed like rolls back liked flag and count, and toasts", async () => {
  const patches = [];
  const toasts = [];
  const requests = [];
  const api = {
    setLike(postId, payload) {
      requests.push({ postId, payload });
      return Promise.reject(new Error("network down"));
    },
  };
  const timer = createFakeTimer();
  const mgr = createLikeManager({
    api,
    onPatch: (postId, next) => patches.push({ postId, next }),
    toast: (opts) => toasts.push(opts),
    timer,
  });

  // optimistic: tap flips state and count immediately
  mgr.tap("post-15", false, 45);
  assert.deepEqual(mgr.getState("post-15"), { liked: true, count: 46 }, "optimistic flip on tap");
  assert.equal(patches.length, 1, "one immediate patch");

  // window closes -> exactly one request
  timer.advance(300);
  assert.equal(requests.length, 1, "one request after the window");
  assert.deepEqual(requests[0].payload, { liked: true, count: 46 });

  // failure -> rollback to pre-tap state + toast
  await settle();
  assert.deepEqual(mgr.getState("post-15"), { liked: false, count: 45 }, "rolled back to pre-tap");
  assert.equal(patches.length, 2, "rollback patch emitted");
  assert.deepEqual(patches[1].next, { liked: false, count: 45 });
  assert.equal(toasts.length, 1, "failure toast shown");
  assert.ok(toasts[0].title.length > 0, "toast has a title");
});

test("AC2: a successful like keeps the optimistic state and toasts nothing", async () => {
  const patches = [];
  const toasts = [];
  const api = { setLike: () => Promise.resolve({ liked: true }) };
  const timer = createFakeTimer();
  const mgr = createLikeManager({
    api,
    onPatch: (p, n) => patches.push(n),
    toast: (o) => toasts.push(o),
    timer,
  });
  mgr.tap("post-02", false, 6);
  timer.advance(300);
  await settle();
  assert.deepEqual(mgr.getState("post-02"), { liked: true, count: 7 });
  assert.equal(toasts.length, 0);
  assert.equal(patches.length, 1, "only the optimistic patch, no rollback");
});

test("AC2: a failed two-tap burst rolls back to the PRE-BURST state, one request", async () => {
  // The rollback point is the state when the window OPENED (first tap), not
  // the state before the last tap. With `if(true)` per tap (moving the
  // snapshot and restarting the timer every tap), this rolls back to the
  // post-tap-1 state and emits two requests — both assertions go red.
  const patches = [];
  const requests = [];
  const api = {
    setLike(postId, payload) {
      requests.push(payload);
      return Promise.reject(new Error("offline"));
    },
  };
  const timer = createFakeTimer();
  const mgr = createLikeManager({
    api,
    onPatch: (p, n) => patches.push(n),
    timer,
  });

  mgr.tap("post-15", false, 45); // -> liked 46
  timer.advance(100);
  mgr.tap("post-15", true, 46); // -> unlike 45 (final = pre-burst)

  timer.advance(350); // covers 300 ms (correct) and a mutant 400 ms window
  assert.equal(requests.length, 1, "the burst sends exactly one request");
  assert.deepEqual(requests[0], { liked: false, count: 45 }, "final state sent");

  await settle();
  assert.deepEqual(mgr.getState("post-15"), { liked: false, count: 45 }, "rollback to the state before the burst opened");
  const last = patches[patches.length - 1];
  assert.deepEqual(last, { liked: false, count: 45 });
});

test("AC2: a failure while the next window is still open cancels that window (no wrong body)", async () => {
  // Sequence: tap A -> request A in flight -> tap B (window open, not yet
  // sent) -> A fails. B's optimistic baseline contains A's unconfirmed
  // effect, so sending B's body would push a state the server never had.
  // Expected: roll back to the state before A, cancel B, exactly one request.
  const requests = [];
  const toasts = [];
  const patches = [];
  let rejectFirst = null;
  const api = {
    setLike(postId, payload) {
      requests.push(payload);
      if (requests.length === 1) {
        return new Promise((_, rej) => {
          rejectFirst = rej;
        });
      }
      return Promise.resolve({ ok: true });
    },
  };
  const timer = createFakeTimer();
  const mgr = createLikeManager({
    api,
    onPatch: (p, n) => patches.push(n),
    toast: (o) => toasts.push(o),
    timer,
  });

  mgr.tap("post-15", false, 45); // -> liked 46
  timer.advance(300); // request A {liked:true,count:46} in flight
  assert.equal(requests.length, 1, "window A flushed");

  mgr.tap("post-15", true, 46); // -> unlike 45, window B open
  assert.deepEqual(mgr.getState("post-15"), { liked: false, count: 45 });

  rejectFirst(new Error("timeout"));
  await settle();

  assert.deepEqual(mgr.getState("post-15"), { liked: false, count: 45 }, "rolled back to pre-A state");
  assert.equal(toasts.length, 1, "one failure toast");
  assert.deepEqual(patches[patches.length - 1], { liked: false, count: 45 }, "rollback patch emitted");

  timer.advance(600); // B's timer must be gone
  assert.equal(requests.length, 1, "cancelled window B sent no request");
  assert.equal(timer.pendingCount(), 0, "no timer left behind");
});

test("AC2: after a successful request, a later failure rolls back to that confirmed state", async () => {
  const requests = [];
  let rejectSecond = null;
  const api = {
    setLike(postId, payload) {
      requests.push(payload);
      if (requests.length === 2) {
        return new Promise((_, rej) => {
          rejectSecond = rej;
        });
      }
      return Promise.resolve({ ok: true });
    },
  };
  const timer = createFakeTimer();
  const mgr = createLikeManager({ api, timer });

  mgr.tap("post-15", false, 0); // -> liked 1
  timer.advance(300); // request 1 resolves, server now has {true,1}
  await settle();

  mgr.tap("post-15", true, 1); // -> unlike 0
  timer.advance(300); // request 2 {false,0} in flight
  rejectSecond(new Error("offline"));
  await settle();

  assert.deepEqual(mgr.getState("post-15"), { liked: true, count: 1 }, "rollback to the confirmed state, not to zero");
});

test("AC2: a late success from an older request cannot overwrite a newer confirmation", async () => {
  // A resolves after B; `confirmed` must stay at B's body. Proven by making
  // a third request fail and checking what it rolls back to.
  const requests = [];
  let resolveA = null;
  let rejectThird = null;
  const api = {
    setLike(postId, payload) {
      requests.push(payload);
      if (requests.length === 1) {
        return new Promise((res) => {
          resolveA = res;
        });
      }
      if (requests.length === 3) {
        return new Promise((_, rej) => {
          rejectThird = rej;
        });
      }
      return Promise.resolve({ ok: true });
    },
  };
  const timer = createFakeTimer();
  const mgr = createLikeManager({ api, timer });

  mgr.tap("post-15", false, 0); // A -> liked 1
  timer.advance(300); // A in flight
  mgr.tap("post-15", true, 1); // B -> unlike 0
  timer.advance(300); // B resolves first: confirmed = {false,0}
  await settle();

  resolveA({ ok: true }); // A resolves late
  await settle();

  mgr.tap("post-15", false, 0); // C -> liked 1
  timer.advance(300);
  rejectThird(new Error("offline"));
  await settle();

  assert.deepEqual(mgr.getState("post-15"), { liked: false, count: 0 }, "rollback target is B, not the late A");
});

test("AC2: late failure from an older request cannot roll back a newer state", async () => {
  const patches = [];
  let first = null;
  const api = {
    setLike(postId, payload) {
      if (!first) {
        // first generation: controllable rejection, resolved much later
        first = { reject: null };
        return new Promise((_, rej) => {
          first.reject = rej;
        });
      }
      return Promise.resolve({ ok: true });
    },
  };
  const timer = createFakeTimer();
  const mgr = createLikeManager({
    api,
    onPatch: (p, n) => patches.push(n),
    timer,
  });

  // window 1: like -> request generation 1 in flight
  mgr.tap("post-15", false, 45);
  timer.advance(300);

  // window 2: unlike -> request generation 2 succeeds fast
  mgr.tap("post-15", true, 46);
  timer.advance(300);
  await settle();
  assert.deepEqual(mgr.getState("post-15"), { liked: false, count: 45 }, "generation 2 stands");

  // the stale generation-1 failure arrives late
  first.reject(new Error("late timeout"));
  await settle();
  assert.deepEqual(mgr.getState("post-15"), { liked: false, count: 45 }, "late failure ignored");
  // no rollback patch beyond the two optimistic ones
  assert.equal(patches.length, 2, "no extra rollback patch from the stale request");
});
