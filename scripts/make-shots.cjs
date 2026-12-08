// Reproducible evidence: builds shots.json from the SAME compiled modules the
// page uses (mock-data + relative-time + tag-config), then the caller runs
// wxshot. One command regenerates every screenshot (SOP 4.3).
//
//   node scripts/make-shots.cjs        # writes evidence/shots.json
//   node ../../toolbox/wx-miniprogram-page/scripts/wxshot.cjs \
//        --project . --appid wx00482a5956d70b34 --page pages/log/feed/index \
//        --shots evidence/shots.json --out evidence/screenshots

const fs = require("node:fs");
const path = require("node:path");

const { POSTS, NOW } = require("../core/mock-data");
const { formatRelativeTime } = require("../core/relative-time");
const { tagLabels } = require("../core/tag-config");

function decorate(p) {
  return Object.assign({}, p, {
    time_text: formatRelativeTime(p.created_at, NOW),
    liked: p.liked_by_me,
    count: p.like_count,
    highlight: !!p.highlight,
    // same projection the page makes: Chinese chips, latin tag codes untouched
    tag_labels: tagLabels(p.tags),
  });
}

function byId(id) {
  const p = POSTS.find((x) => x.id === id);
  if (!p) throw new Error("no such mock post: " + id);
  return decorate(p);
}

// page 1 as the feed renders it on a cold open (tab all, tag all)
const sorted = POSTS.slice().sort((a, b) => b.created_at - a.created_at);
const page1 = sorted.slice(0, 10).map(decorate);
const tagSite = sorted.filter((p) => p.review_status === "approved" && p.tags.indexOf("site_visit") > -1).map(decorate);
const mineRows = sorted.filter((p) => p.author_is_me).map(decorate);

const shots = [
  {
    name: "01-card-0img",
    data: { feedList: [byId("post-01")] },
    wait: 700,
    caption: "AC1 card type 0 images: header, clamped body, tags, like; no grid block",
  },
  {
    name: "02-card-1img",
    data: { feedList: [byId("post-02")] },
    wait: 700,
    caption: "AC1 card type 1 image: original aspect ratio (800x500), capped at 2/3 width",
  },
  {
    name: "03-card-4img",
    data: { feedList: [byId("post-03")] },
    wait: 700,
    caption: "AC1 card type 4 images: two-column grid, cover-cropped cells",
  },
  {
    name: "04-card-9img",
    data: { feedList: [byId("post-04")] },
    wait: 700,
    caption: "AC1 card type 9 images: three-column square grid",
  },
  {
    name: "05-fulltext-collapsed",
    // post-10 (one image) instead of post-01/post-03: 01 and 03 already show
    // those frames, and a duplicate file proves nothing extra (caught in
    // review 12-07: 01 and 05 had identical sha256).
    data: { feedList: [byId("post-10")] },
    wait: 700,
    tap_expect: [{ selector: "#card-0 >> .card__more", text: "全文" }],
    caption: "body clamped to 6 lines, fold control reads 全文, on a one-image card (scope: collapsed beyond 6 lines)",
  },
  {
    name: "06-fulltext-expanded",
    data: { feedList: [byId("post-10")] },
    wait: 700,
    // automator can't select a custom component by tag name from the page;
    // the host carries id="card-<index>" (see pages/log/feed/index.wxml), so
    // "#card-0 >> .card__more" = host via id, then the control inside it.
    tap: ["#card-0 >> .card__more"],
    tap_wait: 800,
    tap_expect: [{ selector: "#card-0 >> .card__more", text: "收起" }],
    caption: "after tapping 全文: clamp removed, control flips to 收起 (same one-image card as 05)",
  },
  {
    name: "07-event-card",
    data: { feedList: [byId("post-05")] },
    wait: 700,
    caption: "associated event mini-card (title / date / venue / Event details entry); also the ultra-wide 1600x400 single image",
  },
  {
    name: "08-mine-review",
    data: { tab: "mine", feedList: [byId("post-06"), byId("post-07")] },
    wait: 700,
    caption: "Mine tab: 审核中 badge on the pending post; the rejected post shows its reason and the 删除 button (scope: Mine states)",
  },
  {
    name: "09-tag-filter",
    data: { tag: "site_visit", feedList: tagSite },
    wait: 700,
    caption: "horizontal tag filter: 企业走访 chip active, list carries only tagged posts (scope: 全部 + 6 preset tags)",
  },
  {
    name: "10-pin-postid",
    query: "post_id=post-26",
    wait: 900,
    // The assertion is what makes this shot trustworthy: without it a lost
    // query string silently produced a plain default-feed screenshot whose
    // caption still claimed post-26 was pinned (caught in review, 12-07).
    tap_expect: [{ selector: "#card-0 >> .card__name", text: "会员26" }],
    caption: "AC4 deep link feed?post_id=post-26: post (older than page 1) pinned to top; DOM assertion on #card-0 nickname",
  },
  {
    name: "11-default-feed",
    data: { feedList: page1 },
    wait: 800,
    caption: "AC5 default view at 388x844: 发布 FAB stacked above the 管家 entry at bottom-right, gap 16rpx; pull-to-refresh and infinite scroll wired (enablePullDownRefresh + onReachBottom)",
  },
  {
    name: "12-unauthorized",
    data: { authorized: false },
    wait: 700,
    caption: "unauthenticated visitor sees guided authorisation empty state; publish FAB and concierge are not rendered for guests (scope: unauthenticated empty state)",
  },
  // SOP 4.3 third class: interaction end-states a client would click through.
  {
    name: "13-like-optimistic",
    data: { feedList: [byId("post-01")] },
    wait: 700,
    tap: ["#card-0 >> .card__like"],
    tap_wait: 500,
    tap_expect: [{ selector: "#card-0 >> .card__like-count", text: "4" }],
    caption: "like optimistic update: tap flips to ♥ and count 3→4 immediately (mock setLike resolves); rollback path is unit-tested (AC2)",
  },
  {
    name: "14-delete-confirm",
    data: { tab: "mine", feedList: [byId("post-06"), byId("post-07")] },
    wait: 700,
    tap: ["#card-1 >> .card__delete"],
    tap_wait: 800,
    caption: "Mine tab rejected post: 删除 raises the Chinese confirmation dialog (wx.showModal) before DELETE hits the API",
  },
  {
    name: "15-event-detail-nav",
    data: { feedList: [byId("post-05")] },
    wait: 700,
    tap: ["#card-0 >> .card__event"],
    tap_wait: 900,
    caption: "event mini-card tap navigates to pages/event/detail with event_id (stub page from the ticket's interface-stub convention)",
  },
];

const out = path.join(__dirname, "..", "evidence", "shots.json");
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(shots, null, 2) + "\n", "utf8");
console.log("wrote", out, "-", shots.length, "shots");
