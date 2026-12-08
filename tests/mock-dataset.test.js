// The ticket asks for "at least 30 entries, including samples with 0, 1, 4
// and 9 images". This test pins the dataset itself, so a future edit to the
// mock cannot silently drop an AC1 sample type.

const test = require("node:test");
const assert = require("node:assert/strict");

const { POSTS, NOW } = require("../core/mock-data");

test("mock dataset has at least 30 posts with unique ids", () => {
  assert.ok(POSTS.length >= 30, "got " + POSTS.length);
  const ids = new Set(POSTS.map((p) => p.id));
  assert.equal(ids.size, POSTS.length, "ids unique");
});

test("mock dataset contains 0, 1, 4 and 9 image samples (AC1)", () => {
  for (const n of [0, 1, 4, 9]) {
    const have = POSTS.filter((p) => p.images.length === n);
    assert.ok(have.length >= 1, "no sample with " + n + " images");
  }
});

test("image counts stay within the 0..9 envelope named by the ticket", () => {
  for (const p of POSTS) {
    assert.ok(p.images.length >= 0 && p.images.length <= 9, p.id + " has " + p.images.length);
  }
});

test("Mine-tab states exist: one pending_review and one rejected with reason", () => {
  const pending = POSTS.filter((p) => p.review_status === "pending_review");
  const rejected = POSTS.filter((p) => p.review_status === "rejected");
  assert.ok(pending.length >= 1, "pending sample");
  assert.ok(rejected.length >= 1, "rejected sample");
  for (const r of rejected) {
    assert.ok(r.review_reason && r.review_reason.length > 0, "rejected posts carry a reason");
  }
});

test("event mini-card samples exist and carry the navigation id", () => {
  const withEvent = POSTS.filter((p) => p.event);
  assert.ok(withEvent.length >= 2, "at least two event-linked posts");
  for (const p of withEvent) {
    assert.ok(p.event.event_id, "event_id for navigation");
    assert.ok(p.event.title && p.event.date && p.event.location);
  }
});

test("created_at spans minutes, days and more-than-7-days buckets", () => {
  const MIN = 60 * 1000;
  const DAY = 24 * 60 * MIN;
  const buckets = { minutes: 0, days: 0, date: 0 };
  for (const p of POSTS) {
    const age = NOW - p.created_at;
    assert.ok(age >= 0, "no future post dates");
    if (age < 60 * MIN) buckets.minutes++;
    else if (age < 7 * DAY) buckets.days++;
    else buckets.date++;
  }
  assert.ok(buckets.minutes > 0 && buckets.days > 0 && buckets.date > 0, JSON.stringify(buckets));
});

test("all sample data is fictional: 示例企业 / 会员 nicknames", () => {
  for (const p of POSTS) {
    assert.match(p.nickname, /^会员\d+$/, "fictional nickname");
    assert.match(p.company, /^示例企业\d+$/, "fictional company");
  }
});

test("every body is long enough to exercise the 6-line fold (Chinese copy)", () => {
  // The clamp control only renders when the body exceeds CLAMP_UNITS, so the
  // dataset itself must stay above it or screenshots 05/06 prove nothing.
  const { visualLength, CLAMP_UNITS } = require("../core/text-length");
  for (const p of POSTS) {
    assert.ok(visualLength(p.body) > CLAMP_UNITS, p.id + " body too short: " + visualLength(p.body));
  }
});
