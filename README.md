【Ticket 2268 · S3-MINI-072 Voyage Log Feed Page】delivering / 2026-12-08 (rework round 1)

# Voyage Log Feed — `pages/log/feed` (WeChat Mini Program)

Native WeChat Mini Program + TypeScript + TDesign Mini Program components, as
the ticket's technical conventions require. All data comes from an in-repo
mock store shaped exactly like the future backend endpoints, so the page runs
offline with zero configuration.

## Run it (WeChat DevTools)

1. Import this directory as a Mini Program project (AppID: the public test
   AppID `wx00482a5956d70b34` is pre-filled in `project.config.json`; any
   test AppID works).
2. `Tools → Build npm` in the IDE (equivalently `cli build-npm`). This
   generates `miniprogram_npm/tdesign-miniprogram/…` from the single
   dependency `tdesign-miniprogram@1.18.0` (+ `tslib`). The compiled
   `miniprogram_npm/` is committed, so a fresh clone runs without any npm
   step.
3. Compile and run. The entry page is `pages/log/feed/index`.

TypeScript note: the project compiles TS **itself** (`tsc -p tsconfig.json`
emits CJS next to each `.ts`, `outDir: "."`); the IDE does not use
`useCompilerPlugins` — that combination breaks DevTools automation, see
`D:/ClawHunt/toolbox/wx-miniprogram-page/README.md`. Committed `.js` files
are generated artifacts; `.ts` files are the source.

## Run the tests

```
npm install          # dev dependency: typescript only (build-time)
npm test             # = tsc -p tsconfig.json && node --test "tests/*.test.js"
```

58 tests, node:test against the compiled CommonJS output — no jest, no
jsdom, no miniprogram-simulate; core logic (like manager, pinning, grid
rule, relative time, layout, mock dataset, store, fold threshold) is plain
TS modules with no `wx` calls, so unit tests need no simulator.

Reverse validation (proof the tests actually catch regressions):

```
node scripts/mutcheck.cjs   # injects 8 known defects into the compiled
                            # core; each must turn its test red
```

Expected: `8/8 mutants killed` (M1 no-rollback, M2 rollback point follows
the last tap, M3 request body carries the pre-window state, M4
generation-guard off, M5 pin no-op, M6 7-day boundary off-by-one, M7
5-image grid band, M8 FAB/concierge overlap).

## Reproduce the screenshots

```
node scripts/make-shots.cjs     # builds evidence/shots.json from the SAME
                                # compiled mock-data + relative-time modules
node ../../toolbox/wx-miniprogram-page/scripts/wxshot.cjs \
     --project . --appid wx00482a5956d70b34 --page pages/log/feed/index \
     --shots evidence/shots.json --out evidence/screenshots
```

Requires WeChat DevTools with the automation port (`cli auto`). Fifteen
screenshots; `evidence/screenshots/shots.json` records file, bytes, real
sha256 and a caption per shot. Four shots also carry DOM assertions
(`tap_expect`, recorded with `tap_expect_ok`): 05/06 assert the fold control
flips `全文` → `收起`, 13 asserts the like count `3` → `4`, and 10
asserts the deep-linked card's nickname is `会员26` — a lost
`?post_id=` query now fails the run instead of silently producing a
default-feed screenshot.

## What is where

