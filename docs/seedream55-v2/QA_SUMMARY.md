> 当前首页设计：按用户确认的简化方案替代下方历史记录中的六入口设计。只保留两个模式、一个面板和原案例区的四张案例；独立工作台不再嵌入首页。当前验收见 [简化版报告](../homepage-workflows.md)，证据目录 `.artifacts/home-simplified/`。本轮无部署、无付费生图。

> 2026-11-18 首页玩法整合追加验收：完整本地构建、三语桌面/手机实页验收通过。详见 [首页玩法验收](../homepage-workflows.md)。本轮未部署、未执行付费生图；下述主规格 PARTIAL 状态不变。

> Earlier verified local snapshot: 2026-11-18T12:40:11.869395+00:00; build/typecheck/14 regressions/14 built-page checks PASS. Master acceptance remains PARTIAL.

> UTC: 2026-11-18T10:51:25.441116+00:00
> HEAD: `81f3316f1fade2a52989432d259f8d1b9230b3d0` **plus dirty working tree; not a production source SHA**
> Environment: Windows local source, in-memory SQLite/D1 adapter, fixture browser; production public reads only.
> Scope: seedream55ai.com only. Evidence: code + local tests; no paid inference, live payment, migration or deployment.

# QA_SUMMARY — CURRENT STATE RELEASED; MASTER ACCEPTANCE PARTIAL

## Reference upload release — 2026-11-19

Owner requested removing private reference uploads following the failed safety preflight investigation. Released `78029072-4c9b-4ee9-945f-59eb84e9b292`, 100% traffic. Homepage/dedicated-tool/character-kit references now use ordinary random media URLs; historical private references receive owner-checked temporary detector access. Existing private output/project permissions remain. Four production files changed from the navigation release; unreleased Layerize work remains excluded. Cloudflare build, protected baseline, upload/media/moderation and actual D1 service regressions passed. Published desktop/mobile upload payload checks passed using fixture auth and intercepted uploads, with no paid API calls. See [reference-upload record](../reference-upload-removal.md) and `.artifacts/reference-upload-removal/`. Master acceptance remains PARTIAL.

## Navigation-only release — 2026-11-19

Following explicit automatic-deploy authorization, published version `af8fea08-5131-4104-bdf8-3b8125a1f520` with 100% traffic. This release uses the prior production source snapshot plus three navigation files, not the current dirty worktree. Pending Layerize implementation below remains local and was not published. Cloudflare build, 307-page prerender, baseline, metadata/sitemap/robots comparison and live en/zh/ja desktop/mobile navigation checks passed. No migrations or paid inference. See [navigation release record](../header-refinement.md) and `.artifacts/nav-release/` for exact source and verification evidence. All unresolved master-spec acceptance conditions remain unresolved.

## Layerize local implementation — 2026-11-19 (not deployed)

The paid submission implementation is now present locally: owner-private upload, bounded signed quote, D1 atomic reservation, provider queue integration, actual-output settlement, unused-reservation refunds, task recovery and existing layer/OCR review. Details and supplier pricing are recorded in [13_layerize_implementation.md](13_layerize_implementation.md). This supersedes the older P1-L01 matrix's missing queue/reservation implementation, not its remaining real-provider acceptance requirement.

`pnpm build` passed with both workflow and Layerize flags enabled locally. Actual-component browser tests passed in English, Chinese and Japanese at desktop/mobile widths (seven combinations), including lost-response recovery with the same intent. D1 ledger, ownership, quote-tampering, atomic rollback, concurrency and existing project/storage/edit regressions passed. These tests use mocked provider responses and do not demonstrate real image quality.

Evidence: `.artifacts/layerize/build.log`, `browser-results.json`, `ledger.log`, `intent-regression.log`, screenshots, and the implementation document. The first concurrent typecheck ran out of memory; the serial `pnpm exec tsc --noEmit` rerun with a 4096 MB heap passed (exit 0, `types.log`). Final deterministic security scan passed across 709 changed files (`security.log`). No findings were reported by that scanner; it does not replace real-provider acceptance.

Production remains version `127757da-c4d6-4e48-8554-a9a252dc0d4d`; the new Layerize switch defaults off and production configuration has not changed. No paid inference, migration or deployment occurred in this implementation round. Two genuine samples, OCR/reconstruction quality and real provider-to-private-R2 acceptance remain pending the owner's previously withheld paid-call authorization. Master acceptance remains PARTIAL.

## Production release — 2026-11-18

