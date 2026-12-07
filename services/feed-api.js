"use strict";
// The ONLY module the page imports for server access (README documents the
// swap-in point for the real backend). It wraps createFeedStore in promise
// calls shaped exactly like wx.request consumers, so tests can substitute a
// failing transport to drive AC2 without touching the store.
Object.defineProperty(exports, "__esModule", { value: true });
exports.createFeedApi = createFeedApi;
const feed_store_1 = require("./feed-store");
function createFeedApi(store, transportOverrides) {
    const ov = transportOverrides || {};
    const st = store || (0, feed_store_1.createFeedStore)();
    function call(name, fn) {
        if (ov[name])
            return Promise.resolve(ov[name](fn));
        return Promise.resolve().then(fn);
    }
    return {
        listPosts(query) {
            return call("listPosts", function () {
                return st.list(query);
            });
        },
        getPost(postId) {
            return call("getPost", function () {
                return st.get(postId);
            });
        },
        deletePost(postId) {
            return call("deletePost", function () {
                return st.remove(postId);
            });
        },
        setLike(postId, payload) {
            return call("setLike", function () {
                return st.setLike(postId, payload);
            });
        },
    };
}
