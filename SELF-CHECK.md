# p2268 交付自查报告（S3-MINI-072 Voyage Log Feed）

> 状态：**审核后修复完成，冻结待再次交叉验证。未 push、未 POST solution**（SOP R1）。
> 自查时间：2026-12-07（本地，第二轮）。工程：`D:/ClawHunt/deliverables/p2268-voyage-log-feed/`
> 本地 git 基线：分支 `main`，工作树 clean；**最终 SHA 以放行后 push 的远程 HEAD 为准**
> （1284 files，含刻意入库的 `miniprogram_npm/`，1193 个 TDesign 产物文件）。

## 本轮修复（审核发现 → 处置）

| # | 审核发现 | 处置 | 证据 |
|---|---|---|---|
| 1 | 截图 10 是假 AC4 证据（caption 说 post-26 置顶，画面是默认列表；与 11 的像素差 0.1） | wxshot 加"带 query 的图先跳别的页面再回"；10 加 `Member 26` DOM 断言 | `10-pin-postid.png` + `tap_expect_ok=true` |
| 2 | 01 与 05 字节相同（sha256 一致），15 张实际 14 画面 | 05/06 改用 post-10（1 图长文），15 张 sha256 全不同 | manifest `duplicate frames: none` |
| 3 | Concierge 文字溢出 96rpx 圆 | 圆改 104rpx（与 FAB 同宽），文字两行 16rpx | `11`/`12`/`13` 底部放大目视 |
| 4 | 未认证空态仍显示 FAB 与 Concierge | 两个悬浮入口包进 `wx:if="{{authorized}}"` | `12-unauthorized.png` 右下角为空 |
| 5 | 确认框"取消"与英文界面混排 | `cancelText: "Cancel"` | `14-delete-confirm.png` 按钮全英文 |
| 6 | like-manager 跨窗口竞态：A 失败污染 B 的乐观基线并发出错误体 | 回滚点改为"最后服务端确认状态"（`confirmed`），失败时取消在途窗口 | 新增 3 条测试 + M2/M3 变异体 |
| 7 | isLong 用 170 字符近似 6 行，中文会丢正文 | 新增 `core/text-length.ts`：CJK 双宽、换行整行、阈值 300 | 新增 `text-length.test.js` 6 条 |
| 8 | `tap_expect` 失败只打日志，不落盘不阻断 | manifest 记录 `tap_expect` 明细 + `tap_expect_ok`，失败 exit 1 | `shots.json` 4 条断言全 ok |

## 4.1 内容与规格

| AC（工单原文，en） | 测试文件 → 测试名 | 结论 |
|---|---|---|
| AC1 four card types (0/1/4/9 images) | `tests/image-grid.test.js`（0/1/2-4/5-9/>9/-1 七断言）、`tests/mock-dataset.test.js`（四种图数样本存在） | 有 |
| AC2 like failure rolls back state and count | `tests/like-rollback.test.js`（单窗口回滚 + 成功不回滚 + 两击 burst 回滚到起点 + 跨窗口失败取消在途窗口 + 旧成功不覆盖新确认 + 旧失败不污染新状态） | 有 |
| AC3 3 taps in 300 ms → 1 request | `tests/like-coalesce.test.js`（0/120/280ms 三击=1 请求且体=终态；299ms 加入窗口；跨界两窗口；不同帖独立窗口） | 有 |
| AC4 post_id opens with post at top | `tests/deep-link.test.js`（post-26 不在第一页仍置顶+highlight、去重、缺帖不崩、HIGHLIGHT_MS=2000） | 有 |
| AC5 FAB and concierge do not overlap | `tests/layout.test.js`（verticalGap ≥ 16、同右边、入 750rpx 视口） | 有 |

规格里点名的事务逐项实现核对（范围段）：t-tabs 全部/我的 ✓、横向标签（All+6 预设，`core/tag-config.ts`）✓、头像/昵称/企业·职位/认证/相对时间（刚刚/N分钟前/N小时前/超7天日期，`core/relative-time.ts` + 测试四边界）✓、正文 6 行折叠+全文展开 ✓（`core/text-length.ts` 按视觉宽度判定，中文不再漏按钮）、图片网格（1 原比例≤2/3 屏宽 / 2–4 两列 / 5–9 三列 / wx.previewImage）✓、关联活动小卡跳详情 ✓、点赞按钮与计数 ✓、乐观更新+回滚+toast ✓、300ms 合并 ✓、Mine 审核角标/未通过原因+删除 ✓（Mine 过滤改为 `author_is_me`，不再混入他人 pending）、分享 path `?post_id=` 置顶高亮 ✓、悬浮发布按钮在管家入口上方跳 publish ✓、下拉刷新+触底加载 ✓、未认证空态（悬浮入口一并隐藏）✓。

