// Image grid: the layout decision (1 -> aspect, 2-4 -> two cols, 5-9 -> three
// cols) is ONE pure function in core/grid-rule; this component only renders
// the class it returns, and tests/image-grid.test.js asserts the same class
// names — so the AC1 screenshots and the code are pinned to each other.

import { gridClass } from "../../core/grid-rule";
import type { PostImage } from "../../core/types";

Component({
  properties: {
    images: { type: Array, value: [] },
  },

  data: {
    gridClass: "",
  },

  observers: {
    images: function (images: PostImage[]) {
      this.setData({ gridClass: gridClass(images ? images.length : 0) });
    },
  },

  methods: {
    // ticket: tap previews via wx.previewImage with the full url list and the
    // tapped index
    onCellTap(this: ComponentInstance, e: { currentTarget: { dataset: { index: number } } }) {
      const index = e.currentTarget.dataset.index;
      const urls = (this.data.images as PostImage[]).map(function (im) {
        return im.url;
      });
      wx.previewImage({ current: urls[index], urls: urls });
    },
  },
});
