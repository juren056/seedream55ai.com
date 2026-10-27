> Historical source-project record. This is not a current Seedream deployment instruction. Use `wrangler.production.json` for production identity.

# 上站执行与验收记录

记录日期：2026-10-26。模型接入与上线验收进行中；未通过的商业/真实调用门槛不宣称完成。由 site-launch-operator 的 launch-record 模板填写，凭证不入库。

## 项目和范围

- 产品身份、语言、用户任务：Seedream 5.5 独立站；仅 en/zh；生图、参考图编辑、积分购买。
- 商业模式/本轮核心业务闭环、选用模块及不适用模块：保留现有 Stripe 价格、积分、登录和存储。新增模型价格及真实调用预算待确认。
- 主域名及 www 策略：https://seedream55ai.com；沿用现有 www 策略，本轮不改 DNS。
- 仓库/工作区/分支/HEAD/原有改动：E:/GitHub/seedream55ai.com；分支 codex/seedream55-homepage；起点 a95507a（活动源码 e0b14a3db899）；初始工作区干净。
- 托管商/账号显示名/项目/资源类型：Cloudflare Worker seedream55ai-com；D1 seedream55ai-db；R2 seedream55ai-uploads。不得操作原站。
- 构建 root / 命令 / output / 生产分支：仓库根；pnpm build，pnpm cf:ci:build --prebuilt，pnpm cf:deploy --prebuilt；隔离目录 .artifacts/seedream-launch-final/output。
- 静态/SSR/API/任务运行入口，数据库/对象存储/邮件/支付依赖（只记录配置名，不记录密钥）：170 静态页面、TanStack/Nitro Worker、fal 队列与回调、SeeAPI、Stripe。所有现有生产密钥保持原样。
- 本轮授权范围及明确不在范围的任务：核验全部 Seedream 模型、修复适配、全面检查、自动部署安全变更。5.5 不猜端点/报价，不付真实 Stripe 订单，不启用未经验收模型，不改变现有价格。
- 历史报告、对应版本、哪些已被新证据覆盖：沿用两语言与公共品牌清理报告；本报告补充实际 Google 管理员登录、Stripe Live 会话创建、模型官方参数及依赖检查。

## 页面任务表

| 原始任务                  | 优先级 | 用户意图与来源   | 目标 URL                     | 保留/更新/合并/新建/观察 | 状态与证据                         |
| ------------------------- | ------ | ---------------- | ---------------------------- | ------------------------ | ---------------------------------- |
| Seedream 全系列与上线检查 | P0     | 用户本轮明确要求 | /、/admin/settings、生成 API | 更新                     | 参数接入就绪，真实调用及定价待确认 |

## 14 步进度与证据

状态使用：保留/完成/待验证/阻碍/不适用；说明不适用或未完成的原因。各步可多轮迭代，证据注明环境、时间和版本。

| 步骤 | 工作                                      | 状态   | 实际动作/证据                                                       | 下一动作或不适用原因             |
| ---- | ----------------------------------------- | ------ | ------------------------------------------------------------------- | -------------------------------- |
| 1    | 身份、域名、仓库与页面清单                | 完成   | 独立 Seedream 身份及 en/zh；起点 a95507a                            | 不操作原站                       |
| 2    | 合并需求、页面与优先级                    | 完成   | 本轮模型接入和上线检查                                              | 定价/付费测试待确认              |
| 3    | 竞品研究、独立内容与数据来源              | 完成   | 官方目录与 13 份 OpenAPI                                            | 不采信第三方模型号               |
| 4    | 页面、数据库、搜索/工具及业务闭环         | 阻碍   | 11 个生成/编辑接口参数已适配                                        | 新模型空报价并禁用；等待商业确认 |
| 5    | 主题 UI、个性创新图标与尺寸文件           | 保留   | 15 场景与图标不变；补齐模型选择/管理分组                            | 视觉回归验收                     |
| 6    | 技术 SEO、sitemap、robots、GA4            | 完成   | 170 页面与 10 发现文档通过；SEO 元数据不变                          | 保留两语言索引策略               |
| 7    | 本地功能、移动端与媒体验收                | 完成   | 14 组测试、构建、类型检查、390/768/1440px 回归通过                  | 无费用调用                       |
| 8    | Cloudflare/选定平台、域名、HTTPS、跳转    | 完成   | 独立 Seedream 部署成功；apex HTTP 与 HTTPS www 均 301 到 HTTPS 主域 | 不改 DNS/原站                    |
| 9    | GitHub/既有自动发布、生产版本             | 完成   | 活动源码 ab14c5f8ed1e；Worker d64617c6-a12b-4a78-a16d-46a546a69bbb  | 回执为后续纯文档提交             |
| 10   | GSC、Bing 提交、收录及统计状态            | 未验证 | 保留现有 GSC/GA4/Bing 配置                                          | 本轮不声称已收录或有流量         |
| 11   | 竞品媒体用法参考、合法引用/自制、复测发布 | 不适用 | 本轮不改媒体                                                        | 保留已有来源与资产               |
| 12   | 原创位图批量生成、审阅、优化、插入、验证  | 不适用 | 本轮不生成图片                                                      | Sharp 升级后验证图标解码         |
| 13   | 最终版本自动上线与生产业务验收            | 阻碍   | 安全变更待部署；真实调用预算待确认                                  | 不宣称生成/审核/支付闭环已验收   |
| 14   | 适用推广与独立外链验收                    | 不适用 | 未授权推广动作                                                      | 无外部提交                       |

