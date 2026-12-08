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
// urls point at committed local sample PNGs; the simulator never needs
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
        // 中文示意数据，虚构：昵称「会员N」、企业「示例企业N」，不对应任何真实主体
        nickname: "会员" + seq,
        company: "示例企业" + ((seq % 5) + 1),
        position: ["总经理", "市场总监", "运营经理", "创始人", "商务代表"][seq % 5],
        verified: seq % 2 === 0,
        created_at: mins(seq * 37 + 1),
        body: "航海日志示例 #" + seq + "。" +
            "本周走访了会员空间，和几家会员企业当面交流资源对接的做法：上午看场地、下午谈合作，行业交流、企业走访、政策速递和招聘需求都发生在同一场活动里，回顾会在审核通过后按对应标签发布。" +
            "这段正文本就是刻意写长的：本单要求正文超过六行折叠、点「全文」展开，文案必须真的超过六行，否则折叠控件不出现，截图也就证明不了这一条。" +
            "如果只写一两行，校验的人无从判断折叠是不是真的生效，所以示例数据统一写满，让每张卡片都走一遍折叠路径。" +
            "末尾再补一句，把渲染行数稳定地推过六行。",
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
        event: { event_id: "evt-101", title: "十二月会员开放日", date: "2026-12-18", location: "A 厅" },
    }),
    post({ images: img(0), review_status: "pending_review", author_is_me: true }),
    post({
        images: img(0),
        review_status: "rejected",
        review_reason: "图片版权不明，请换用有授权的照片后重新提交。",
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
        event: { event_id: "evt-202", title: "人力圆桌：一季度招聘", date: "2026-12-22", location: "3 号会议室" },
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
