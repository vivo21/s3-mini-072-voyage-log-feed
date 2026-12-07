"use strict";
// The six preset tags named by the ticket (All + 6 in the horizontal filter).
// One module owns the exact strings sent to GET /api/mini/posts?tag=, shared
// by the page, the mocks and the tests.
Object.defineProperty(exports, "__esModule", { value: true });
exports.ALL_TAG = exports.PRESET_TAGS = void 0;
exports.PRESET_TAGS = [
    { value: "industry_exchange", label: "Industry Exchange" },
    { value: "site_visit", label: "Site Visit" },
    { value: "policy_briefing", label: "Policy Briefing" },
    { value: "member_news", label: "Member News" },
    { value: "recruitment", label: "Recruitment" },
    { value: "event_recap", label: "Event Recap" },
];
exports.ALL_TAG = { value: "all", label: "All" };