## 设计、内容和媒体

- 竞品优点→本站实现： 本轮未新增或未验证，沿用现有状态。
- 数据/事实来源与快照：fal 官方 /v1/models?q=seedream&limit=100 返回 13 接口、has_more=false；逐个获取官方 OpenAPI。精简输入快照：docs/evidence/seedream-fal-schema-20261026.json。
- UI 方向与被保留的 SEO/数据字段：保持首页构图、15 场景、双叶图标、现有 URL/canonical/hreflang；仅增加模型选择和管理配置分组。新模型不新建低质量占位 SEO 页面。
- 图标母版、衍生文件和声明： 本轮未新增或未验证，沿用现有状态。
- 图标概念、关键词/主题关系、创新点与小尺寸验收： 本轮未新增或未验证，沿用现有状态。
- 图片/视频来源、授权、版本、概念/实机/模拟/受控范围： 本轮未新增或未验证，沿用现有状态。
- 未观察到或未测试的内容：真实 fal 生图/编辑、SeeAPI 收费审核、真实 Stripe 付款与 Webhook 入账尚未验收。读取官方目录不等于成功生成。

| 页面/用户问题 | 素材用途与插入点 | 竞品参考及可借鉴优点 | 实际来源/许可/署名或自制替代 | 生图批次/提示词/文件 | 本地与生产验收 |
| ------------- | ---------------- | -------------------- | ---------------------------- | -------------------- | -------------- |

- 生成数、实际采用的独立资产数、插入位置数、多尺寸变体数分别记录： 本轮未新增或未验证，沿用现有状态。

## 本地验收

| 检查/命令与工作目录 | 范围 | 结果 | 证据/修复 |
| ------------------- | ---- | ---- | --------- |

## 发布与域名

- 发布 commit 或产物清单：ab14c5f8ed1e；21 个变更文件，生产资源经保护脚本发布。
- 构建及活动部署标识/时间：2026-10-26；d64617c6-a12b-4a78-a16d-46a546a69bbb。
- 自动触发证据（如适用）：沿用用户“以后都要自动部署上线”的授权，本轮经 cf:deploy 完成。
- DNS 改动前记录位置、实际改动、保留记录：本轮无 DNS 写操作。
- apex/www、证书、默认域名/预览策略：HTTPS 主站可达；HTTP apex 与 HTTPS www 均 301 至 HTTPS 主站；本地预览进程已清理。
- 深链/查询重定向、真实 404、robots/sitemap/favicon、生产关键操作：22 项生产检查通过；未授权 locale 302 保留 query；旧品牌 410；真实 404 正常。
- 上一个可用部署及回滚限制：前版 6953db25-af88-41e9-892b-3aa4e4408043；本轮无数据迁移，回退代码不改变现有配置和数据。

## 业务闭环（仅填写适用模块）