边界输入：空 feedList（tab 切换清空再加载）、超长 body（post-10 >170 字符触发 Full text）、超长单图 1600×400（max-width 66.6vw）、图数 >9 与 -1（grid-rule 钳制）、未来时间戳（钳到 just now）、重复删除（404）、缺帖深链（不崩回退首页）、中文 151 字（新阈值触发）。

虚构数据：作者 `Member N`、企业 `Demo Co. N`，测试 `mock-dataset.test.js` 断言无真实名；客户名称全仓 0 处。

## 4.2 交付物逐项对照（工单【交付物】原文六条）

| # | 工单原文条目 | 证据位置 | 状态 |
|---|---|---|---|
| 1 | 页面代码（Page code） | `pages/log/feed/`（feed 页 .ts/.wxml/.wxss/.json）+ `pages/log/publish/`、`pages/event/detail/`（工单点名的跳转目标桩页） | 有 |
| 2 | 动态卡片与图片网格组件（feed card and image grid components） | `components/feed-card/`、`components/image-grid/` | 有 |
| 3 | mock 数据（≥30 条，含 0/1/4/9 图样例） | `core/mock-data.ts`：31 条 = 0×8 / 1×8 / 4×8 / 9×7；`mock-dataset.test.js` 断条数与分布 | 有 |
| 4 | 截图（screenshots） | `evidence/screenshots/` 15 张 + `shots.json`（bytes/sha256/caption/tap_expect_ok 实算） | 有（见 4.3） |
| 5 | 单元测试（unit tests） | `tests/` 9 文件 53 tests | 有 |
| 6 | README（运行与测试方法、对接点） | `README.md`：Run it / Run the tests / 截图重跑 / Integration points / Review round 五节 | 有 |

反向再读：仓库每个文件都能指到上表某条；`miniprogram_npm/` 指到 README「Run it」第 2 步（免 npm 步骤可编译）。`tsconfig.json`/`globals.d.ts` 支撑「tsc 可复现编译」。无多余业务文件。

## 4.3 证据覆盖（15 张，每图 caption，4 条 DOM 断言）

- 主视图：`11-default-feed`（375×812 模拟器整页，含双悬浮入口，AC5）。
- AC 点名状态：`01`–`04`（0/1/4/9 图卡片，AC1）、`10-pin-postid`（post_id 置顶，DOM 断言 `#card-0` 昵称 = `Member 26`，AC4）、`12-unauthorized`（未认证空态，悬浮入口不渲染）、`08-mine-review`（审核角标+拒绝原因+删除钮）、`09-tag-filter`（标签筛选态）。
- 可点控件展开/结束态：`05`+`06`（post-10 折叠→点 Full text→展开，断言 `Full text`→`Collapse`）、`13-like-optimistic`（点赞乐观态，断言计数 `3`→`4`）、`14-delete-confirm`（wx.showModal 二次确认，按钮 Cancel/Delete）、`15-event-detail-nav`（活动卡跳 stub 详情页带 event_id）、`07-event-card`（活动小卡+1600×400 超宽图）。
- 可重跑：`node scripts/make-shots.cjs` + 一条 wxshot 命令（README 内写明）；sha256 由 wxshot 实算写盘。15 张 sha256 互不相同（无重复帧）。
- **取舍如实标注**：AC2 回滚的失败路径以单测为准（工单 AC2 原文即「unit test mocking API failure」）；截图 13 只展示成功乐观态（mock 恒 resolve），失败 toast+回滚未截图——automator 里切换 transportOverrides 需要页面级注入钩子，现无，不虚报。AC4 用单测+截图（工单允许「unit test or screen recording」）。

## 4.4 测试有效性（反向验证）

命令：`node scripts/mutcheck.cjs` → 12-07 第二轮实测 **8/8 mutants killed**（M1 不回滚 / M2 回滚点漂移到最后一次点击 / M3 发窗口前状态 / M4 守卫禁用 / M5 pin no-op / M6 7 天边界 off-by-one / M7 5 图落入两列带 / M8 FAB 与管家重叠）。

M2/M3 在本轮 like-manager 重构后重写了语义（原 M2 依赖 `snapshot` 字段，重构后该字段已不存在；原 M3 注入 `e.snapshot` 会抛错，属于「假杀死」）。新变异体直接攻击 `confirmed` 模型：M2 让回滚点跟随最后一次 tap，M3 让请求体发窗口前状态——两者都被测试抓红。

