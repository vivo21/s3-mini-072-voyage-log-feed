"use strict";
// Whether a body needs the "Full text" control.
//
// The card clamps at 6 lines in CSS; deciding whether to RENDER the control
// cannot use the rendered height (the clamp hides the overflow), so this
// module estimates the visual width of the text instead:
//   - half-width characters (latin, digits, punctuation) = 1 unit
//   - full-width characters (CJK, Hangul, fullwidth forms, emoji) = 2 units
//   - an explicit newline = one full line (50 units)
// Threshold 300 units ~= 6 lines at 28rpx on a 375pt screen: 6 x 50 latin
// chars, or 6 x 25 CJK chars. The old 170-char rule counted CJK as one unit,
// so a 160-character Chinese body (about 6.4 lines) rendered clamped with no
// control and the tail was unreachable.
//
// This is an estimate, not a measurement; the ticket's contract is "more than
// 6 lines is clamped and expandable", and the estimate is tuned so that the
// 6-line boundary is crossed at roughly the same place for both scripts.
Object.defineProperty(exports, "__esModule", { value: true });
exports.NEWLINE_UNITS = exports.CLAMP_UNITS = void 0;
exports.visualLength = visualLength;
exports.needsFullTextToggle = needsFullTextToggle;
const FULL_WIDTH_RANGES = [
    [0x1100, 0x115f], // Hangul Jamo
    [0x2e80, 0x303e], // CJK Radicals .. CJK Symbols
    [0x3041, 0x33ff], // Hiragana .. CJK Compatibility
    [0x3400, 0x4dbf], // CJK Extension A
    [0x4e00, 0x9fff], // CJK Unified Ideographs
    [0xa000, 0xa4cf], // Yi
    [0xac00, 0xd7a3], // Hangul Syllables
    [0xf900, 0xfaff], // CJK Compatibility Ideographs
    [0xfe30, 0xfe6f], // CJK Compatibility Forms
    [0xff00, 0xff60], // Fullwidth Forms
    [0xffe0, 0xffe6], // Fullwidth Signs
    [0x1f300, 0x1f9ff], // emoji
];
exports.CLAMP_UNITS = 300;
exports.NEWLINE_UNITS = 50;
function isFullWidth(code) {
    for (let i = 0; i < FULL_WIDTH_RANGES.length; i++) {
        const r = FULL_WIDTH_RANGES[i];
        if (code >= r[0] && code <= r[1])
            return true;
    }
    return false;
}
function visualLength(text) {
    if (!text)
        return 0;
    let units = 0;
    for (const ch of text) {
        if (ch === "\n" || ch === "\r") {
            units += exports.NEWLINE_UNITS;
            continue;
        }
        const code = ch.codePointAt(0);
        units += code !== undefined && isFullWidth(code) ? 2 : 1;
    }
    return units;
}
function needsFullTextToggle(text) {
    return visualLength(text) > exports.CLAMP_UNITS;
}