Owner explicitly authorized publishing the current verified state and enabling implemented features. Published Worker version `127757da-c4d6-4e48-8554-a9a252dc0d4d` at 15:51:49 UTC with 100% traffic. `VITE_SEEDREAM55_WORKFLOWS_V2_ENABLED=true`; unfinished paid Layerize submission remains disabled. No paid inference, payment/refund, or migration was executed.

Release evidence: `.artifacts/current-state-release/`: immutable 1203-file `source-snapshot.zip` and SHA256 manifest, passing security scan, production build (307 prerendered pages), homepage baseline and deployment logs. Public checks passed on 12 endpoints; sitemap contains 279 URLs with all three homepages dated 2026-11-18. Both lower official video galleries passed desktop/mobile playback and pause/resume checks. Four-card autoplay first run timed out during desktop wraparound at 16x test playback. Recheck at 4x test playback passed all six en/zh/ja desktop/mobile combinations, including full clockwise wraparound, single active video, hover switching on desktop, pause/resume and hidden pause, with no page errors or paid requests. Evidence: live-playback-results.json and live-browser-recheck.log. Production source/playback speed was not changed for this recheck.

The older local-only statements and matrix below record the original full-spec acceptance boundary. Deployment does not convert fixture tests into real-provider evidence or complete the remaining reconciliation/retention/Layerize work.

This is the implementation record, not an assertion that all P0/P1/P2 are finished. The current-state release above supersedes the earlier no-deployment status. No paid operation was executed. Real model and Sandbox evidence is absent. Remaining code work is explicitly distinguished from authorization blockers.

| ID           | Scope                 | Current status         | Code changed                                                                                                     | Tests executed                                         | Evidence       | Blocker                                                                                  | Release ready |
| ------------ | --------------------- | ---------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ | -------------- | ---------------------------------------------------------------------------------------- | ------------- |
| P0-00        | Production identity   | BLOCKED                | Read-only snapshots                                                                                              | Deployment list, 33 URLs, public config/products       | 01 + artifacts | Exact immutable release source snapshot missing                                          | No            |
| P0-01        | fal contracts         | IMPLEMENTED_UNVERIFIED | Contract + adapter + structured layers                                                                           | Runtime schema/OCR fixtures                            | 03,11          | Genuine provider requests deferred                                                       | No            |
| P0-E01       | Editing               | PARTIAL                | Existing homepage branch metadata; parent-first; signed intent; V1 history helpers                               | Five+two fixture lineage, actual SQLite concurrency    | 02,06          | Production-authenticated end-to-end acceptance and real five-round fidelity              | No            |
| P0-T01       | Transparent PNG       | IMPLEMENTED_UNVERIFIED | Server bounded decode/CRC; owned download validation; preview backgrounds                                        | Synthetic alpha/opaque/corrupt PNG                     | 04,05          | Five real provider samples; supported encoder limits                                     | No            |
| P0-P01       | First image/credits   | PARTIAL                | Existing ledger reused, unknown-state handling                                                                   | Credits and actual task/ledger fixtures                | 06,11          | Real registration/default generation and reconciliation UX                               | No            |
| P0-P02       | Payment compatibility | PARTIAL                | No tariff/payment change                                                                                         | Existing purchase mocks, public price snapshot         | 08             | Isolated Stripe invoices/refunds/renewals                                                | No            |
| P1-L01       | Layerize              | PARTIAL                | Structured normalization, coordinate tools, bounded ZIP, owned review                                            | Fixtures + browser archive                             | 07             | Paid queue/reservation, real R2 lifecycle, approved cost cap, real samples               | No            |
| P1-O01       | OCR                   | PARTIAL                | Owner project persistence, two-line editor, size/color/alignment/wrap, JSON/composite export                     | Five viewport browser fixture                          | 04,07          | Real R2 acceptance, original text-pixel removal fidelity and genuine OCR samples         | No            |
| P1-R01       | Reference sets        | PARTIAL                | Active StudioDesk editor, ordered roles, owner-verified save, prompt mapping                                     | Five viewport fixtures; SQLite owner/URL rejection     | 02,04          | Real private-storage integration and reference-aware retention lifecycle                 | No            |
| P1-R02       | Product set           | PARTIAL                | Existing T17: bounded four-child jobs, confirmed quotes, durable intents/project restore, preserve success/retry | Orchestration/service fixtures                         | 02,04,06       | Real storage and genuine fidelity; local lost-response browser recovery now passes       | No            |
| P1-R03       | Character set         | PARTIAL                | Existing sticker URL: quoted four-pose kit, persisted intents, resume, PNG ZIP                                   | Five widths: four mock tasks, reload no duplicate, ZIP | 04,05,11       | Real storage and genuine character/alpha acceptance                                      | No            |
| P2 SEO       | Existing URL upgrades | PARTIAL                | No fake evidence or new indexed shells                                                                           | 33 production URLs/locale checks                       | CSV,05         | Real cases/comparisons await authorized samples                                          | No            |
| P2 analytics | Funnel                | PARTIAL                | Strict new workflow allowlist plus existing exclusions                                                           | Analytics and workflow guard tests                     | 09,11          | Configured GA4 exclusions and real cohorts; local edit/reference/product lifecycle added | No            |

