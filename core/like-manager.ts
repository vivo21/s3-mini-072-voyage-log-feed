// Optimistic like controller — the owner of AC2 (rollback on failure) and
// AC3 (300 ms coalescing). It is deliberately wx-free: the page injects an
// api (POST /api/mini/posts/{id}/like), a toast sink and a patch sink, and
// the unit tests inject a virtual clock, so all three behaviours are
// assertable without a simulator.
//
// State model per post: the page data holds { liked, count }; this manager
// only emits optimistic patches through onPatch and requests through
// api.setLike.

import type { LikeState } from "./types";

export const DEFAULT_WINDOW_MS = 300;

export interface LikeApi {
  setLike(postId: string, payload: LikeState): Promise<unknown> | unknown;
}

export interface TimerLike {
  setTimeout(cb: () => void, ms: number): unknown;
  clearTimeout(handle: unknown): void;
}

export interface LikeManagerOptions {
  api: LikeApi;
  onPatch?: (postId: string, next: LikeState) => void;
  toast?: (opts: { title: string; icon?: string }) => void;
  windowMs?: number;
  timer?: TimerLike;
}

interface Entry {
  snapshot: LikeState; // state before the current window opened (AC2 rollback point)
  current: LikeState;  // optimistic state after the latest tap
  seq: number;         // request generation counter (late-failure guard)
  inFlight: boolean;   // a window is open and waiting to send
  timer: unknown;
}

export interface LikeManager {
  tap(postId: string, likedNow: boolean, countNow: number): void;
  getState(postId: string): LikeState | null;
  flushAll(): void;
}

export function createLikeManager(options: LikeManagerOptions): LikeManager {
  const api = options.api;
  const onPatch = options.onPatch || function (): void {};
  const toast = options.toast || function (): void {};
  const windowMs = options.windowMs === undefined ? DEFAULT_WINDOW_MS : options.windowMs;
  const timer: TimerLike = options.timer || {
    setTimeout: (cb, ms) => setTimeout(cb, ms),
    clearTimeout: (h) => {
      if (h) clearTimeout(h as ReturnType<typeof setTimeout>);
    },
  };

  const state = new Map<string, Entry>();

  function ensure(postId: string, liked: boolean, count: number): Entry {
    let e = state.get(postId);
    if (!e) {
      e = {
        snapshot: { liked, count },
        current: { liked, count },
        seq: 0,
        inFlight: false,
        timer: null,
      };
      state.set(postId, e);
    }
    return e;
  }

  function getState(postId: string): LikeState | null {
    const e = state.get(postId);
    return e ? { liked: e.current.liked, count: e.current.count } : null;
  }

  function flush(postId: string): void {
    const e = state.get(postId);
    if (!e || !e.inFlight) return; // already flushed or nothing pending
    e.inFlight = false;
    e.timer = null;
    // AC3: the request body equals the FINAL state of the window
    const want: LikeState = { liked: e.current.liked, count: e.current.count };
    const mySeq = ++e.seq;
    const done = api.setLike(postId, want);
    Promise.resolve(done).then(
      function (): void {
        // success: the optimistic state stands
      },
      function (): void {
        // AC2 rollback. A late failure from an older generation must not
        // clobber a newer window's optimistic state.
        if (mySeq !== e!.seq) return;
        const restored: LikeState = { liked: e!.snapshot.liked, count: e!.snapshot.count };
        e!.current = { liked: restored.liked, count: restored.count };
        onPatch(postId, restored);
        toast({ title: "Like failed, please try again", icon: "none" });
      }
    );
  }

  // The single entry point wired to the card's like button.
  function tap(postId: string, likedNow: boolean, countNow: number): void {
    const e = ensure(postId, likedNow, countNow);
    const nextLiked = !e.current.liked;
    const nextCount = nextLiked ? e.current.count + 1 : e.current.count - 1;
    if (!e.inFlight) {
      // first tap of this window: remember rollback point, start the window
      e.snapshot = { liked: likedNow, count: countNow };
      e.inFlight = true;
      e.timer = timer.setTimeout(function (): void {
        flush(postId);
      }, windowMs);
    }
    // immediate optimistic patch: state AND count flip on tap (ticket)
    e.current = { liked: nextLiked, count: nextCount };
    onPatch(postId, { liked: nextLiked, count: nextCount });
    // taps inside the window intentionally do NOT restart the timer:
    // AC3 requires exactly one request for a burst, and a fixed 300 ms
    // window from the first tap is what "taps within 300 ms" means.
  }

  // Test helper / teardown: force every open window to send now.
  function flushAll(): void {
    state.forEach(function (_e, postId) {
      const entry = state.get(postId)!;
      if (entry.inFlight) {
        timer.clearTimeout(entry.timer);
        flush(postId);
      }
    });
  }

  return { tap, getState, flushAll };
}