| 场景                                   | 环境：模拟/沙盒/生产 | 操作与预期                                    | 实际服务端/持久化结果                  | 证据与未验证项                                 |
| -------------------------------------- | -------------------- | --------------------------------------------- | -------------------------------------- | ---------------------------------------------- |
| 注册、登录、退出、恢复及跨账号资源隔离 | 生产 + 模拟          | Google SSO 管理员登录；下载/登录跳转回归      | 生产已进入 /admin；单元测试通过        | 未进行新账号注册、恢复邮箱收发、真实双账号隔离 |
| 正确套餐/币种/周期→支付→webhook→权益   | 生产 + 模拟          | 创建 Live Checkout，不付款；价格规则回归      | cs_live 会话创建成功，未持久化测试订单 | 实际付款、Webhook 入账未验证                   |
| webhook 验签、重复/乱序、失败恢复      | 模拟                 | fal 回调 token、积分账本回归                  | 测试通过                               | 生产有效支付事件重放未执行                     |
| 续费/取消/到期/退款对账（按产品规则）  | 模拟                 | 预付费/续费方式与积分规则测试                 | 通过；业务源码不变                     | 未操作真实客户订阅或退款                       |
| 工具任务/额度/失败重试/输出访问        | 模拟 + 生产配置读取  | 94 参数组合、SeeAPI 与输出审核、积分/下载测试 | 通过；生产 paid 开关和 allowlist 缺失  | 未作 fal/SeeAPI 收费调用；新模型保持禁用       |
| 内容、数据库查询或游戏数据/存档        | 本地                 | 170 公开页面及发现文档                        | 通过，无数据库迁移                     | 游戏存档不适用                                 |

- 数据迁移兼容、备份/恢复证据：无 schema 变更、无迁移、无删库、无凭证轮换。
- 生产与测试隔离、回调域名、监控告警和外部服务阻碍：本地预览使用隔离 Worker/D1 state；仅只读核验生产设置。生产付费模型开关及允许列表均未配置，Pro 实际 disabled。待价格确认和真实验收后才能开放。

## 搜索与统计

| 服务 | 对象                             | 当前状态 | 时间/版本/证据 | 尚未确认 |
| ---- | -------------------------------- | -------- | -------------- | -------- |
| GSC  | property、sitemap、代表 URL      | 未验证   |                |          |
| GA4  | property、stream、measurement ID | 未验证   |                |          |
| Bing | site、sitemap                    | 未验证   |                |          |

## 可选推广（仅已授权时）

| 平台与账号 | 规则/受众依据 | 动作 | 独立 URL | 草稿/排队/待审/可见/移除 | 验收时间与证据 |
| ---------- | ------------- | ---- | -------- | ------------------------ | -------------- |

## 交付

- 已完成与线上入口： 本轮未新增或未验证，沿用现有状态。
- 当前实际版本与验证范围： 本轮未新增或未验证，沿用现有状态。
- 未完成的必要工作、具体阻碍和下一动作： 本轮未新增或未验证，沿用现有状态。
- 交付材料位置： 本轮未新增或未验证，沿用现有状态。

## 模型接入清单与验收门槛

| 模型               | 官方生成/编辑端点前缀          | 本站状态                                                  |
| ------------------ | ------------------------------ | --------------------------------------------------------- |
| Seedream 5.0 Pro   | bytedance/seedream/v5/pro      | 既有 8/10 积分不变；生产付费总开关/允许列表未配置，未开放 |
| Seedream 5.0 Flash | bytedance/seedream/v5/flash    | 接口和参数就绪；新定价/真实验收待确认，禁用               |
| Seedream 5.0 Lite  | bytedance/seedream/v5/lite     | 同上                                                      |
| Seedream 4.5       | fal-ai/bytedance/seedream/v4.5 | 同上                                                      |
| Seedream 4.0       | fal-ai/bytedance/seedream/v4   | 同上                                                      |
| Seedream 3.0       | fal-ai/bytedance/seedream/v3   | 仅生图，没有编辑接口；禁用                                |
| Seedream 5.5       | 不猜测                         | 保持空 endpoint、空 credits、disabled                     |

每个生成端点后缀为 /text-to-image，编辑为 /edit；3.0 仅前者。另两个 Pro/Flash /layerize 接口已识别并记录，图层拆分输出和计费不能冒充普通编辑，尚未接入图层操作。

新模型不静默套用其他模型价格；其 credits 为空，服务端禁止提交。待确认建议为新增普通生图 8 积分、编辑 10 积分，现有套餐不变；真实接口验收预算建议总计不超过 US$2。尚无批准答复。

