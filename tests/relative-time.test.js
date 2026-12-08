// Relative time: the ticket names 刚刚 / N 分钟前 / N 小时前 and
// "more than 7 days -> show the date". Every boundary is asserted at the
// exact edge (60 s, 60 min, 24 h, 7 d), not the middle of a range.
//
// The copy itself is part of the ticket (a Chinese member space), so the
// assertions pin the Chinese strings and one extra test guards the whole
// function against drifting back to English.

const test = require("node:test");
const assert = require("node:assert/strict");

const { formatRelativeTime, formatDate } = require("../core/relative-time");

const NOW = Date.parse("2026-12-07T10:00:00Z");
const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

test("boundaries: under a minute reads 刚刚", () => {
  assert.equal(formatRelativeTime(NOW - 0, NOW), "刚刚");
  assert.equal(formatRelativeTime(NOW - 59_999, NOW), "刚刚");
});

test("boundaries: 60 s is 1 分钟前, 3599 s is 59 分钟前", () => {
  assert.equal(formatRelativeTime(NOW - 60_000, NOW), "1 分钟前");
  assert.equal(formatRelativeTime(NOW - 3_599_000, NOW), "59 分钟前");
});

test("boundaries: 60 min is 1 小时前, 23 h reads 23 小时前", () => {
  assert.equal(formatRelativeTime(NOW - 60 * MIN, NOW), "1 小时前");
  assert.equal(formatRelativeTime(NOW - (23 * HOUR + 59 * MIN), NOW), "23 小时前");
});

test("boundaries: 24 h reads 1 天前, 6 d 23 h reads 6 天前", () => {
  assert.equal(formatRelativeTime(NOW - 24 * HOUR, NOW), "1 天前");
  assert.equal(formatRelativeTime(NOW - (6 * DAY + 23 * HOUR), NOW), "6 天前");
});

test("boundaries: exactly 7 d shows the date (ticket: more than 7 days)", () => {
  assert.equal(formatRelativeTime(NOW - 7 * DAY, NOW), formatDate(NOW - 7 * DAY));
  assert.equal(formatRelativeTime(NOW - (7 * DAY + 1), NOW), formatDate(NOW - (7 * DAY + 1)));
  assert.equal(formatRelativeTime(NOW - 30 * DAY, NOW), "2026-11-07");
});

test("date format is zero-padded YYYY-MM-DD in local time", () => {
  const d = new Date(NOW - 7 * DAY);
  // same formatter, independent expectation built by hand from the Date parts
  const manual =
    d.getFullYear() +
    "-" +
    String(d.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(d.getDate()).padStart(2, "0");
  assert.equal(formatDate(NOW - 7 * DAY), manual);
});

test("accepts ISO strings and Date objects, not only epoch ms", () => {
  assert.equal(formatRelativeTime("2026-12-07T09:30:00Z", NOW), "30 分钟前");
  assert.equal(formatRelativeTime(new Date(NOW - 2 * HOUR), NOW), "2 小时前");
});

test("future timestamps clamp to 刚刚 instead of negative counts", () => {
  assert.equal(formatRelativeTime(NOW + 10 * MIN, NOW), "刚刚");
});

test("no latin copy survives in any relative-time branch (Chinese-only copy)", () => {
  // Sweep the whole range so a future edit cannot bring "minutes ago" back.
  for (let age = 0; age <= 10 * DAY; age += 7 * MIN) {
    const text = formatRelativeTime(NOW - age, NOW);
    assert.equal(/[a-z]/i.test(text), false, "latin letters in " + JSON.stringify(text) + " at age " + age);
  }
});
