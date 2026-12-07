"use strict";
// Mock for GET /api/mini/posts (the ticket allows mocks; dependency = none).
// Envelope matches the unified convention: { items, has_more, next_cursor }.
// 31 posts, all fictional data (SOP 4.1: no real person or company names),
// with explicit 0 / 1 / 4 / 9 image samples so the four AC1 card types are
// reachable without a backend.
Object.defineProperty(exports, "__esModule", { value: true });
exports.POSTS = exports.NOW = void 0;
exports.img = img;
const tag_config_1 = require("./tag-config");
// dataset clock, pinned so screenshots and tests stay reproducible
exports.NOW = Date.parse("2026-12-07T10:00:00Z");
function mins(n) {
    return exports.NOW - n * 60 * 1000;
}
// urls point at committed local placeholder PNGs; the simulator never needs
// network access (urlCheck false + local assets).
function img(n, seedW, seedH) {
    const list = [];
    for (let i = 0; i < n; i++) {
        list.push({
            url: "/assets/shot-" + ((i % 4) + 1) + ".png",
            w: seedW || 800,
            h: seedH || (i % 3 === 0 ? 500 : i % 3 === 1 ? 800 : 1000),
        });
    }
    return list;
}
let seq = 0;
function post(fields) {
    seq += 1;
    return Object.assign({
        id: "post-" + String(seq).padStart(2, "0"),
        org_id: "org-demo-001",
        site_id: "site-demo-01",
        author_id: "staff-" + String((seq % 7) + 1).padStart(2, "0"),
        nickname: "Member " + seq,
        company: "Demo Co. " + ((seq % 5) + 1),
        position: ["CEO", "Marketing Lead", "Ops Manager", "Founder", "BD Rep"][seq % 5],
        verified: seq % 2 === 0,
        created_at: mins(seq * 37 + 1),
        body: "Voyage log sample #" + seq + ". " +
            "Visited the member space this week and exchanged notes on resource matching between member enterprises. " +
            "This body text is intentionally long so the six-line clamp and the Full text control are exercised on real cards: " +
            "industry exchange, site visits, policy briefings and recruitment all happened in the same session, and the recap " +
            "will be posted under the matching tag after review. Trailing sentence to push the text past six rendered lines.",
        tags: [tag_config_1.PRESET_TAGS[seq % 6].value],
        images: [],
        event: null,
        like_count: seq * 3,
        liked_by_me: false,
        review_status: "approved",
        review_reason: null,
        author_is_me: false,
    }, fields);
}
// Distribution deliberately covers AC1:
//   0 images x 8, 1 image x 8 (one ultra-wide 1600x400), 4 images x 8, 9 images x 7
// created_at spreads across every relative-time branch: minutes (most posts),
// days (post-05 / post-13 / post-21) and > 7 days (post-10 / post-26).
exports.POSTS = [
    post({ images: img(0) }),
    post({ images: img(1, 800, 500) }),
    post({ images: img(4) }),
    post({ images: img(9) }),
    post({
        images: img(1, 1600, 400),
        tags: ["industry_exchange"],
        created_at: mins(3 * 24 * 60 + 40),
        event: { event_id: "evt-101", title: "December Member Open Day", date: "2026-12-18", location: "Hall A" },
    }),
    post({ images: img(0), review_status: "pending_review", author_is_me: true }),
    post({
        images: img(0),
        review_status: "rejected",
        review_reason: "Image rights unclear, please re-upload with a licensed photo.",
        author_is_me: true,
    }),
    post({ images: img(4), tags: ["site_visit"] }),
    post({ images: img(9), tags: ["policy_briefing"] }),
    post({ images: img(1, 600, 900), created_at: mins(10 * 24 * 60 + 5) }),
    post({ images: img(4), tags: ["member_news"] }),
    post({ images: img(9), tags: ["recruitment"] }),
    post({ images: img(0), tags: ["event_recap"], created_at: mins(5 * 24 * 60 + 12) }),
    post({ images: img(1), tags: ["industry_exchange"] }),
    post({ images: img(4), tags: ["site_visit"], liked_by_me: true }),
    post({ images: img(9), tags: ["policy_briefing"] }),
    post({ images: img(0), tags: ["member_news"] }),
    post({ images: img(1), tags: ["recruitment"] }),
    post({ images: img(4), tags: ["event_recap"] }),
    post({ images: img(9), tags: ["industry_exchange"] }),
    post({ images: img(0), tags: ["site_visit"], created_at: mins(6 * 24 * 60 + 33) }),
    post({ images: img(1), tags: ["member_news"] }),
    post({
        images: img(4),
        tags: ["recruitment"],
        event: { event_id: "evt-202", title: "HR Roundtable: Hiring in Q1", date: "2026-12-22", location: "Room 3" },
    }),
    post({ images: img(9), tags: ["event_recap"] }),
    post({ images: img(0), tags: ["industry_exchange"] }),
    post({ images: img(1), tags: ["site_visit"], created_at: mins(7 * 24 * 60 + 61) }),
    post({ images: img(4), tags: ["policy_briefing"] }),
    post({ images: img(9), tags: ["member_news"] }),
    post({ images: img(0), tags: ["recruitment"] }),
    post({ images: img(1), tags: ["event_recap"] }),
    post({ images: img(4), tags: ["industry_exchange"] }),
];
