> UTC: 2026-11-18T01:30:35.307818+00:00
> HEAD: `81f3316f1fade2a52989432d259f8d1b9230b3d0` **plus dirty working tree; not a production source SHA**
> Environment: Windows local source, in-memory SQLite/D1 adapter, fixture browser; production public reads only.
> Scope: seedream55ai.com only. Evidence: code + local tests; no paid inference, live payment, migration or deployment.

# Automated tests

Evidence directory: `.artifacts/seedream55-v2/`.

| Command                                                      | Result                   | Evidence type                                           |
| ------------------------------------------------------------ | ------------------------ | ------------------------------------------------------- |
| pnpm test:creative-studio                                    | PASS                     | Registry/options/SVG mocks                              |
| pnpm test:credits                                            | PASS                     | Existing ledger fixtures                                |
| pnpm test:fal-webhook                                        | PASS                     | Callback authentication tests                           |
| pnpm test:analytics                                          | PASS                     | Privacy/event tests                                     |
| pnpm test:downloads                                          | PASS                     | Mock download / URL checks                              |
| pnpm test:content-safety                                     | PASS                     | Safety classifier tests                                 |
| pnpm test:public-pages                                       | PASS                     | Source registry checks                                  |
| pnpm test:generation-purchase                                | PASS                     | Existing purchase flow tests                            |
| pnpm i18n:validate                                           | PASS final keys          | en/zh/ja keys validated                                 |
| pnpm exec tsx scripts/tests/seedream55-v2.test.ts            | PASS                     | Contract, alpha, history, OCR, ZIP fixtures             |
| pnpm exec tsx scripts/tests/seedream55-intent-ledger.test.ts | PASS                     | Actual ledger/task service against isolated SQLite/D1   |
| python .artifacts/seedream55-v2/browser-check.py             | PASS                     | Five viewport component browser fixtures and ZIP unpack |
| pnpm typecheck                                               | PASS final snapshot      | Exit 0                                                  |
| pnpm build                                                   | PASS final build, exit 0 | Client 4m11s, SSR 3m51s, Nitro 13.90s; build-final.log  |

Full master scenario matrix is in QA_SUMMARY. Unit PASS never upgrades a real provider/payment acceptance scenario to VERIFIED. Test scripts contain no live model or Stripe calls. The SQLite harness creates only :memory: tables and imports current schema; it does not execute a production migration.

## Additional final tests

`seedream55-client-intent`, `seedream55-workflow-guards`, `seedream55-image-kit` all exit 0. Actual service integration now also covers pre-success alpha/refunds, owner OCR state and reference ownership. Character/ref collection browser suites passed all five widths. Initial fixture CSS discovery, restore timing and translation-name collision failures were fixed before rerunning; no real provider calls were made.

Wall durations for early runs were not instrumented and are not invented. Final timed run, if present, is `.artifacts/seedream55-v2/timed-tests.json`.

## Per-ID results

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
| LAYER-05 | 无 OCR 返回                     | BLOCKED              | Not fully exercised in isolated end-to-end environment. Existing regression coverage is supporting evidence only.                                                                |
| LAYER-06 | 30/100层权限限制                | PASS                 | Public contract rejects max_images=30/100; all paid Layerize submission remains disabled.                                                                                        |
| LAYER-07 | 真实 ZIP 导出                   | PASS                 | Browser-generated synthetic layer ZIP unpack, CRC, native/composite PNG decode and three SHA-256 checks passed. Not a genuine provider ZIP.                                      |
| LAYER-08 | 假/损坏 PNG 响应                | PASS                 | Corrupt PNG/CRC/length and opaque-output tests fail closed; no actual malformed provider request.                                                                                |
| LAYER-09 | 断网/文件上传部分失败           | BLOCKED              | Not fully exercised in isolated end-to-end environment. Existing regression coverage is supporting evidence only.                                                                |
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

## Timed final test run

Local Windows/Node, test-owned fixtures only; times include process startup and concurrent build load, not performance benchmarks.