## Master scenario matrix

BLOCKED below means the **full scenario acceptance** is not met; the evidence column distinguishes executed passing subtests. PASS entries explicitly state their tested scope, not real paid-model or payment acceptance.

| ID       | Scenario                        | Full-scenario result | Executed evidence / reason                                                                                                                                                       |
| -------- | ------------------------------- | -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ID-01    | 找到当前生产源 SHA 与宿主       | BLOCKED              | Worker/domain/D1/R2 and 100% deployed version identified; exact clean production source SHA absent.                                                                              |
| ID-02    | 旧 GitHub 与生产 diff           | BLOCKED              | Old origin/main and current dirty branch identified; immutable release source snapshot missing, so no exact reproducible production diff.                                        |
| REG-01   | 原首页文生图/图生图             | BLOCKED              | Registry, safety, client quote and actual service tests PASS; no paid generation.                                                                                                |
| REG-02   | 常规积分包与订阅                | BLOCKED              | Public product snapshot and purchase regression PASS; real Sandbox invoices absent.                                                                                              |
| REG-03   | 站内翻译、搜索引擎入口          | PASS                 | i18n:validate and public-pages checks; 33 production URLs across en/zh/ja returned 200. No new indexing request.                                                                 |
| REG-04   | Stripe 无参数 Checkout          | BLOCKED              | Existing no-SKU guard preserved; no isolated browser Stripe session created.                                                                                                     |
| REG-05   | 内部测试订单统计                | BLOCKED              | Internal traffic classifier regression passed; authenticated order-statistics cohort not exported.                                                                               |
| GEN-01   | 新注册用户12积分                | BLOCKED              | Not fully exercised in isolated end-to-end environment. Existing regression coverage is supporting evidence only.                                                                |
| GEN-02   | 欢迎额度 12 完成默认单张        | BLOCKED              | Not fully exercised in isolated end-to-end environment. Existing regression coverage is supporting evidence only.                                                                |
| GEN-03   | 首图失败退款                    | PASS                 | Actual in-memory SQLite task/credit service: repeated confirmed failure refunds once, late success cannot change terminal state. No provider billing claim.                      |
| GEN-04   | 被安全审核拒绝                  | BLOCKED              | Not fully exercised in isolated end-to-end environment. Existing regression coverage is supporting evidence only.                                                                |
| GEN-05   | 模型暂不可用                    | BLOCKED              | Not fully exercised in isolated end-to-end environment. Existing regression coverage is supporting evidence only.                                                                |
| EDIT-01  | 正常5轮                         | BLOCKED              | Not fully exercised in isolated end-to-end environment. Existing regression coverage is supporting evidence only.                                                                |
| EDIT-02  | Round 2 另起分支                | BLOCKED              | Not fully exercised in isolated end-to-end environment. Existing regression coverage is supporting evidence only.                                                                |
| EDIT-03  | 编辑结果刷新后恢复              | PASS                 | Actual project service save/read retains branch/parent assets; saved project fixture, not real five-round visual fidelity.                                                       |
| EDIT-04  | 多标签/连点同一 Intent          | PASS                 | Eight concurrent actual runCreativeImage requests submit once to mocked fal; one debit; same intent replay returns task. Cross-tab browser acceptance remains outside this test. |
| EDIT-05  | 超过10张参考图                  | PASS                 | Runtime 11-reference rejection, 10 accepted; parent-inclusive saved-set bound tested.                                                                                            |
| EDIT-06  | 原图/历史回退                   | PASS                 | Pure asset selection/branch tests; no provider call or credit mutation.                                                                                                          |
| EDIT-07  | 未授权访问他人项目              | PASS                 | Actual SQLite project read/update filters reject another user; foreign reference-task URL also rejected.                                                                         |
| RGBA-01  | 透明生成合法组合                | BLOCKED              | Not fully exercised in isolated end-to-end environment. Existing regression coverage is supporting evidence only.                                                                |
| RGBA-02  | JPEG + transparent              | PASS                 | Transparent plus JPEG rejected by runtime schema; no paid request.                                                                                                               |
| RGBA-03  | 图片 Alpha 验证                 | PASS                 | Decoded synthetic RGBA/opaque/corrupt controls; actual completion path validates before success and refunds invalid output. Real model alpha still unverified.                   |
| RGBA-04  | 白/黑/棋盘预览                  | BLOCKED              | Not fully exercised in isolated end-to-end environment. Existing regression coverage is supporting evidence only.                                                                |
| RGBA-05  | 5类透明素材真实样本             | BLOCKED              | Not fully exercised in isolated end-to-end environment. Existing regression coverage is supporting evidence only.                                                                |
| LAYER-01 | fal 层结构解析                  | PASS                 | Schema/normalization fixture preserves layer order, bounding boxes, rich OCR runs and stored URL mapping; genuine response absent.                                               |
| LAYER-02 | 6图上限含底图                   | BLOCKED              | Not fully exercised in isolated end-to-end environment. Existing regression coverage is supporting evidence only.                                                                |
| LAYER-03 | OCR 中英文海报                  | BLOCKED              | Two fixture OCR lines editable; genuine bilingual model OCR absent.                                                                                                              |
| LAYER-04 | 错位/裁切/坐标映射              | PASS                 | Output-base coordinate and bounds unit fixtures; genuine composite pixel error not measured.                                                                                     |
| LAYER-05 | 无 OCR 返回                     | PASS                 | Real layer-review component with a no-OCR fixture: image remains visible/transformable, no fabricated text editor, no 390 px overflow. Genuine provider response not claimed.    |
| LAYER-06 | 30/100层权限限制                | PASS                 | Public contract rejects max_images=30/100; all paid Layerize submission remains disabled.                                                                                        |
| LAYER-07 | 真实 ZIP 导出                   | PASS                 | Browser-generated synthetic layer ZIP unpack, CRC, native/composite PNG decode and three SHA-256 checks passed. Not a genuine provider ZIP.                                      |
| LAYER-08 | 假/损坏 PNG 响应                | PASS                 | Corrupt PNG/CRC/length and opaque-output tests fail closed; no actual malformed provider request.                                                                                |
| LAYER-09 | 断网/文件上传部分失败           | BLOCKED              | Actual webhook + memory bucket PUT failure/retry passed without new inference/debit; real R2 interruption and full browser recovery remain unverified.                           |
| LAYER-10 | 用户跨账号读取                  | PASS                 | Owner-filtered task/project paths retained; actual SQLite foreign layer task save rejected.                                                                                      |
| BILL-01  | 服务端真实报价                  | PASS                 | Actual server pricing/run path tested with SQLite and mocked provider; changed client-confirmed quote blocks submission. Supplier settlement cost not verified.                  |
| BILL-02  | 双重请求与乱序 Webhook          | BLOCKED              | AI duplicate/refund/late-terminal tests passed; Stripe webhook replay/invoice suite not executed.                                                                                |
| BILL-03  | $0.99 促销资格与兑现            | BLOCKED              | Not fully exercised in isolated end-to-end environment. Existing regression coverage is supporting evidence only.                                                                |
| BILL-04  | 会员首付半价与后续原价          | BLOCKED              | Not fully exercised in isolated end-to-end environment. Existing regression coverage is supporting evidence only.                                                                |
| BILL-05  | 退款/支付失败/争议              | BLOCKED              | Not fully exercised in isolated end-to-end environment. Existing regression coverage is supporting evidence only.                                                                |
| ANL-01   | 首页价卡曝光与购买点击          | BLOCKED              | Not fully exercised in isolated end-to-end environment. Existing regression coverage is supporting evidence only.                                                                |
| ANL-02   | 进入/退出编辑、下载、生成       | BLOCKED              | New open/branch/save/export events wired and allowlist tested; complete exit/error/funnel acceptance pending.                                                                    |
| ANL-03   | 排除 QA、站主和 Demo            | PASS                 | Existing analytics/internal traffic regression and new allowlist test PASS; GA4 property-side filter configuration not asserted.                                                 |
| QA-01    | 手机360/390/430、桌面1280/1440  | PASS                 | 15 component viewport fixtures + 10 read-only public home/pricing checks at requested five widths; not full authenticated provider E2E.                                          |
| QA-02    | React hydration、任务加载、超时 | BLOCKED              | Not fully exercised in isolated end-to-end environment. Existing regression coverage is supporting evidence only.                                                                |
| SEO-01   | 现有高价值 URL 返回正常         | PASS                 | 33 specified priority URLs returned HTTP 200; canonical values captured in CSV. No ranking/indexing guarantee.                                                                   |
| SEO-02   | 新页面发布条件                  | PASS                 | No new indexed Layerize shell or sitemap entry; new workflow flag defaults off.                                                                                                  |
| SEO-03   | 案例归因                        | BLOCKED              | Not fully exercised in isolated end-to-end environment. Existing regression coverage is supporting evidence only.                                                                |
| SEO-04   | 同 Prompt 对比文章              | BLOCKED              | Not fully exercised in isolated end-to-end environment. Existing regression coverage is supporting evidence only.                                                                |

