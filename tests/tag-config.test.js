// Tag copy: the ticket names 全部 + six preset tags. `value` is what the page
// sends to GET /api/mini/posts?tag= (a latin query code), `label` is what the
// member reads. Review round 1 of ticket 2268 was rejected because every one
// of these labels shipped in English, so this file pins the Chinese copy and
// the fact that the wire value did NOT change language.

const test = require("node:test");
const assert = require("node:assert/strict");

const { PRESET_TAGS, ALL_TAG, tagLabel, tagLabels } = require("../core/tag-config");

const LATIN = /[a-z]/i;

test("全部 + six preset tags, every label is Chinese and non-empty", () => {
  const chips = [ALL_TAG].concat(PRESET_TAGS);
  assert.equal(chips.length, 7, "全部 + 6 preset tags");
  assert.equal(ALL_TAG.label, "全部");
  for (const chip of chips) {
    assert.equal(chip.label.length > 0, true, chip.value + " has a label");
    assert.equal(LATIN.test(chip.label), false, chip.value + " label still has latin: " + chip.label);
  }
});

test("wire values stay latin: they are the ?tag= query parameter", () => {
  for (const chip of PRESET_TAGS) {
    assert.match(chip.value, /^[a-z_]+$/, "query value for " + chip.label);
  }
  assert.equal(ALL_TAG.value, "all");
});

test("tagLabel maps a post's tag codes to the same Chinese chips", () => {
  for (const chip of PRESET_TAGS) {
    assert.equal(tagLabel(chip.value), chip.label);
  }
  assert.deepEqual(tagLabels(["site_visit", "recruitment"]), ["企业走访", "招聘"]);
  // a tag the backend adds later must still render something, not an empty chip
  assert.equal(tagLabel("new_backend_tag"), "new_backend_tag");
  assert.deepEqual(tagLabels([]), []);
});
