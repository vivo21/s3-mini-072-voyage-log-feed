"use strict";
// Relative time rendering for feed cards (single pure function, so the
// card component and the unit tests cannot drift apart).
//
// Contract from the ticket:
//   just now / N minutes ago / N hours ago; if more than 7 days, show date.
// The 1..7 day band reads "N days ago"; AC boundaries are pinned at exactly
// 60s / 60min / 24h / 7d in the tests.
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatDate = formatDate;
exports.formatRelativeTime = formatRelativeTime;
const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
function toMillis(v) {
    if (v instanceof Date)
        return v.getTime();
    if (typeof v === "number")
        return v;
    return new Date(v).getTime();
}
function pad2(n) {
    return n < 10 ? "0" + n : String(n);
}
function formatDate(ms) {
    const d = new Date(ms);
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
}
function formatRelativeTime(createdAt, now) {
    const then = toMillis(createdAt);
    const ref = now === undefined ? Date.now() : toMillis(now);
    if (Number.isNaN(then) || Number.isNaN(ref))
        return "";
    const diff = ref - then;
    // Future timestamps (device/server clock skew) must not print negative
    // counts; clamp into "just now".
    if (diff < MINUTE)
        return "just now";
    if (diff < HOUR)
        return Math.floor(diff / MINUTE) + " minutes ago";
    if (diff < DAY)
        return Math.floor(diff / HOUR) + " hours ago";
    if (diff < 7 * DAY)
        return Math.floor(diff / DAY) + " days ago";
    return formatDate(then);
}