| Path | Role |
|---|---|
| `pages/log/feed/` | the feed page: tabs, tag filter, pagination, deep-link pinning, floating entries |
| `components/feed-card/` | one card: header, clamped body + 全文/收起, tags, review states, like |
| `components/image-grid/` | image grid: 1-image original-ratio / 2–4 two-col / 5–9 three-col, `wx.previewImage` on tap |
| `core/like-manager.ts` | optimistic like: 300 ms coalescing window, rollback, toast, generation guard |
| `core/pin.ts` | deep-link pin-to-front + 2 s highlight |
| `core/grid-rule.ts` | the 0/1/2–4/5–9 column rule (pure) |
| `core/relative-time.ts` | 刚刚 / N 分钟前 / N 小时前 / N 天前, date past 7 days |
| `core/text-length.ts` | fold threshold: visual width (CJK double, newline = one line), 300 units ≈ 6 lines |
| `core/layout.ts` | single source of FAB and concierge geometry (AC5) |
| `core/tag-config.ts` | 全部 + the six preset tags; `value` = latin `?tag=` code, `label` = Chinese copy |
| `core/mock-data.ts` | 31 Chinese fictional posts: 0×8, 1×8, 4×8, 9×7 images; pending/rejected samples; all three time buckets |
| `services/feed-store.ts` | in-memory store behind the endpoint shapes (paging, tab/tag filters, like persistence, delete 404) |
| `services/feed-api.ts` | the ONLY module the page imports for server access — the swap-in point below |
| `tests/` | 10 files, 58 tests; each filename names the AC it guards |
| `scripts/mutcheck.cjs` | defect injection harness (SOP 4.4) |
| `evidence/` | shots.json manifest + 15 screenshots (all sha256-distinct) |

## Acceptance criteria → evidence

| AC | Implementation | Unit test | Screenshot |
|---|---|---|---|
| 1. four card types (0/1/4/9 images) | `core/grid-rule.ts`, `components/image-grid/` | `image-grid.test.js`, `mock-dataset.test.js` | `01`–`04` |
| 2. like failure rolls back state and count | `core/like-manager.ts` (snapshot before window, restore on reject, toast) | `like-rollback.test.js` (rejecting setLike stub via `transportOverrides`) | — (AC names the test) |
| 3. three taps in 300 ms → one request | `core/like-manager.ts` (fixed window from first tap, request body = final state) | `like-coalesce.test.js` | — |
| 4. `?post_id=` opens with that post on top | `core/pin.ts`, `loadPinned` in the page (single-post endpoint even when the post is off page 1) | `deep-link.test.js` (post-26 is older than page 1) | `10-pin-postid.png` (DOM-asserted: `#card-0` nickname = `会员26`) |
| 5. publish FAB and concierge entry do not overlap | `core/layout.ts` (FAB bottom = concierge bottom + size + 16 rpx) | `layout.test.js` (gap ≥ 16, M8 mutant) | `11-default-feed.png` |

## Integration points (mock → real backend)

Everything server-shaped funnels through `services/feed-api.ts`. Replace its
four methods with `wx.request` calls; the page, components and core never
touch transport:

| FeedApi method | Future endpoint | Notes |
|---|---|---|
| `listPosts({tab, tag, cursor, pageSize})` | `GET /api/mini/posts` | response contract: `{items, has_more, next_cursor}` (see `core/types.ts` `ListResponse`); `tab=all` returns approved posts only, `tab=mine` adds own pending/rejected |
| `getPost(postId)` | `GET /api/mini/posts/{id}` | deep-link pin (AC4) depends on this working for posts outside page 1 |
| `setLike(postId, {liked, count})` | `PUT /api/mini/posts/{id}/like` | body carries the **final** coalesced state; any rejection triggers rollback |
| `deletePost(postId)` | `DELETE /api/mini/posts/{id}` | Mine-tab rejected-post delete; 404 on double delete |

Auth: the page reads `getApp().globalData.authorized`; wire `wx.login` +
session exchange there. The unauthenticated empty state (screenshot `12`) is
already driven by that flag.

## Data hygiene

All authors/companies are fictional (`会员N`, `示例企业N`) and the sample copy is Chinese, matching the member-facing UI; no real
personal or enterprise data; the client name appears nowhere. Images are
generated sample PNGs under `assets/` (no network at runtime).

## Environment facts (as measured)

- Node.js v22.23.4, TypeScript 7.0.2 (compiled with
  `node .../typescript/bin/tsc -p tsconfig.json`), tdesign-miniprogram 1.18.0.
- WeChat DevTools 2.02.2611301, base library 3.6.4, test AppID
  `wx00482a5956d70b34`.
