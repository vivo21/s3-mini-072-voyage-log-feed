"use strict";
// The six preset tags named by the ticket (全部 + 6 in the horizontal filter).
// One module owns both faces of a tag: `value` is the exact string sent to
// GET /api/mini/posts?tag= (kept latin, it is a query parameter), `label` is
// the Chinese copy the member actually reads — in the filter bar and on the
// card chips. Shared by the page, the mocks and the tests.
Object.defineProperty(exports, "__esModule", { value: true });
exports.ALL_TAG = exports.PRESET_TAGS = void 0;
exports.tagLabel = tagLabel;
exports.tagLabels = tagLabels;
exports.PRESET_TAGS = [
    { value: "industry_exchange", label: "行业交流" },
    { value: "site_visit", label: "企业走访" },
    { value: "policy_briefing", label: "政策速递" },
    { value: "member_news", label: "会员动态" },
    { value: "recruitment", label: "招聘" },
    { value: "event_recap", label: "活动回顾" },
];
exports.ALL_TAG = { value: "all", label: "全部" };
// Value -> Chinese label, for rendering a post's own tags. Unknown values fall
// back to the raw value so a tag added by the backend still renders something
// instead of an empty chip.
function tagLabel(value) {
    if (value === exports.ALL_TAG.value)
        return exports.ALL_TAG.label;
    for (const chip of exports.PRESET_TAGS) {
        if (chip.value === value)
            return chip.label;
    }
    return value;
}
function tagLabels(values) {
    return (values || []).map(tagLabel);
}
