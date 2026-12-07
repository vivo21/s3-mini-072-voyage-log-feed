"use strict";
// Demo session flag drives the unauthenticated empty state (ticket: guests
// see a guided authorisation empty state). Screenshots flip it via setData.
App({
    globalData: {
        authorized: true,
    },
});