## Unauthorised operations intentionally not executed

Production deployment/migration, real charges/refunds, paid provider tests. No secrets or customer images are included in this report. Credentials remain in existing secret/config stores.

## Evidence limitations

Final `pnpm build` (including prebuild, v2 flag enabled), TypeScript and 14 local test scripts all passed, exit 0. Fixture evidence cannot prove Seedream visual quality, real billing, real private R2 lifecycle or production browser behavior. Do not enable the v2 flag or publish Layerize claims based on this report.

## Executed patch evidence

- Source snapshot hashes: `.artifacts/seedream55-v2/source-evidence-manifest.json` (whole current files, including pre-existing work; not production SHA).
- Unit/service commands: `pnpm exec tsx scripts/tests/seedream55-{v2,client-intent,workflow-guards,image-kit,intent-ledger}.test.ts`, all exit 0.
- Original regressions: creative-studio, credits, fal-webhook, analytics, downloads, content-safety, public-pages, generation-purchase, i18n:validate, all exit 0.
- Browser: `browser-check.py`, `reference-browser-check.py`, `character-browser-check.py`, all five widths PASS. Real paid calls: zero.
- ZIP: `archive-verification.json`, SHA-256 of three native/composite entries matches manifest; character ZIP contains four valid entries.
- TypeScript: `typecheck-final.log`, exit 0. Security scan: `security-scan-final.log`, 681 changed files, no deterministic findings.
- Build: see `build-final.log` and `build-final-exit.txt`; no production deploy command was run.

