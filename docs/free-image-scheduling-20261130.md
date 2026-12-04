# Current-rights image scheduling — 2026-11-30

The owner explicitly requested internal progressive scheduling for currently unpaid users, then clarified that any available purchased credits exempt the account regardless of historical orders. This authorizes task scheduling and quantity changes, not changes to model pricing, output safety or unrelated popups.

## Rules implemented

- A current active/pending-cancel membership with a future period end, or any positive unexpired/nondeleted paid credit lot (including the dedicated purchased image pack), exempts the account. Exhausted/expired paid credits and historical orders alone do not. Refunds retain their original paid source.
- Count successful image tasks per account across history, including soft-deleted tasks. One batch is one request. Failed/canceled tasks do not add a step.
- Zero successes: normal submission and existing model/balance batch limits. One success onward: one output per request, server-validated at quote and task creation, with UI output controls following current permissions.
- Waiting eligibility: 15, 30, 60, 90, then 120 seconds maximum for successive successful requests. The absolute deadline is recorded with the task; refresh does not move it.
- Pending tasks persist actual provider parameters privately in task_result. Polls and a minute-based authenticated scheduler dispatch only after eligibility; a conditional pending-to-processing lease permits one provider submit. Closed tabs do not strand queued work. Background dispatch can occur on the next minute tick; the delay is an eligibility threshold, not an exact provider completion promise.
- Current paid rights are rechecked at dispatch to release newly paid users early. Account/safety/dispute restrictions are rechecked before provider submission.
- Existing promotional-budget reservation atomically prevents overlapping unpaid image requests; layer separation uses the same guard in its atomic debit batch. Paid image-pack accounting retains its existing path.
- Queued tasks show the existing localized pending/queued status. Delay thresholds, counters and segmentation are not shown. Provider payload and scheduling metadata are excluded from public task settings/results.
- Failures continue through the existing failure/refund handler. Ambiguous provider submissions are never automatically retried, preserving webhook/operator reconciliation rather than risking a duplicate charge.

## Infrastructure and protected scope

No schema migration. Adds a minute cron alongside the original hourly annual-credit cron. Each plugin filters its own schedule; internal queue ticks reuse the existing signed internal dispatch boundary and never expose the signing secret. Each queue tick handles at most 20 records.

Protected source changes are limited to the owner-authorized generator controls/status and image submission service. Reviewed homepage composition/copy/assets remain unchanged. Baseline hashes for those two files are refreshed for this explicit behavior change; no other protected hashes are changed.

## Validation

Isolated D1 tests cover current rights, one paid credit and purchased-pack exemption, expired/depleted credits, current/expired membership, failed-count exclusion, delay cap, persistent deadlines, no early provider submit, eight concurrent submissions creating one reservation, and eight concurrent queue dispatches producing one provider call. UI tests passed English/Chinese/Japanese/Spanish at 390 and 1440 pixels for first batch, later single output, and paid restoration. No real orders or model requests created. TypeScript and scoped security scan passed. Full build evidence is under `.artifacts/free-image-20261130/`.

Owner-authorized deployment completed on 2026-11-30, Worker `seedream55ai-com`, version `b2381406-cae6-4eb3-b5db-710c72331abb`.

Final acceptance: complete Cloudflare build passed with 420 pages, unchanged public copy/images/metadata/analytics/sitemap/robots versus the prior release, and all approved homepage/breadcrumb checks. Source UI and built-asset UI each passed eight language/viewport combinations. Built scheduler configuration contains both the original hourly cron and new minute cron. Existing portable refund tests passed; the existing layer ledger suite passed after refreshing its isolated fixture's stale configuration cache (no production enablement rules changed).

The static logged-in multilingual browser fixture produces recoverable React hydration warning #418. The same warning was reproduced against the preceding release; it is retained in `baseline-smoke.log` and built UI acceptance rows. New runtime errors are still rejected. This is a recorded baseline/testing limitation, not a silent blanket suppression of browser errors. No live provider requests, production reward claims or orders were created.

Post-deployment acceptance: eight live critical pages across four languages match the exact released assets and metadata. Anonymous image-rights and signed queue-dispatch access are rejected. Cloudflare deployment confirmed both minute and original hourly schedules. Four live English/Chinese mobile/desktop UI fixture cases passed initial batch selection, subsequent single selection and paid-rights restoration. Authentication/entitlement state was mocked in isolated browser contexts; actual production frontend assets were used, with no real model submissions or orders.
