// AC4 — opening with post_id puts that post first. The pin logic is one pure
// function (core/pin.js); this test drives it the way the page does:
// detail endpoint result + loaded list -> pinned list, highlight on.

const test = require("node:test");
const assert = require("node:assert/strict");

const { pinToFront, HIGHLIGHT_MS } = require("../core/pin");
const { createFeedApi } = require("../services/feed-api");
const { POSTS } = require("../core/mock-data");

function post(id, extra) {
  return Object.assign(
    {
      id,
      org_id: "org-demo-001",
      site_id: "site-demo-01",
      author_id: "staff-01",
      nickname: "N",
      company: "C",
      position: "P",
      verified: false,
      created_at: 1000,
      body: "b",
      tags: [],
      images: [],
      event: null,
      like_count: 0,
      liked_by_me: false,
      review_status: "approved",
      review_reason: null,
      author_is_me: false,
    },
    extra
  );
}

test("AC4: pinned post moves to index 0 and is highlighted", () => {
  const list = [post("post-01"), post("post-02"), post("post-03")];
  const detail = post("post-02", { nickname: "Pinned One" });
  const out = pinToFront(list, detail, "post-02");
  assert.equal(out.length, 3, "no duplicates, same size");
  assert.equal(out[0].id, "post-02");
  assert.equal(out[0].highlight, true);
  assert.equal(out[1].id, "post-01");
  assert.equal(out[2].id, "post-03");
  // original list must not be mutated (the page setData-s the result whole)
  assert.equal(list[0].id, "post-01");
});

test("AC4: post already on the page appears exactly once at the top", () => {
  const list = [post("post-05"), post("post-06")];
  const detail = post("post-05");
  const out = pinToFront(list, detail, "post-05");
  assert.equal(out.filter((p) => p.id === "post-05").length, 1);
});

test("AC4: a post beyond the first page is pinned when detail returns it", () => {
  const api = createFeedApi();
  const target = "post-26"; // older than page 1, created_at > 7 days old
  return Promise.all([api.getPost(target), api.listPosts({ tab: "all", tag: "all", cursor: 0, pageSize: 10 })]).then(
    (pair) => {
      assert.ok(pair[0], "detail endpoint finds the deep-linked post");
      assert.ok(
        pair[1].items.every((p) => p.id !== target),
        "the pinned post is NOT in the first page (proves the detail call is what pins it)"
      );
      const out = pinToFront(pair[1].items, pair[0], target);
      assert.equal(out[0].id, target);
      assert.equal(out[0].highlight, true);
      assert.equal(out.length, pair[1].items.length + 1);
    }
  );
});

test("AC4: a missing post_id leaves the list untouched (no crash)", () => {
  const api = createFeedApi();
  return api.getPost("post-does-not-exist").then((detail) => {
    assert.equal(detail, null);
    const list = [post("post-01")];
    const out = pinToFront(list, detail, "post-does-not-exist");
    assert.deepEqual(out.map((p) => p.id), ["post-01"]);
    assert.notEqual(out[0].highlight, true);
  });
});

test("AC4: highlight fade policy is 2 s (proposal)", () => {
  assert.equal(HIGHLIGHT_MS, 2000);
});
