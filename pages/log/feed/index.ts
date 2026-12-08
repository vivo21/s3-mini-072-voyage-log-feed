// pages/log/feed — Voyage Log Feed (ticket S3-MINI-072)
//
// Responsibilities kept in this file: list/session/pagination state, tab and
// tag filtering, deep-link pinning (AC4), like wiring through the pure
// LikeManager (AC2/AC3 are asserted on the manager itself in unit tests),
// and the two floating entries positioned from core/layout (AC5).
// Presentation of one card lives in components/feed-card; the image grid
// decision lives in core/grid-rule and components/image-grid.

import { formatRelativeTime } from "../../../core/relative-time";
import { ALL_TAG, PRESET_TAGS, tagLabels } from "../../../core/tag-config";
import { pinToFront, HIGHLIGHT_MS } from "../../../core/pin";
import { createLikeManager } from "../../../core/like-manager";
import { CONCIERGE, FAB } from "../../../core/layout";
import { createFeedApi, FeedApi } from "../../../services/feed-api";
import type { ListResponse, Post, PostViewModel } from "../../../core/types";

const PAGE_SIZE = 10;

Page({
  api: null as FeedApi | null,
  likeManager: null as ReturnType<typeof createLikeManager> | null,

  data: {
    authorized: true,
    tab: "all",
    tag: "all",
    tagChips: [ALL_TAG].concat(PRESET_TAGS),
    feedList: [] as PostViewModel[],
    hasMore: true,
    cursor: 0,
    loading: false,
    pinnedId: "",
    // floating entries (AC5): positions come from core/layout, bound inline
    fabBottom: FAB.bottom,
    fabRight: FAB.right,
    fabW: FAB.width,
    fabH: FAB.height,
    conBottom: CONCIERGE.bottom,
    conRight: CONCIERGE.right,
    conSize: CONCIERGE.size,
  },

  onLoad(this: PageInstance, options: Record<string, string | undefined>) {
    const self = this;
    this.api = createFeedApi();
    this.likeManager = createLikeManager({
      api: this.api,
      onPatch: function (postId: string, next: { liked: boolean; count: number }) {
        self.patchLike(postId, next);
      },
      toast: function (opts: { title: string; icon?: string }) {
        wx.showToast(opts);
      },
    });
    this.setData({ authorized: !!getApp().globalData.authorized });

    const postId = options && options.post_id;
    if (postId) {
      this.loadPinned(postId);
    } else {
      this.loadFirstPage();
    }
  },

  // one pass over server items adds time_text / liked / count / highlight and
  // the Chinese tag chips
  decorate(this: PageInstance, items: Post[]): PostViewModel[] {
    const now = Date.now();
    return items.map(function (p) {
      return Object.assign({}, p, {
        time_text: formatRelativeTime(p.created_at, now),
        liked: p.liked_by_me,
        count: p.like_count,
        highlight: !!p.highlight,
        tag_labels: tagLabels(p.tags),
      });
    });
  },

  loadFirstPage(this: PageInstance): Promise<void> {
    const self = this;
    this.setData({ loading: true });
    return this.api!
      .listPosts({ tab: this.data.tab as "all" | "mine", tag: this.data.tag, cursor: 0, pageSize: PAGE_SIZE })
      .then(function (res: ListResponse) {
        self.setData({
          feedList: self.decorate(res.items),
          cursor: res.next_cursor,
          hasMore: res.has_more,
          loading: false,
        });
      })
      .catch(function () {
        self.setData({ loading: false });
        wx.showToast({ title: "动态加载失败", icon: "none" });
      });
  },

  loadNextPage(this: PageInstance): Promise<void> {
    if (!this.data.hasMore || this.data.loading) return Promise.resolve();
    const self = this;
    this.setData({ loading: true });
    return this.api!
      .listPosts({ tab: this.data.tab as "all" | "mine", tag: this.data.tag, cursor: this.data.cursor, pageSize: PAGE_SIZE })
      .then(function (res: ListResponse) {
        self.setData({
          feedList: self.data.feedList.concat(self.decorate(res.items)),
          cursor: res.next_cursor,
          hasMore: res.has_more,
          loading: false,
        });
      })
      .catch(function () {
        self.setData({ loading: false });
        wx.showToast({ title: "动态加载失败", icon: "none" });
      });
  },

  // AC4: deep link opens the single-post endpoint, then pins it to index 0
  // with a highlight that fades after 2 s.
  loadPinned(this: PageInstance, postId: string): Promise<void> {
    const self = this;
    this.setData({ loading: true, pinnedId: postId });
    return Promise.all([
      this.api!.getPost(postId),
      this.api!.listPosts({ tab: this.data.tab as "all" | "mine", tag: this.data.tag, cursor: 0, pageSize: PAGE_SIZE }),
    ])
      .then(function (pair) {
        const merged = pinToFront(pair[1].items, pair[0], postId);
        self.setData({
          feedList: self.decorate(merged),
          cursor: pair[1].next_cursor,
          hasMore: pair[1].has_more,
          loading: false,
        });
        setTimeout(function () {
          const list = self.data.feedList;
          if (list.length && list[0].id === postId) {
            self.setData({ ["feedList[0].highlight"]: false });
          }
        }, HIGHLIGHT_MS);
      })
      .catch(function () {
        self.setData({ loading: false });
        wx.showToast({ title: "该动态暂时无法查看", icon: "none" });
        self.loadFirstPage();
      });
  },

  onTabChange(this: PageInstance, e: { detail: { value: string } }) {
    const tab = e.detail.value;
    if (tab === this.data.tab) return;
    this.setData({ tab: tab, feedList: [], cursor: 0, hasMore: true });
    this.loadFirstPage();
  },

  onTagTap(this: PageInstance, e: { currentTarget: { dataset: { tag: string } } }) {
    const tag = e.currentTarget.dataset.tag;
    if (tag === this.data.tag) return;
    this.setData({ tag: tag, feedList: [], cursor: 0, hasMore: true });
    this.loadFirstPage();
  },

  onAuthorize(this: PageInstance) {
    const self = this;
    wx.login({
      success: function () {
        getApp().globalData.authorized = true;
        self.setData({ authorized: true });
        self.loadFirstPage();
      },
      fail: function () {
        wx.showToast({ title: "登录失败", icon: "none" });
      },
    });
  },

  // likes: AC2 / AC3 behaviour lives in core/like-manager; the page only
  // forwards taps and applies the emitted patches
  onLike(this: PageInstance, e: { detail: { post_id: string; liked: boolean; count: number } }) {
    this.likeManager!.tap(e.detail.post_id, e.detail.liked, e.detail.count);
  },

  patchLike(this: PageInstance, postId: string, next: { liked: boolean; count: number }) {
    const idx = this.data.feedList.findIndex(function (p: PostViewModel) {
      return p.id === postId;
    });
    if (idx === -1) return;
    const patch: Record<string, unknown> = {};
    patch["feedList[" + idx + "].liked"] = next.liked;
    patch["feedList[" + idx + "].count"] = next.count;
    this.setData(patch);
  },

  // Mine tab: rejected post delete (local removal + delete endpoint)
  onDeletePost(this: PageInstance, e: { detail: { post_id: string } }) {
    const postId = e.detail.post_id;
    const self = this;
    wx.showModal({
      title: "删除动态",
      content: "确定删除这条未通过的动态吗？",
      confirmText: "删除",
      cancelText: "取消",
      confirmColor: "#e34d59",
      success: function (res) {
        if (!res.confirm) return;
        self.api!
          .deletePost(postId)
          .then(function () {
            self.setData({
              feedList: self.data.feedList.filter(function (p: PostViewModel) {
                return p.id !== postId;
              }),
            });
            wx.showToast({ title: "已删除", icon: "success" });
          })
          .catch(function () {
            wx.showToast({ title: "删除失败", icon: "none" });
          });
      },
    });
  },

  onEventTap(this: PageInstance, e: { detail: { event_id: string } }) {
    wx.navigateTo({ url: "/pages/event/detail/index?event_id=" + e.detail.event_id });
  },

  onPublish(this: PageInstance) {
    wx.navigateTo({ url: "/pages/log/publish/index" });
  },

  onConcierge(this: PageInstance) {
    // stub action for the demo build; the entry itself is what AC5 positions
    wx.makePhoneCall({ phoneNumber: "400-000-0000", fail: function () {} });
  },

  onPullDownRefresh(this: PageInstance) {
    this.setData({ feedList: [], cursor: 0, hasMore: true });
    this.loadFirstPage().then(function () {
      wx.stopPullDownRefresh();
    });
  },

  onReachBottom(this: PageInstance) {
    this.loadNextPage();
  },
});
