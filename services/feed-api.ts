// The ONLY module the page imports for server access (README documents the
// swap-in point for the real backend). It wraps createFeedStore in promise
// calls shaped exactly like wx.request consumers, so tests can substitute a
// failing transport to drive AC2 without touching the store.

import { createFeedStore, ListQuery, FeedStore } from "./feed-store";
import type { ListResponse, LikeState, Post } from "../core/types";

export interface FeedApi {
  listPosts(query: ListQuery): Promise<ListResponse>;
  getPost(postId: string): Promise<Post | null>;
  deletePost(postId: string): Promise<{ deleted: string }>;
  setLike(postId: string, payload: LikeState): Promise<LikeState>;
}

// transportOverrides let tests force a specific call to reject (AC2 points
// setLike at a rejecting stub); the page itself passes nothing.
export type TransportOverrides = Partial<Record<"listPosts" | "getPost" | "deletePost" | "setLike", (fn: () => unknown) => unknown>>;

export function createFeedApi(store?: FeedStore, transportOverrides?: TransportOverrides): FeedApi {
  const ov = transportOverrides || {};
  const st = store || createFeedStore();

  function call<T>(name: keyof TransportOverrides, fn: () => T): Promise<T> {
    if (ov[name]) return Promise.resolve(ov[name]!(fn)) as Promise<T>;
    return Promise.resolve().then(fn);
  }

  return {
    listPosts(query: ListQuery) {
      return call("listPosts", function () {
        return st.list(query);
      });
    },
    getPost(postId: string) {
      return call("getPost", function () {
        return st.get(postId);
      });
    },
    deletePost(postId: string) {
      return call("deletePost", function () {
        return st.remove(postId);
      });
    },
    setLike(postId: string, payload: LikeState) {
      return call("setLike", function () {
        return st.setLike(postId, payload);
      });
    },
  };
}
