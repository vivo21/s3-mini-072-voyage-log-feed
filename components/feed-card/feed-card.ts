// One feed card: header (avatar / nickname / company·position / badge /
// relative time), clamped body with Full text control, tag chips, image grid,
// optional event mini-card, like button, and Mine-tab review states.
// The card never mutates like state itself — it bubbles the tap up so the
// page's LikeManager owns AC2/AC3 logic in one place.

import { needsFullTextToggle } from "../../core/text-length";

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
    // Watch the body only: a whole-post observer would also fire on like
    // patches and collapse a card the user just expanded. The clamp itself
    // is CSS (-webkit-line-clamp); this decides whether the control renders
    // at all, using visual width (CJK counts double) instead of raw chars.
    "post.body": function (body: string | undefined) {
      this.setData({ isLong: needsFullTextToggle(body || ""), expanded: false });
    },
  },

  methods: {
    onToggleFullText(this: ComponentInstance) {
      this.setData({ expanded: !this.data.expanded });
    },

    onLikeTap(this: ComponentInstance) {
      const post = this.data.post;
      this.triggerEvent("like", {
        post_id: post.id,
        liked: post.liked,
        count: post.count,
      });
    },

    onDeleteTap(this: ComponentInstance) {
      this.triggerEvent("deletepost", { post_id: this.data.post.id });
    },

    onEventTap(this: ComponentInstance) {
      this.triggerEvent("eventtap", { event_id: this.data.post.event.event_id });
    },
  },
});