## Remaining gaps and boundaries

1. Real isolated R2 lifecycle and large/unsupported PNG encoder acceptance remain unverified. Immutable-attempt lease fencing, active-project deletion protection, share revocation and explicit deletion retry are locally tested. Full crash-orphan sweeping and automatic retention still need implementation plus an approved retention policy; no broad deletion was enabled.
2. Layer transforms, opacity, lock/group/order and persistence are now implemented in the existing owner-authenticated review/project/export flow. Real layered outputs and OCR background-pixel repair are not proven by fixtures.
3. Paid Layerize reservation/settlement still requires an approved cost cap. It remains hard-disabled. Provider-side accepted-but-lost-request-ID reconciliation is not solved by client intent replay; no paid retries were attempted.
4. Local five-round draft persistence, branch recovery and stale-tab rejection pass. Full production-authenticated generator end-to-end acceptance remains unexecuted. Product/character lost-response recovery now passes locally; the Product Kit now records private parent-asset/Reference Set metadata and passes scene-removal/no-repurchase and ZIP tests. Legacy public-source ownership migration is not included.
5. Real model visual acceptance, real comparison/SEO evidence and isolated payment lifecycle tests remain outside executed evidence. No synthetic results have been published as real cases.

Production release ready: **NO**. This report is a candid implementation/verification snapshot, not a claim that the entire master spec is complete.

## Prior verification snapshot (before continuation)

- `pnpm build`: **PASS, exit 0**, v2 flag enabled; includes schema-copy/check prebuild, client, SSR and Nitro. Existing schema and SQLite template hashes remain identical. No DB migration runs in this build.
- `pnpm typecheck`: **PASS, exit 0**.
- Timed final scripts: **14/14 PASS**, 35.544 seconds summed wall duration (not a performance benchmark).
- Component browser checks: **15/15 PASS**, with mocked owned APIs; public production home/pricing: **10/10 PASS** read-only.
- Archive verification: CRC/decode and three SHA-256 manifest entries PASS.
- Deterministic security scanner: PASS. Manual scoped review checked quote/user binding, project ownership, plain-text OCR rendering, hexadecimal styles, bounded decoding/ZIP paths, and telemetry allowlists. The incomplete private asset lifecycle remains a release blocker, not a passed security claim.
- Production version rechecked read-only and unchanged at `dc34e343-44ad-4d72-b67d-f8023d42b81c`. No deploy, migration, real charge/refund or paid model call executed.
- Source hashes: `.artifacts/seedream55-v2/source-evidence-manifest.json`; test artifact hashes: `test-evidence-manifest.json`.