| Command                                                          | Exit | Seconds | Log                                     |
| ---------------------------------------------------------------- | ---: | ------: | --------------------------------------- |
| `pnpm exec tsx scripts/tests/seedream55-v2.test.ts`              |    0 |   2.901 | `.artifacts/seedream55-v2/timed-1.log`  |
| `pnpm exec tsx scripts/tests/seedream55-client-intent.test.ts`   |    0 |   0.932 | `.artifacts/seedream55-v2/timed-2.log`  |
| `pnpm exec tsx scripts/tests/seedream55-workflow-guards.test.ts` |    0 |    1.73 | `.artifacts/seedream55-v2/timed-3.log`  |
| `pnpm exec tsx scripts/tests/seedream55-image-kit.test.ts`       |    0 |   1.686 | `.artifacts/seedream55-v2/timed-4.log`  |
| `pnpm exec tsx scripts/tests/seedream55-intent-ledger.test.ts`   |    0 |   8.712 | `.artifacts/seedream55-v2/timed-5.log`  |
| `pnpm test:creative-studio`                                      |    0 |   2.015 | `.artifacts/seedream55-v2/timed-6.log`  |
| `pnpm test:credits`                                              |    0 |   6.301 | `.artifacts/seedream55-v2/timed-7.log`  |
| `pnpm test:fal-webhook`                                          |    0 |   0.837 | `.artifacts/seedream55-v2/timed-8.log`  |
| `pnpm test:analytics`                                            |    0 |   0.848 | `.artifacts/seedream55-v2/timed-9.log`  |
| `pnpm test:downloads`                                            |    0 |   0.878 | `.artifacts/seedream55-v2/timed-10.log` |
| `pnpm test:content-safety`                                       |    0 |   6.233 | `.artifacts/seedream55-v2/timed-11.log` |
| `pnpm test:public-pages`                                         |    0 |    1.09 | `.artifacts/seedream55-v2/timed-12.log` |
| `pnpm test:generation-purchase`                                  |    0 |   0.863 | `.artifacts/seedream55-v2/timed-13.log` |
| `pnpm i18n:validate`                                             |    0 |   0.518 | `.artifacts/seedream55-v2/timed-14.log` |

## Current continuation test evidence

`current-tests.json`: 14/14 scripts exit 0, including the expanded actual SQLite intent/ledger/project suite. `private-storage-test.log`: private assets, capability expiry/tampering, owner denial, default-deny owner omission, eight concurrent writers, failed storage resume, tombstone deletion, actual webhook recovery, product child project persistence. `product-durable-test.log`: failed pre-submit project journal prevents all model calls and duplicate scenes are rejected.

Browser logs: `browser-storage.log` and `reference-storage.log` pass five widths each. `character-storage.log` contains the first timeout; `character-storage-retry.log` passes all five widths, four mocked jobs, reload with no additional submissions and native ZIP. Tests perform no real paid calls. Current build/typecheck/security results are finalized in QA_SUMMARY only after process completion; prior build logs describe the earlier snapshot.

Continuation recorded UTC: 2026-11-18T10:24:09.932114+00:00.

### Product browser follow-up

The dedicated T17 component now passes four mocked child jobs and successful refresh recovery at 360/390/430/1280/1440 pixels. Assertion checks durable intent before submit, restored upload thumbnail, model selection, no horizontal overflow, no browser errors and zero repeat submissions. Evidence: product-browser-results.json, product-browser.log and five product-kit screenshots. An English JSON message proxy avoids loading the complete generated translation barrel in this isolated fixture; this does not validate compiled locale rendering. Mid-flight interruption remains untested.

Final continuation validation: full build retry exit 0 (client 4m46s, SSR 4m05s, Nitro 16.94s), final typecheck exit 0, security scanner clean. Original abnormal build exit retained; 14 scripts pass and 20 component viewport fixtures pass. See QA_SUMMARY current verified snapshot for limitations.

## Local completion pass — 2026-11-18T12:24:19.799514+00:00

Scope: local only. No production deployment/migration, live purchase/refund, paid inference, or production storage mutation.

