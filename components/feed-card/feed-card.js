"use strict";
// One feed card: header (avatar / nickname / company·position / badge /
// relative time), clamped body with Full text control, tag chips, image grid,
// optional event mini-card, like button, and Mine-tab review states.
// The card never mutates like state itself — it bubbles the tap up so the
// page's LikeManager owns AC2/AC3 logic in one place.
Component({
    properties: {
        post: { type: Object, value: null },
        tab: { type: String, value: "all" },
    },
    data: {
        expanded: false,
        isLong: false,
    },
    observers: {
        post: function (post) {
            // 6 rendered lines ≈ 170 chars at 28rpx in the demo font metrics;
            // the clamp itself is CSS (-webkit-line-clamp), this only decides
            // whether the Full text control renders at all.
            const isLong = !!(post && post.body && post.body.length > 170);
            this.setData({ isLong: isLong });
        },
    },
    methods: {
        onToggleFullText() {
            this.setData({ expanded: !this.data.expanded });
        },
        onLikeTap() {
            const post = this.data.post;
            this.triggerEvent("like", {
                post_id: post.id,
                liked: post.liked,
                count: post.count,
            });
        },
        onDeleteTap() {
            this.triggerEvent("deletepost", { post_id: this.data.post.id });
        },
        onEventTap() {
            this.triggerEvent("eventtap", { event_id: this.data.post.event.event_id });
        },
    },
});