人工字面期望：`like-coalesce` 断言请求体 `{liked:true,count:5}`、`relative-time` 断言 `"59 minutes ago"` 等字面串，非快照生成；`layout` 断言 gap=16 来自手算；`text-length` 断言中文 150/151 字的字面分界。测试与实现不共享坐标假设（AC5 用几何不等式 + 变异体双向夹逼）。

## 4.5 真实输入验证（本单形态下的对应物）

无外部语料可用（纯 mock 前端单）。等效验证：
- `feed-store.test.js`：全量翻页无重叠、created_at desc、All 只含 approved / Mine 只含本人（`author_is_me`）、tag 过滤计数守恒（分页总数 == 全集过滤数）。
- `mock-dataset.test.js`：数据契约反向锁死（唯一 id、四种图数、rejected 必带 reason、event 字段、三时间桶都有样本）。
- `relative-time` 独立 oracle：手工算 59min/60min/23h/7d 四个跨界点期望字面串。
- `text-length` 独立 oracle：中英文各三个边界点（150/151 中文字、300/301 英文单位、换行计整行）。
- 「旧实现 vs 新实现」差异量不适用（无旧实现），由 4.4 变异体代替。

## 4.6 仓库与可访问性（**放行后动作，当前未完成**）

- [x] git 基线本地干净：`git status` clean。
- [x] `.gitattributes` `* -text` 已放（防 clone 后哈希全红）。
- [ ] 远程 push：计划 `vivo21/s3-mini-072-voyage-log-feed`（public），走 Deploy key + SSH（`github.com:443` 被本机代理拦）；每仓库单独生成 `~/.ssh/clawhunt_p2268`。
- [ ] 匿名 raw 逐字节核对 + 全新 clone 跑 `npm test`（53/53）+ `scripts/linkcheck.py`。
以上四项属放行后步骤，自查报告不预先声称。

## 4.7 自述一致性（R3，数字当场回读）

- `npm test`（项目内 typescript 7.0.2）→ `# tests 53 / # pass 53 / # fail 0`（12-07 第二轮实测）。
- `node scripts/mutcheck.cjs` → `8/8 mutants killed`（12-07 第二轮实测）。
- `node scripts/make-shots.cjs` → 15 shots；wxshot 全套 15/15 落盘 + 4/4 tap_expect ok（12-07 第二轮实测，manifest 内 `tap_expect_ok=true`）。
- 15 张 sha256 互不相同（`duplicate frames: none`）。
- Node v22.23.4 / TypeScript 7.0.2 / tdesign-miniprogram 1.18.0（`node -e require(...)` 回读）。
- mock 31 条、图分布 8/8/8/7（`node -e` 回读）。README 与本报告数字与上述输出一致。

## 4.8 经济动作

- 交付形态：代码 → public GitHub 仓库（`repo_visibility=public`、`delivery_channel=platform_only`，1911/2007 实证过的正规路径）+ 正文贴 commit SHA 与逐文件哈希。
- deadline **2026-12-14**、`max_rework=3`、rework_count=0、escrow funded 11875 分（$118.75）。
- 知识包：`knowledge_ratio=10`、`knowledge_status=none`，按 SOP 4.10 在提交后窗口内算账报主人拍板，本次自查不动作。
- 验收后 96h 分享窗口待办挂起。

## 已知取舍与不确定性（不装没看见）

1. `miniprogram_npm/` 1193 个 TDesign 编译产物入库：为「clone 即可编译」服务；若主人认为应 .gitignore + README 注明 build-npm 步骤，改一行即可。
2. AC2 失败路径无截图（见 4.3 取舍段）。
3. publish / event detail 为桩页：工单只点名「跳 pages/log/publish」「点击跳活动详情」，本单范围不含这两页实现；README 已标注。
4. 单测用 node:test 而非 jest：TypeScript 7 与 ts-jest 不兼容的实证结论（toolbox README 坑 6）；README 已写明。
5. 折叠判定用视觉宽度估算而非真实渲染行数：`createSelectorQuery` 拿不到被 clamp 后的完整高度，临时展开测高会闪屏；阈值按中英文各 6 行标定，混合文本可能有 ±1 行误差。已在 `core/text-length.ts` 注释说明。
6. Concierge 字号 16rpx 在 375pt 屏约 8pt，偏小但保证不出圈；若客户要求更大字，需要把圆再放大或改图标。