- Edit workspace: authenticated GET/POST, server-verified parent output and derived round, per-account persistence, revision CAS, serialized/debounced writes, save-before-submit, account-close cancellation. Five SQLite rounds and a round-two branch restore passed; the real React hook restores draft input after refresh and rejects a stale second tab. This does not prove real model fidelity or the full production OAuth flow.
- Layer review: translation, rotation, scale, opacity, locks, named groups and z-order persist in the existing project service. Preview and PNG export use the same base-canvas transform/pivot. Locked members block grouped transformations; text controls honor locking. English/Chinese/Japanese labels added. Five viewport browser checks cover editing, lock, save/reload and ZIP; pure matrix/group/validation tests pass.
- Private storage: each persistence attempt gets an immutable object key. A stale lease cannot overwrite the winner or report success. Ready reads use the recorded key, retaining legacy-key compatibility. Active project references block explicit file deletion, project archive revokes shares, and a bounded owner-scoped retry helper handles deletion tombstones. No age-based purge was enabled and no production file was deleted.
- Product/character recovery: simulated accepted submission followed by a lost response; reload/resume uses the same intent. Two viewport tests for each workflow produce four unique mock tasks from five HTTP attempts, preserving successful children. This is not provider-side reconciliation when the provider itself loses its request ID.
- Added edit/reference/product workflow lifecycle events using the existing privacy allowlist. Duplicate character poses are rejected.

Evidence root: `.artifacts/seedream55-v2/`. `current-tests.json` (14 passing regressions), `continuation-layer-unit.log`, `edit-workspace-browser.json`, `browser-results.json`, `product-recovery-results.json`, `character-recovery-results.json`, `archive-current-verification.json`, `continuation-types-verified.log`, `continuation-security-retry.log`. Browser requests are mocked; the task/credit/project/storage service tests run actual services against in-memory SQLite and a memory bucket.

The first new build was interrupted without an exit marker and is NOT PASS (`build-continuation.log`). Full-build retry status is recorded separately below when completed. The first security-scan invocation failed on Windows GBK decoding; UTF-8 retry passed (692 changed files). No findings were suppressed.

## Additional executable evidence

- `scripts/tests/seedream55-layer-transform.test.ts`: matrix/pivot, grouping, lock, order and state validation.
- Expanded `seedream55-intent-ledger.test.ts`: workspace CAS/ownership/five rounds, expired lease fencing, active-reference deletion rejection, share revocation.
- Expanded `seedream55-image-kit.test.ts`: successful child reuse after scene removal, changed-input invalidation, duplicate-pose rejection.
- Fixture browser scripts: `edit-workspace-browser.py`, `no-ocr-check.py`, `product-completion-check.py`, `product-recovery-check.py`, `character-recovery-check.py`. These are not live-model evidence.

## Final verified local snapshot — 2026-11-18T12:40:11.869395+00:00

- Full `pnpm build`: PASS, exit 0 (`build-local-complete.log`, `build-local-complete-exit.txt`): client 4m48s, SSR 4m02s, Nitro 18.50s, node-server preset. V2 enabled only in this local build. Earlier interrupted attempts are not counted as passes.
- Final `pnpm typecheck`: PASS, exit 0 (`local-complete-types.log`). The last correction was an explicit TypeScript callback annotation; runtime behavior unchanged.
- Regression suite: 14/14 PASS; additional layer-matrix and product-reuse tests PASS.
- Built application smoke: 14/14 PASS at 390/1440 px across home, pricing, product kit, transparent stickers, layer editor, Chinese home and Japanese home. HTTP 200, no page errors or horizontal overflow. Anonymous edit-workspace API returns 401. Evidence: `local-preview/final-browser-results.json` and `final-*.png`.
- Preview: http://localhost:3000/?qa=1, isolated local SQLite, no production provider configuration. It previews UI, not a paid end-to-end account.
- No deployment, production SQL, production storage write, live payment/refund or paid generation.
- Overall master-spec acceptance remains PARTIAL / NOT RELEASE READY. The remaining gaps above were not hidden or promoted to PASS.
