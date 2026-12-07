// AC1 (code side): the grid class produced for 1 / 2 / 4 / 5 / 9 images must
// match the ticket's column rule, because the screenshots show the result of
// exactly this function. 0 images -> no grid at all.

const test = require("node:test");
const assert = require("node:assert/strict");

const { gridColumns, gridClass } = require("../core/grid-rule");

test("0 images: no grid", () => {
  assert.equal(gridColumns(0), 0);
  assert.equal(gridClass(0), "");
});

test("1 image: single, keeps aspect ratio (capped at 2/3 width in WXML)", () => {
  assert.equal(gridColumns(1), 1);
  assert.equal(gridClass(1), "grid--single");
});

test("2, 3, 4 images: two columns", () => {
  for (const n of [2, 3, 4]) {
    assert.equal(gridColumns(n), 2, "count " + n);
    assert.equal(gridClass(n), "grid--cols-2", "class for " + n);
  }
});

test("5..9 images: three columns", () => {
  for (const n of [5, 6, 7, 8, 9]) {
    assert.equal(gridColumns(n), 3, "count " + n);
    assert.equal(gridClass(n), "grid--cols-3", "class for " + n);
  }
});

test("defensive: >9 renders three columns, negative renders none", () => {
  assert.equal(gridColumns(10), 3);
  assert.equal(gridColumns(-1), 0);
});
