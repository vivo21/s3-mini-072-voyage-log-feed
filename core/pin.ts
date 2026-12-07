// AC4 — opening pages/log/feed?post_id=... must pin that post to the top.
// feed page calls the single-post endpoint (GET /api/mini/posts/{post_id}),
// then hands the result to this module with the currently loaded list.

import type { Post } from "./types";

// Returns a NEW array (the page setData-s the result wholesale). The pinned
// item gets highlight: true, which the card renders as a fading outline.
export function pinToFront(loadedPosts: Post[], detailPost: Post | null, postId: string): Post[] {
  if (!detailPost || detailPost.id !== postId) return loadedPosts.slice();
  const rest = loadedPosts.filter(function (p) {
    return p.id !== postId;
  });
  const pinned: Post = Object.assign({}, detailPost, { highlight: true });
  return [pinned].concat(rest);
}

// The highlight fades after 2 s (proposal wording); kept here so the timer
// policy is testable rather than buried in the page.
export const HIGHLIGHT_MS = 2000;
