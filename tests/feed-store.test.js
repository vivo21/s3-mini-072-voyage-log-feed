// Feed store (the mock backend) behaviours the page depends on: pagination
// envelope, All vs Mine tab semantics, tag filtering, delete, like persistence.

const test = require("node:test");
const assert = require("node:assert/strict");

const { createFeedStore, DEFAULT_PAGE_SIZE } = require("../services/feed-store");
const { POSTS } = require("../core/mock-data");

test("list returns the ticket envelope and respects pageSize / cursor", () => {
  const store = createFeedStore();
  const page1 = store.list({ tab: "all", tag: "all", cursor: 0, pageSize: 10 });
  assert.equal(page1.items.length, 10);
  assert.equal(page1.has_more, true);
  assert.equal(page1.next_cursor, 10);

  const page2 = store.list({ tab: "all", tag: "all", cursor: page1.next_cursor, pageSize: 10 });
  assert.deepEqual(
    page2.items.map((p) => p.id).filter((id) => page1.items.some((q) => q.id === id)),
    [],
    "no overlap between pages"
  );
});

test("list is sorted by created_at desc (newest first)", () => {
  const store = createFeedStore();
  const res = store.list({ tab: "all", tag: "all", cursor: 0, pageSize: 31 });
  const times = res.items.map((p) => p.created_at);
  for (let i = 1; i < times.length; i++) assert.ok(times[i - 1] >= times[i], "not desc at " + i);
  assert.equal(res.has_more, false, "one page can drain the dataset");
});

test("All tab hides pending_review and rejected posts; Mine tab shows the author's rows", () => {
  const store = createFeedStore();
  const all = store.list({ tab: "all", tag: "all", cursor: 0, pageSize: 31 });
  assert.equal(all.items.filter((p) => p.review_status !== "approved").length, 0);

  const mine = store.list({ tab: "mine", tag: "all", cursor: 0, pageSize: 31 });
  assert.ok(mine.items.some((p) => p.review_status === "pending_review"), "Mine carries pending");
  assert.ok(mine.items.some((p) => p.review_status === "rejected"), "Mine carries rejected");
});

test("tag filter keeps only posts carrying the tag", () => {
  const store = createFeedStore();
  const res = store.list({ tab: "all", tag: "site_visit", cursor: 0, pageSize: 31 });
  assert.ok(res.items.length >= 2, "preset tag has samples");
  for (const p of res.items) assert.ok(p.tags.indexOf("site_visit") > -1, p.id + " lacks the tag");
});

test("remove deletes a rejected post and repeats as 404", () => {
  const store = createFeedStore();
  const rejected = POSTS.filter((p) => p.review_status === "rejected")[0];
  assert.deepEqual(store.remove(rejected.id), { deleted: rejected.id });
  assert.throws(() => store.remove(rejected.id), /post not found/);
});

test("setLike persists the final state (server side of the optimistic pair)", () => {
  const store = createFeedStore();
  const res = store.setLike("post-15", { liked: true, count: 46 });
  assert.deepEqual(res, { liked: true, count: 46 });
  assert.equal(store.get("post-15").liked_by_me, true);
  assert.equal(store.get("post-15").like_count, 46);
});

test("default page size is the page constant (10)", () => {
  assert.equal(DEFAULT_PAGE_SIZE, 10);
  const store = createFeedStore();
  assert.equal(store.list({ tab: "all", tag: "all" }).items.length, 10);
});
