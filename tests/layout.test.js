// AC5 (code side): the publish FAB and the concierge entry are positioned
// from ONE module (core/layout.js) and bound inline in the WXML, so overlap
// would mean the page contradicts this module in two places. The gap is in
// rpx, which scales with screen width — viewport-independent by construction.

const test = require("node:test");
const assert = require("node:assert/strict");

const { CONCIERGE, FAB, verticalGap } = require("../core/layout");

test("AC5: FAB bottom edge stays at least 16 rpx above the concierge top edge", () => {
  const conciergeTop = CONCIERGE.bottom + CONCIERGE.size;
  assert.ok(FAB.bottom - conciergeTop >= 16, "gap was " + (FAB.bottom - conciergeTop));
  assert.equal(verticalGap(), FAB.bottom - conciergeTop);
});

test("AC5: both entries hug the same right edge and fit inside 750 rpx", () => {
  assert.equal(FAB.right, CONCIERGE.right);
  // widest of the two + right offset must stay on screen (750rpx viewport)
  const widest = Math.max(FAB.width, CONCIERGE.size);
  assert.ok(FAB.right + widest <= 750, "widest entry fits the viewport");
});

test("AC5: the FAB never reaches below the concierge's occupied band", () => {
  // FAB occupies [FAB.bottom, FAB.bottom + FAB.height] from the bottom;
  // the concierge band is [0, CONCIERGE.bottom + CONCIERGE.size].
  assert.ok(FAB.bottom >= CONCIERGE.bottom + CONCIERGE.size + 16);
});