## 当前已取得的证据

- 生产 Google SSO 已成功进入管理员后台。
- 生产 Stripe 测试成功创建 cs_live 会话；没有付款，没有测试订单落库。此证据不代表 Webhook/续费/退款闭环已通过。
- 14 组无费用回归通过（详见 .artifacts/seedream-launch/test-results.json）：94 个官方 Seedream 输入参数组合，以及积分、审核、下载、登录和回调验证等。
- 修复 SeeAPI 管理测试：review 状态不得显示为通过。保留审核故障、隔离与积分扣退策略。
- 修复后台缺少 creative_studio 分组，补齐两语言模型开放设置和审核模型标签。
- Stripe 测试新增只读 health，检查账户收款、key 模式、本站回调地址和生命周期事件；默认只读，保留显式 checkout 会话创建。
- 依赖修复：生产 35 条告警（21 high）归零；包含开发工具的 67 条告警（1 critical/24 high）归零。移除未使用的本地 shadcn CLI 依赖；按项目约定仍可用 npx shadcn add。升级 Sharp 并验证 32px 图标可解码，图片文件不改动。
- pnpm audit --audit-level high：No known vulnerabilities found。完整本地构建/视觉复核及本轮部署结果将在取得证据后补填。

## 本地最终验证

- pnpm build：通过；隔离生产构建与 170 页 prerender 均 exit 0。
- TypeScript --noEmit：通过。
- 390px 中文深/浅色、768px 英文浅色、1440px 英文深色：首页、注册、登录、价格、博客均无横向溢出和 JS 错误；15 场景保留；没有提交收费任务。
- 12 篇中英文 Seedream 文章：标题、描述、canonical、图片和布局通过；旧品牌路径维持 410/noindex。
- 模型选择器：1440/390px 显示 5.5、Pro、Flash、Lite、4.5、4.0、3.0，切换后正确显示真实模型名称；未提交调用。
- 价格 hydration 回归通过，套餐金额与积分不变。
- 170 页面与 10 发现文档通过品牌审计；170 个 canonical/hreflang/indexability 与前次正式版本一致。
- 本地性能：仅记录浏览器导航时间，不宣称 Lighthouse 分数或生产实地 Core Web Vitals。
- 截图：.artifacts/two-locales/seedream-launch-final/（首页、登录、价格、文章和弹窗）；.artifacts/seedream-launch-final/review/（新增模型选择器）。
- 遗留视觉观察：模型选择器原有选中态及搜索焦点仍有少量黄色强调；本轮不改变已批准首页视觉构图。

## 本轮生产发布回执

- 活动源码提交：ab14c5f8ed1e；Cloudflare Version ID：d64617c6-a12b-4a78-a16d-46a546a69bbb。
- 生产构建、prerender、类型检查、cf:ci:build、Wrangler dry-run 和受保护的 cf:deploy 全部 exit 0。
- 生产 API x-app-version 已核对为 ab14c5f8ed1e。22 项 HTTP、价格积分、匿名权限、回调保护、旧 URL 与模型门槛检查通过。
- 生产 1440px 英文和 390px 中文模型选择器检查通过，无 JS 错误和页面溢出；截图位于 .artifacts/seedream-launch-final/production-review/。
- 生产 Google 管理员会话在发布后仍可访问后台；新模型开放分组与审核模型中英文标签上线。未点击保存或更改生产设置。
- Stripe 生产 health 通过：Live、charges_enabled=true、公钥模式一致、Signing Secret 已配置、正确本站回调地址有 1 个 enabled endpoint、关键生命周期事件无缺失、列表未截断。真实付款和有效 Webhook 入账仍未测试。
- 原站 legacy-source-com 发布清单前后完全相同；Seedream Worker Secret 名称清单前后相同，未轮换或覆盖密钥。
- 生产 fal_api_key 与 seeapi_api_key 已配置；SeeAPI 开关开启。生产 creative_paid_models_enabled 仍关闭，creative_enabled_model_ids 仍为空；因此全部 Seedream 生成入口仍未开放。
- 新增五个模型的接口/参数与 UI 接入已发布，但空计费规则和禁用门槛继续生效。正式开放须先完成定价确认、预算批准、逐端点真实调用、输出审核、扣退积分和存储验收；不能声称当前已全部可用。
- Pro/Flash 图层拆分两个接口仅做了官方 Schema 核验及目录记录，尚未接入操作或设定积分。
- 结论：安全修复已上线；生成业务的正式上线验收尚未完成。下一动作等待同轮两项集中确认：普通生图 8 / 编辑 10 积分是否适用新模型，以及 fal+SeeAPI 真实验收总预算是否允许不超过 US$2。

