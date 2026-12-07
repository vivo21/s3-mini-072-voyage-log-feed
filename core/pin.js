"use strict";
// AC4 — opening pages/log/feed?post_id=... must pin that post to the top.
// feed page calls the single-post endpoint (GET /api/mini/posts/{post_id}),
// then hands the result to this module with the currently loaded list.
Object.defineProperty(exports, "__esModule", { value: true });
exports.HIGHLIGHT_MS = void 0;
exports.pinToFront = pinToFront;
// Returns a NEW array (the page setData-s the result wholesale). The pinned
// item gets highlight: true, which the card renders as a fading outline.
function pinToFront(loadedPosts, detailPost, postId) {
    if (!detailPost || detailPost.id !== postId)
        return loadedPosts.slice();
    const rest = loadedPosts.filter(function (p) {
        return p.id !== postId;
    });
    const pinned = Object.assign({}, detailPost, { highlight: true });
    return [pinned].concat(rest);
}
// The highlight fades after 2 s (proposal wording); kept here so the timer
// policy is testable rather than buried in the page.
exports.HIGHLIGHT_MS = 2000;