All 13 requested documents exist. This does **not** mean all requested implementation is complete; remaining code work and unavailable real acceptance evidence are listed above.

## Continuation progress — 2026-11-18T10:24:09.932114+00:00

- Implemented private asset registry, fail-closed owner/capability access, private upload route, per-file retry journal, deletion tombstones, and completion-before-success storage integration.
- Implemented product set durable child intents and URL-based project restoration; save failures prevent model submission.
- Added layer/character exit and error analytics without private input data.
- Current regression scripts: **14/14 PASS** (`current-tests.json`). Expanded SQLite and memory-bucket tests pass.
- Current component browser checks: five layer + five reference + five character widths pass. Character first attempt timed out; retained failed log and fresh passing re-run. Product UI adds five passing widths: four mocked tasks, durable intent before submit, restored upload preview, and no duplicate submissions after reload. This fixture uses English JSON messages instead of the compiled Paraglide runtime.
- Final TypeScript and deterministic scanner PASS after the thumbnail fix. Full production build retry PASS, exit 0. A prior attempt was cancelled to include the fix, and another attempt exited abnormally; neither is counted as a pass.
- No production deployment/migration, real charge/refund, paid model call or production storage write performed.
- **Overall PARTIAL; production release ready NO.** Remaining feasible code work is explicitly retained above.

### Product UI acceptance addition

`product-browser-results.json` / `product-browser.log`: five widths PASS, four distinct mocked intents, project persistence before each submit, reload restores Seedream model and upload thumbnail, successful jobs are not resubmitted. Screenshots `product-kit-{360,390,430,1280,1440}.png`. Source component is real; network and message runtime are fixture-controlled. No real fee or model call.

### Full-build failure retained

The first completed continuation build attempt failed after 7,411 client modules transformed: pnpm reported 3221226505, shell exit marker -1073740791 (0xC0000409). No application/TypeScript diagnostic accompanied this abnormal process exit. This is **not PASS** and its precise cause is unconfirmed. Evidence: `build-current.log`, `build-current-exit.txt`. The retry with RAYON_NUM_THREADS=1, UV_THREADPOOL_SIZE=2 and a 6144 MB JS heap passed, exit 0. `build-current-retry.log` is the separate retry evidence. Source files were unchanged during the retry; the failure cause is not asserted as diagnosed.

## Current verified snapshot — 2026-11-18T10:51:25.441116+00:00

- `pnpm build`: **PASS on retry, exit 0** with v2 enabled locally. Client 4m46s, SSR 4m05s, Nitro 16.94s. Evidence: `build-current-retry.log`, `build-current-retry-exit.txt`. The prior abnormal exit remains recorded above.
- `pnpm typecheck`: **PASS**, `typecheck-product-final.log`, exit 0.
- Regression scripts: **14/14 PASS**, `current-tests.json`, summed wall time 60.345 s (not a performance benchmark).
- Component browser fixtures: **20/20 PASS** across layer, references, character and product at five widths. Mocked APIs; product uses an English JSON message proxy. The earlier character timeout is retained.
- Actual SQLite project/ledger + memory R2 tests: ownership/capability denial, concurrent one-object write, persistence retry, no duplicate debit/inference, deletion tombstone and durable product children PASS. Real cloud integration remains unverified.
- Archives: layer ZIP five entries, three SHA-256 checks; character ZIP four PNGs; CRC/decode PASS (`archive-current-verification.json`).
- Security scanner: **PASS**, 687 changed files, no deterministic findings (`security-scan-product-final.log`). This is not a complete security certification.
- Deliverable structure: 13 files, all 48 unique scenario IDs, required QA columns PASS (`check-doc-contract.py`).
- No production deployment, migration, live purchase/refund, paid model generation or production storage write.
- **Master specification remains PARTIAL, release ready NO.** Remaining code and real-acceptance gaps are listed explicitly above; this is a progress checkpoint, not final all-task acceptance.

## Local completion pass — 2026-11-18T12:24:19.799514+00:00

Scope: local only. No production deployment/migration, live purchase/refund, paid inference, or production storage mutation.

