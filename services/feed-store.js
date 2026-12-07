"use strict";
// In-memory mock backend for the four endpoints this page talks to:
//   GET    /api/mini/posts                 -> list({tab, tag, cursor, pageSize})
//   GET    /api/mini/posts/{post_id}       -> get(postId)
//   DELETE /api/mini/posts/{post_id}       -> remove(postId)   (Mine rejected)
//   POST   /api/mini/posts/{post_id}/like  -> setLike(postId, {liked, count})
//
// The page reaches this only through services/feed-api.ts (the documented
// swap-in point). Envelope: { items, has_more, next_cursor }.
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_PAGE_SIZE = void 0;
exports.createFeedStore = createFeedStore;
const mock_data_1 = require("../core/mock-data");
exports.DEFAULT_PAGE_SIZE = 10;
function notFound(postId) {
    const err = new Error("post not found: " + postId);
    err.status = 404;
    return err;
}
function createFeedStore(initialPosts) {
    let posts = (initialPosts || mock_data_1.POSTS).slice();
    function matchTab(p, tab) {
        // Mine = the author's own rows (approved + pending + rejected). Filtering
        // by review_status alone would also pull in other members' pending rows
        // if the real backend ever returns them.
        if (tab === "mine")
            return p.author_is_me;
        // All tab carries approved posts only; pending/rejected rows exist for
        // the author (Mine) but not the public feed.
        return p.review_status === "approved";
    }
    function matchTag(p, tag) {
        if (!tag || tag === "all")
            return true;
        return p.tags.indexOf(tag) > -1;
    }
    function sorted() {
        return posts.slice().sort(function (a, b) {
            return b.created_at - a.created_at;
        });
    }
    function list(query) {
        const q = query || {};
        const tab = q.tab || "all";
        const tag = q.tag || "all";
        const pageSize = q.pageSize || exports.DEFAULT_PAGE_SIZE;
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
    function get(postId) {
        for (let i = 0; i < posts.length; i++) {
            if (posts[i].id === postId)
                return posts[i];
        }
        return null;
    }
    function remove(postId) {
        const before = posts.length;
        posts = posts.filter(function (p) {
            return p.id !== postId;
        });
        if (posts.length === before)
            throw notFound(postId);
        return { deleted: postId };
    }
    function setLike(postId, payload) {
        const p = get(postId);
        if (!p)
            throw notFound(postId);
        p.liked_by_me = payload.liked;
        p.like_count = payload.count;
        return { liked: p.liked_by_me, count: p.like_count };
    }
    return { list, get, remove, setLike };
}
