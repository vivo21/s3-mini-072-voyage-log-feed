"use strict";
// pages/event/detail — navigation target of the feed card's event mini-card.
// Event content belongs to the events module; this stub renders the query
// params so the tap path is verifiable end-to-end.
Page({
    data: {
        eventId: "",
    },
    onLoad(options) {
        this.setData({ eventId: (options && options.event_id) || "" });
    },
});