- 域名最终检查：HTTP apex 301 → HTTPS apex；HTTPS www 301 → HTTPS apex；TLS 请求成功（.artifacts/seedream-launch-final/domain-check.json）。

## Remaining-task sweep — 2026-10-26

The owner requests checking unfinished tasks and continuing them. This supersedes stale placeholder statuses earlier in this report; completed GSC/GA4 evidence is in docs/seedream55-sitemap-refresh.md.

| Task                                                | Current evidence/status                                                                                                               | Required next step                                                                                                                                     |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Seedream model generation/editing                   | Pro has its existing quote; five other adapters have no approved site price. Production paid-model switch/allowlist remain off/empty. | Owner confirmation of proposed 8/10 credits and a total US$2 fal+SeeAPI live acceptance budget, then acceptance and enablement. 5.5 remains unchanged. |
| SeeAPI references/results, storage, credit reversal | Production key enabled; mocks and safety/ledger regressions passed.                                                                   | Bounded real generation, moderation and persisted-output verification still needed; no paid call made without confirmed budget.                        |
| Pro/Flash layerize                                  | Two official endpoints recorded; no operation or tariff integrated.                                                                   | Separate operation/output/price acceptance; not represented as ordinary editing.                                                                       |
| Stripe                                              | Live account, real Checkout-session creation and lifecycle webhook configuration passed.                                              | Real user-paid order, verified webhook entitlement, renewal/cancellation/refund reconciliation not performed; do not auto-charge a card.               |
| Google login                                        | Production SSO/admin access verified.                                                                                                 | Preserve.                                                                                                                                              |
| Email recovery/OTP/verification                     | Live public flags all false; no working mail-service acceptance recorded.                                                             | Configure/verify the owner's mail service and sender before enabling those flows. Do not silently enable.                                              |
| GSC                                                 | Sitemap Success, 120 discovered URLs, homepage indexed.                                                                               | Site-wide report processing; optional home recrawl failed due reCAPTCHA connectivity. Indexing is Google's decision.                                   |
| GA4                                                 | G-JPNV5JYJD7, correct stream, network 200/204 and real-time pricing page view confirmed.                                              | Complete; no duplicate tag installation.                                                                                                               |
| Dropdown theme                                      | Shared selector file still hard-coded old yellow colors.                                                                              | Replace selector surface/text/border/hover/selected/focus variables with Seedream theme tokens; verify dark/light/mobile.                              |
| Keyboard model selection                            | Hidden legacy models were still in keyboard navigation's option list.                                                                 | Navigate only the rendered filtered choices.                                                                                                           |
| Seedream 3.0 edit mode                              | Selection/restored drafts could retain edit despite no edit endpoint.                                                                 | Normalize to generation, disable edit tab for generation-only models; preserve 5.5 draft behavior.                                                     |
| Public recipe ratio handoff                         | Seedream migration retained ratio strings that provider presets did not recognize.                                                    | Translate five supported ratio aliases to model-supported presets; preserve explicit native ratios and billing.                                        |
| Performance                                         | No Lighthouse score previously claimed.                                                                                               | Run one bounded production mobile performance audit after this release and record actual results.                                                      |

Changes in this sweep preserve page composition, 15 scenes, canonical/hreflang and all current price/credit rules. No endpoint, quote or access gate is enabled merely by these UI and draft repairs. Only the reviewed generator component hash is refreshed in the owner-approved baseline. The existing generator-entry regression also had stale assertions expecting the old default; update only the public recipe assertions to the current Seedream provider settings, retaining all historical-model tests.

### Completion release and measured performance

