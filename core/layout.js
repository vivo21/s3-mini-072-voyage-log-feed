"use strict";
// Single source of truth for the two stacked floating entries (AC5).
// The feed page binds both views' positions from these numbers, so the
// publish FAB can never drift onto the concierge button: an overlap would
// require the page to contradict this module in two places at once.
//
// Units are rpx (mini program responsive px, 750rpx = screen width).
Object.defineProperty(exports, "__esModule", { value: true });
exports.FAB = exports.CONCIERGE = void 0;
exports.verticalGap = verticalGap;
exports.CONCIERGE = {
    // round floating entry, bottom-right corner, below the FAB.
    // 104rpx (same width as the FAB) is the smallest circle that holds the
    // "管家" label at a legible size; the geometry is unchanged from the
    // pre-Chinese revision (only the label's font-size moved, see index.wxss),
    // so AC5's gap arithmetic below is untouched.
    size: 104,
    right: 24,
    bottom: 24,
};
exports.FAB = {
    // square-ish floating publish button, stacked above the concierge
    width: 104,
    height: 104,
    right: 24,
    // computed: concierge occupies [bottom, bottom+size]; the FAB starts gap above it
    bottom: exports.CONCIERGE.bottom + exports.CONCIERGE.size + 16,
};
// AC5 asserts verticalGap() >= 16 for every viewport (rpx scales with screen
// width, so the gap is viewport-independent by construction).
function verticalGap() {
    return exports.FAB.bottom - (exports.CONCIERGE.bottom + exports.CONCIERGE.size);
}