- Test run on 2026-12-08 (after the Chinese-copy rework): 58/58 pass;
  `mutcheck.cjs`: 8/8 killed; 15/15 screenshots with 4/4 DOM assertions.

## Review round (2026-12-07)

An independent audit found and this revision fixes:

1. **Screenshot 10 was a false AC4 proof** — the caption claimed post-26 was
   pinned while the frame was the default feed (pixel diff against shot 11:
   0.1 mean). Root cause: repeated `reLaunch` to the same path reuses the
   page instance and skips `onLoad`, so the query string never arrived; the
   shot had no assertion to catch it. Fixed in `wxshot.cjs` (reset via a
   different page before a query shot) and pinned by the `会员26`
   assertion.
2. **Shots 01 and 05 were byte-identical** (same sha256). 05/06 now use
   post-10 (one image), a frame no other shot occupies.
3. **Concierge label spilled outside its circle.** Circle widened to 104rpx
   (same as the FAB) and the label set on two lines at 16rpx.
4. **Guest empty state still rendered the floating entries.** Both are now
   inside `wx:if="{{authorized}}"`.
5. **Delete dialog mixed Chinese "取消" with English labels.** `cancelText`
   is now explicit.
6. **Like manager rolled back to the wrong point when a request failed
   while the next window was open** — the next window's baseline contained
   the failed request's unconfirmed effect. Rollback now targets the last
   server-confirmed state, and the waiting window is cancelled.
7. **Fold threshold counted raw characters** — a 151-character Chinese body
   (6.04 lines) rendered clamped with no control. `core/text-length.ts`
   counts CJK as double width and newlines as a full line.
8. **`tap_expect` failures were logged but not persisted** — they now land
   in the manifest (`tap_expect_ok`) and fail the run.

## Rework round 1 (2026-12-08): the copy is Chinese now

The client rejected round 1 on one point: every string the ticket names in
its scope paragraph was shipped in English, on a member-facing Chinese mini
program. No behaviour changed — the grid rule, the like coalescing/rollback,
the deep-link pin, the 6-line fold threshold and the floating-entry geometry
are byte-identical, and the same 8 mutants die.

| # | Rejected item (ticket copy) | What changed |
|---|---|---|
| 1 | 相对时间 刚刚 / N 分钟前 / N 小时前 (blocker) | `core/relative-time.ts` returns `刚刚` / `N 分钟前` / `N 小时前` / `N 天前`; past 7 days still a date. `tests/relative-time.test.js` asserts the Chinese strings, plus a sweep test that fails if latin copy ever returns |
| 2 | 正文 6 行折叠, 点「全文」 | `feed-card.wxml` control reads `全文` / `收起` |
| 3 | 审核中角标, 未通过原因 + 删除 | card reads `审核中` / `未通过` / `删除`; the `wx.showModal` confirm (title/content/confirm/cancel) and all toasts are Chinese too |
| 4 | 全部 + 6 个预设标签 | `core/tag-config.ts` labels: 全部 / 行业交流 / 企业走访 / 政策速递 / 会员动态 / 招聘 / 活动回顾. `value` stays the latin `?tag=` code; `tagLabel()`/`tagLabels()` map it for the card chips, so `#site_visit` no longer leaks onto the card as English |
| 5 | 未认证空态, FAB, 页面标题 | 登录后查看会员航海日志 / 完成一次授权即可，信息流会立即刷新 / 立即登录; FAB `发布`; title `航海日志` (page json + app json) |
| extra | the rest of the chrome | tabs 全部 / 我的, 加载中… / 没有更多了, 活动详情 ›, concierge 管家, stub pages 发布动态 / 活动详情. Mock sample content is Chinese too (会员N / 示例企业N / Chinese bodies, reasons, event titles); the 31 posts, the 0/1/4/9 image distribution and every field keep their shape |

Tests: 58/58 (was 53; +1 latin-sweep, +1 "every mock body clears the fold
threshold", +3 in `tests/tag-config.test.js`). `mutcheck.cjs`: 8/8.
Screenshots: all 15 re-shot against the Chinese UI, same DOM assertions.