- Edit workspace: authenticated GET/POST, server-verified parent output and derived round, per-account persistence, revision CAS, serialized/debounced writes, save-before-submit, account-close cancellation. Five SQLite rounds and a round-two branch restore passed; the real React hook restores draft input after refresh and rejects a stale second tab. This does not prove real model fidelity or the full production OAuth flow.
- Layer review: translation, rotation, scale, opacity, locks, named groups and z-order persist in the existing project service. Preview and PNG export use the same base-canvas transform/pivot. Locked members block grouped transformations; text controls honor locking. English/Chinese/Japanese labels added. Five viewport browser checks cover editing, lock, save/reload and ZIP; pure matrix/group/validation tests pass.
- Private storage: each persistence attempt gets an immutable object key. A stale lease cannot overwrite the winner or report success. Ready reads use the recorded key, retaining legacy-key compatibility. Active project references block explicit file deletion, project archive revokes shares, and a bounded owner-scoped retry helper handles deletion tombstones. No age-based purge was enabled and no production file was deleted.
- Product/character recovery: simulated accepted submission followed by a lost response; reload/resume uses the same intent. Two viewport tests for each workflow produce four unique mock tasks from five HTTP attempts, preserving successful children. This is not provider-side reconciliation when the provider itself loses its request ID.
- Added edit/reference/product workflow lifecycle events using the existing privacy allowlist. Duplicate character poses are rejected.

Evidence root: `.artifacts/seedream55-v2/`. `current-tests.json` (14 passing regressions), `continuation-layer-unit.log`, `edit-workspace-browser.json`, `browser-results.json`, `product-recovery-results.json`, `character-recovery-results.json`, `archive-current-verification.json`, `continuation-types-verified.log`, `continuation-security-retry.log`. Browser requests are mocked; the task/credit/project/storage service tests run actual services against in-memory SQLite and a memory bucket.

The first new build was interrupted without an exit marker and is NOT PASS (`build-continuation.log`). Full-build retry status is recorded separately below when completed. The first security-scan invocation failed on Windows GBK decoding; UTF-8 retry passed (692 changed files). No findings were suppressed.

### Product selection and export correction

Found and fixed a local purchase-risk bug: changing only scene selection must not generate new intents for completed remaining scenes. `reusableProductJobs` compares actual generation inputs, reuses matching child records, and only quotes missing scenes. Private Seedream sources now populate parent assets and one Product Reference Set; successful output assets preserve lineage. Product ZIP uses authenticated per-task downloads and the existing bounded archive utility. Five-width acceptance and explicit 4-to-3 scene/no-repurchase test PASS (`product-completion-results.json`).

Build chronology: the second attempt (`build-continuation-retry.log`, exit -1) was deliberately stopped to include this correction. Final-source build is `build-local-complete.log`; only its own successful exit marker can establish the current build result.

### Final static/local checks

- `pnpm typecheck`: PASS, exit 0 (`local-complete-types.log`). Earlier missing explicit callback type was fixed; failed run retained in `product-completion-types.log`.
- Regression commands: 14/14 exit 0 (`current-tests.json`, latest rerun after Product Kit correction).
- Security scan: PASS, 692 changed files (`local-complete-security.log`); this is a deterministic scan, not a security certification.
- Product archive: four PNG entries, CRC and image decoding PASS (`product-archive-verification.json`). Layer archive: five entries with three manifest SHA-256 checks PASS. Character archive: four PNG entries PASS.
- Report structure: 13 deliverables and all 48 unique scenario IDs retained.

These checks do not imply completion of automatic orphan sweeping, provider-request-ID reconciliation, approved paid Layerize settlement, real model visual acceptance or live payment acceptance. Overall remains PARTIAL / NOT RELEASE READY. No production operation was executed.

## Final verified local snapshot — 2026-11-18T12:40:11.869395+00:00

- Full `pnpm build`: PASS, exit 0 (`build-local-complete.log`, `build-local-complete-exit.txt`): client 4m48s, SSR 4m02s, Nitro 18.50s, node-server preset. V2 enabled only in this local build. Earlier interrupted attempts are not counted as passes.
- Final `pnpm typecheck`: PASS, exit 0 (`local-complete-types.log`). The last correction was an explicit TypeScript callback annotation; runtime behavior unchanged.
- Regression suite: 14/14 PASS; additional layer-matrix and product-reuse tests PASS.
- Built application smoke: 14/14 PASS at 390/1440 px across home, pricing, product kit, transparent stickers, layer editor, Chinese home and Japanese home. HTTP 200, no page errors or horizontal overflow. Anonymous edit-workspace API returns 401. Evidence: `local-preview/final-browser-results.json` and `final-*.png`.
- Preview: http://localhost:3000/?qa=1, isolated local SQLite, no production provider configuration. It previews UI, not a paid end-to-end account.
- No deployment, production SQL, production storage write, live payment/refund or paid generation.
- Overall master-spec acceptance remains PARTIAL / NOT RELEASE READY. The remaining gaps above were not hidden or promoted to PASS.