- UI/draft repairs deployed as source `1200f71bd7e1`, Worker `e41f3667-05bf-4f55-8960-fd5ef61b09e0`. Production en/dark/1440 and zh/light/390 verified: semantic selector colors, keyboard exclusion of hidden legacy models, disabled edit for 3.0, correct portrait_4_3 recipe handoff; no JS errors or paid requests. All four desktop/mobile/theme combinations passed locally.
- Build, 170-page prerender, TypeScript, 14 existing business/safety regressions plus generator-entry regression passed. Brand audit preserves all 170 canonical/hreflang/indexability records; no pricing or model-access gate changed.
- First real production Lighthouse 13.5 mobile performance audit: **58**, FCP/LCP **4.2s**, TBT **724ms**, CLS **0**; no runtime warnings. Evidence: `.artifacts/seedream-completion-release/lighthouse-mobile.json`. This is a single throttled lab measurement, not field Core Web Vitals.
- Main-thread report attributes ~314ms script evaluation to Clarity session recording, ~179ms to GA4 and ~52ms to Google Identity. Keep GA4/login unchanged. Apply one bounded optimization: initialize Clarity's existing queue immediately but load its existing project only after window load and an idle slot (2s timeout, setTimeout fallback), with a once-only guard. Do not remove the integration or change its project.
- A focused no-network VM regression covers loading/already-complete documents, idle/no-idle fallback, queue availability, duplicate scheduling and invalid project IDs. Re-measure after deployment; do not claim a higher score before observing it.

### Deferred-recording experiment rejected

- The deferred integration loaded successfully (Clarity tag HTTP 200), and GA4 still delivered root/pricing page_view and pricing_view with HTTP 204. Functional telemetry was preserved.
- However, the first post-change mobile audit scored 49 (LCP 12.1s, TBT 505.5ms, CLS 0). Because it overlapped the analytics browser test, a single isolated confirmation was run: 48, LCP 12.1s, TBT ~510ms, CLS 0. The repeated LCP regression is unacceptable despite lower TBT.
- Revert only the experimental Clarity component to the proven 1200f71 version, and remove its now-obsolete test. Preserve all dropdown/keyboard/ratio/generation-only repairs. Runtime source under src/ must be byte-identical to 1200f71 after the revert; reuse that already verified production build rather than publish the regressed experiment.
- Performance optimization is **not complete**. Retain the actual 58-point pre-experiment lab baseline; do not claim a new 58 score or a performance improvement without a new observation. Further work needs to address first-render/hydration costs with its own controlled comparison, not hide scripts to chase a score.
- GSC home recrawl was retried once after reloading Google. It again returned an indexing-request error and unavailable reCAPTCHA service. Evidence: .artifacts/seedream-performance-release/gsc-recrawl-retry-error.png. No challenge was bypassed or solved; sitemap Success/120 discovered and homepage already indexed remain valid.

### Final completion-sweep receipt

- Final active source: `a63a649b7c68`; Worker version: `2f793bb5-6e89-424f-8872-5d2396745774`. Production `/api/studio/models` confirms this version and all Seedream paid gates remain unchanged/disabled.
- Runtime source `src/` is byte-identical to the tested `1200f71bd7e1` completion release after rejecting the performance experiment. The guarded deployment reused that exact verified/minified build; no stale experimental artifact was published as the rollback. Initial build, prerender, typecheck and business/draft regressions remain valid for these unchanged bytes.
- Final production desktop-dark English / mobile-light Chinese UI regressions pass with no JS errors or paid requests. The four retained repairs are shared selector theme tokens, filtered keyboard model choices, Seedream 3.0 generation-only mode and native provider ratio handoff. Evidence: `.artifacts/seedream-performance-release/revert-review/report.json`.
- Source commits: `1200f71` (retained fixes), `b241f9f` (performance experiment), `a63a649` (measured regression reverted). Evidence preserves both mobile lab reports and the isolated confirmation; no score improvement is claimed.
- Owner confirmation for new-model tariffs and the proposed US$2 fal+SeeAPI acceptance budget is still unanswered. No provider generation/moderation charge or real Stripe payment was performed. The site cannot yet be declared fully generation-ready.
- Remaining non-completed areas: real model/moderation/persisted output/credit reversal acceptance and model enablement; Stripe real paid entitlement lifecycle (owner-operated payment); mail sender/provider acceptance for recovery/OTP; optional layerize product integration/tariff; substantive performance work; Google's site-wide indexing processing and blocked optional home recrawl.
- Safety check: all owned previews stopped, production secrets/DB schema/DNS and financial catalog not changed. No scheduling/monitoring automation was created.
