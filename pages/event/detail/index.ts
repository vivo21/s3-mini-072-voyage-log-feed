// pages/event/detail — navigation target of the feed card's event mini-card.
// Event content belongs to the events module; this stub renders the query
// params so the tap path is verifiable end-to-end.
Page({
  data: {
    eventId: "",
  },
  onLoad(this: PageInstance, options: Record<string, string | undefined>) {
    this.setData({ eventId: (options && options.event_id) || "" });
  },
});