## 首页生成器玩法整合（2026-11-18 追加授权）

用户要求将已可实施玩法整合到首页，保留独立落地页，仅提供本地预览。

- 实现：自由创作、连续编辑、透明素材、多图参考、商品套图、角色贴纸；复用现有生成器/套图服务，未新增模型服务或调整价格。
- 代码与范围：[homepage-workflows.md](../homepage-workflows.md)。
- 回归：`.artifacts/home-workflows/regressions.json`，8 项通过。
- 交互：`.artifacts/home-workflows/browser-results.json`，游客/登录用户、五种宽度共 10 组隔离组件检查；`.artifacts/home-workflows/built-results.json`，三语/两种宽度共 6 组真实本地首页检查。
- 构建：`.artifacts/home-workflows/build.log`、`build-exit.txt = 0`，保留已有包体积和弃用提示。
- SEO：初始服务端 HTML 保留五个玩法链接；对应独立页面返回 HTTP 200，未新增索引页或改写收录策略。
- 边界：切换不触发生图。当前本地预览数据库无用户、无支付/模型配置。没有发布、迁移、真实收费或真实模型效果验收。
- 主规格中的生产身份、真实模型与 Sandbox 验收等未完成事项仍保留，不能由此推断整体 release ready。

## 首页简化版最终验收（替代六入口版）

- 最终代码与行为：[homepage-workflows.md](../homepage-workflows.md)。
- 类型检查与完整构建通过，证据 `.artifacts/home-simplified/typecheck-exit.txt`、`build-exit.txt` 均为 0。
- 五项回归、十组隔离组件浏览器检查、六组三语真实本地页面检查通过，见同目录 `tests.json`、`browser-results.json`、`built-results.json`。
- 确认首页只有两个模式和一个生成面板，原案例区四张卡片；无六入口工具条、无底部重复说明、无内嵌批量工作台。独立落地页保留。
- 本轮未部署、未进行真实收费或模型效果测试，主规格原有 PARTIAL 状态不变。

## 官方四格顺时针播放验收

- 依据用户最新要求，将首页生成器四格替换为已有官方 editing/5、editing/7、transparency/5、transparency/6，避开下方两组前三项。详见 [homepage-workflows.md](../homepage-workflows.md)。
- 顺序左上 → 右上 → 右下 → 左下，一次一段、结束后推进；保留手机折叠、提示词选择、落地页、来源说明及暂停控制。
- 完整 pnpm build、入口单测、三语完整性、10 组组件回归、6 组真实页面交互、6 组真实视频播放检查通过。证据 `.artifacts/home-official-clockwise/`，含 build-exit.txt=0、browser-results.json、built-results.json、built-playback-results.json 和截图。
- 未部署、未付费生图。本轮未重复完整 TypeScript 检查。主规格原有 PARTIAL 状态与外部验收限制不变。

## 四格悬停播放与说明精简

按用户要求删除底部长说明，官方来源后增加参考提示词短提示，三语同步。鼠标悬停优先播放该片，停留循环，移开恢复当前片结束后顺时针推进；手机保持自动序列。
证据 `.artifacts/home-hover/`：build-exit.txt=0，三语校验通过，组件 390/1440 检查通过，built-playback-results.json 六组真实页面检查全部通过，附截图。未部署、未真实收费、未重复全仓类型检查；主规格 PARTIAL 不变。

## 首页 sitemap 更新时间与视频性能（2026-11-18）

详见 [home-video-performance.md](../home-video-performance.md)。首页三语 lastmod 已补为 2026-11-18，279 个 URL 不变，其他日期不变。视频封面改为视口附近加载，四格自动播放要求当前视频至少 50% 可见，保留悬停和顺时针。

完整 pnpm build、sitemap XML 对比、组件播放回归、六组三语真实构建播放、电脑/手机下方两组展示检查通过，证据 `.artifacts/home-video-performance/`。手机首屏官方媒体传输 230,626B → 0，电脑 1,143,964B → 993,942B。CLS 无增加。限速模拟各两次：手机 LCP 约 4.3s 未明显改善，电脑 LCP 样本波动大；不宣称全站性能达标或线上 CWV 改善。本轮未重复全仓类型检查。

未部署、未进行付费生图。完整主规格仍为 PARTIAL，原有外部验收限制及整站性能后续工作保留。
