// In-memory mock backend for the four endpoints this page talks to:
//   GET    /api/mini/posts                 -> list({tab, tag, cursor, pageSize})
//   GET    /api/mini/posts/{post_id}       -> get(postId)
//   DELETE /api/mini/posts/{post_id}       -> remove(postId)   (Mine rejected)
//   POST   /api/mini/posts/{post_id}/like  -> setLike(postId, {liked, count})
//
// The page reaches this only through services/feed-api.ts (the documented
// swap-in point). Envelope: { items, has_more, next_cursor }.

import { POSTS } from "../core/mock-data";
import type { ListResponse, LikeState, Post } from "../core/types";

export const DEFAULT_PAGE_SIZE = 10;

export interface ListQuery {
  tab?: "all" | "mine";
  tag?: string;
  cursor?: number;
  pageSize?: number;
}

export interface FeedStore {
  list(query?: ListQuery): ListResponse;
  get(postId: string): Post | null;
  remove(postId: string): { deleted: string };
  setLike(postId: string, payload: LikeState): LikeState;
}

function notFound(postId: string): Error {
  const err = new Error("post not found: " + postId);
  (err as Error & { status?: number }).status = 404;
  return err;
}

export function createFeedStore(initialPosts?: Post[]): FeedStore {
  let posts = (initialPosts || POSTS).slice();

  function matchTab(p: Post, tab: "all" | "mine"): boolean {
    // Mine = the author's own rows (approved + pending + rejected). Filtering
    // by review_status alone would also pull in other members' pending rows
    // if the real backend ever returns them.
    if (tab === "mine") return p.author_is_me;
    // All tab carries approved posts only; pending/rejected rows exist for
    // the author (Mine) but not the public feed.
    return p.review_status === "approved";
  }

  function matchTag(p: Post, tag: string): boolean {
    if (!tag || tag === "all") return true;
    return p.tags.indexOf(tag) > -1;
  }

  function sorted(): Post[] {
    return posts.slice().sort(function (a, b) {
      return b.created_at - a.created_at;
    });
  }

  function list(query?: ListQuery): ListResponse {
    const q = query || {};
    const tab = q.tab || "all";
    const tag = q.tag || "all";
    const pageSize = q.pageSize || DEFAULT_PAGE_SIZE;
    const cursor = q.cursor === undefined ? 0 : q.cursor;
    const filtered = sorted().filter(function (p) {
      return matchTab(p, tab) && matchTag(p, tag);
    });
    const items = filtered.slice(cursor, cursor + pageSize);
    const nextCursor = cursor + items.length;
    return {
      items: items,
      has_more: nextCursor < filtered.length,
      next_cursor: nextCursor,
    };
  }

  function get(postId: string): Post | null {
    for (let i = 0; i < posts.length; i++) {
      if (posts[i].id === postId) return posts[i];
    }
    return null;
  }

  function remove(postId: string): { deleted: string } {
    const before = posts.length;
    posts = posts.filter(function (p) {
      return p.id !== postId;
    });
    if (posts.length === before) throw notFound(postId);
    return { deleted: postId };
  }

  function setLike(postId: string, payload: LikeState): LikeState {
    const p = get(postId);
    if (!p) throw notFound(postId);
    p.liked_by_me = payload.liked;
    p.like_count = payload.count;
    return { liked: p.liked_by_me, count: p.like_count };
  }

  return { list, get, remove, setLike };
}
