// Relative time: the ticket names just now / N minutes ago / N hours ago and
// "more than 7 days -> show the date". Every boundary is asserted at the
// exact edge (60 s, 60 min, 24 h, 7 d), not the middle of a range.

const test = require("node:test");
const assert = require("node:assert/strict");

const { formatRelativeTime, formatDate } = require("../core/relative-time");

const NOW = Date.parse("2026-12-07T10:00:00Z");
const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

test("boundaries: under a minute reads just now", () => {
  assert.equal(formatRelativeTime(NOW - 0, NOW), "just now");
  assert.equal(formatRelativeTime(NOW - 59_999, NOW), "just now");
});

test("boundaries: 60 s is 1 minute ago, 3599 s is 59 minutes ago", () => {
  assert.equal(formatRelativeTime(NOW - 60_000, NOW), "1 minutes ago");
  assert.equal(formatRelativeTime(NOW - 3_599_000, NOW), "59 minutes ago");
});

test("boundaries: 60 min is 1 hour ago, 23 h reads 23 hours ago", () => {
  assert.equal(formatRelativeTime(NOW - 60 * MIN, NOW), "1 hours ago");
  assert.equal(formatRelativeTime(NOW - (23 * HOUR + 59 * MIN), NOW), "23 hours ago");
});

test("boundaries: 24 h reads 1 day ago, 6 d 23 h reads 6 days ago", () => {
  assert.equal(formatRelativeTime(NOW - 24 * HOUR, NOW), "1 days ago");
  assert.equal(formatRelativeTime(NOW - (6 * DAY + 23 * HOUR), NOW), "6 days ago");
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
  assert.equal(formatRelativeTime("2026-12-07T09:30:00Z", NOW), "30 minutes ago");
  assert.equal(formatRelativeTime(new Date(NOW - 2 * HOUR), NOW), "2 hours ago");
});

test("future timestamps clamp to just now instead of negative counts", () => {
  assert.equal(formatRelativeTime(NOW + 10 * MIN, NOW), "just now");
});
