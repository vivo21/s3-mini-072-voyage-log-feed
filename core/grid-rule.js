"use strict";
// Grid layout decision for the image grid (ticket):
//   1 image   -> original aspect ratio, max 2/3 screen width
//   2-4       -> two columns
//   5-9       -> three columns
// One pure function returns the modifier class; the component renders from it
// and the unit test asserts the same class names, so screenshots and code
// cannot disagree (SOP 4.3).
Object.defineProperty(exports, "__esModule", { value: true });
exports.gridColumns = gridColumns;
exports.gridClass = gridClass;
function gridColumns(imageCount) {
    if (imageCount <= 0)
        return 0;
    if (imageCount === 1)
        return 1;
    if (imageCount <= 4)
        return 2;
    // The ticket caps samples at 9; anything beyond renders as three columns.
    return 3;
}
function gridClass(imageCount) {
    const cols = gridColumns(imageCount);
    if (cols === 0)
        return "";
    if (cols === 1)
        return "grid--single";
    return "grid--cols-" + cols;
}
