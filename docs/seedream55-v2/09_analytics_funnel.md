> UTC: 2026-11-18T01:30:35.307818+00:00
> HEAD: `81f3316f1fade2a52989432d259f8d1b9230b3d0` **plus dirty working tree; not a production source SHA**
> Environment: Windows local source, in-memory SQLite/D1 adapter, fixture browser; production public reads only.
> Scope: seedream55ai.com only. Evidence: code + local tests; no paid inference, live payment, migration or deployment.

# Analytics evidence

Existing visibility/dwell pricing event logic and internal/admin/qa/demo traffic classification retained. test:analytics passes. No raw prompt, image URL, email, payment details or provider secret was added to analytics by this patch. Browser fixture observes zero paid POSTs; fixture files and synthetic data are not customer revenue.

No new 7/28/90-day cohort data was collected. Prior November 17 aggregate counts are historical and not a cohort or current conversion rate. GA4/Clarity/GSC authenticated exports remain a data gap; no estimated funnel numbers are substituted. Branch, layer review/save/export and character ZIP events now use a strict new allowlist. Full workflow exit/error/cohort coverage remains partial.

New events: workflow_open, workflow_branch, workflow_saved, workflow_export, workflow_export_failed. Allowed properties: workflow enum, bounded integer count, png/zip/json format. No prompt, OCR text, image URL, task ID or identity is forwarded. Existing edit_round_n, transparent_download, generation and pricing events remain compatible. QA browser URLs use qa=1; existing internal-traffic classifier marks the session.

7/28/90-day reporting contract: use UTC event timestamps, one anonymized account/session cohort key under existing consent policy, successful first generation as activation, pricing exposure only after visible dwell, paid invoices as conversion, refunds/chargebacks as separate net-revenue adjustments. Exclude internal/admin/demo/release_acceptance traffic consistently from numerator and denominator. Report registrations, activated accounts, pricing visitors, checkout starters, verified paid accounts, repeat generators, repeat buyers; do not add fixture jobs. No authenticated aggregate export was collected, so all current cohort values are NOT MEASURED. This document defines the requested windows without fabricating a before/after lift.

## Added continuation events

`workflow_exit` and `workflow_error` added to existing funnel types. Layer review emits exit and failed-save events; character kit emits open/exit, quote/run errors and failed exports. Parameters remain workflow/count/format only: no prompt, OCR text, URLs, IDs or emails. This is partial coverage, not a validated complete 7/28/90-day funnel. Lifecycle unmount events do not guarantee delivery on abrupt browser termination.

Continuation recorded UTC: 2026-11-18T10:24:09.932114+00:00.

## Local completion pass — 2026-11-18T12:24:19.799514+00:00

Scope: local only. No production deployment/migration, live purchase/refund, paid inference, or production storage mutation.

- Edit workspace: authenticated GET/POST, server-verified parent output and derived round, per-account persistence, revision CAS, serialized/debounced writes, save-before-submit, account-close cancellation. Five SQLite rounds and a round-two branch restore passed; the real React hook restores draft input after refresh and rejects a stale second tab. This does not prove real model fidelity or the full production OAuth flow.
- Layer review: translation, rotation, scale, opacity, locks, named groups and z-order persist in the existing project service. Preview and PNG export use the same base-canvas transform/pivot. Locked members block grouped transformations; text controls honor locking. English/Chinese/Japanese labels added. Five viewport browser checks cover editing, lock, save/reload and ZIP; pure matrix/group/validation tests pass.
- Private storage: each persistence attempt gets an immutable object key. A stale lease cannot overwrite the winner or report success. Ready reads use the recorded key, retaining legacy-key compatibility. Active project references block explicit file deletion, project archive revokes shares, and a bounded owner-scoped retry helper handles deletion tombstones. No age-based purge was enabled and no production file was deleted.
- Product/character recovery: simulated accepted submission followed by a lost response; reload/resume uses the same intent. Two viewport tests for each workflow produce four unique mock tasks from five HTTP attempts, preserving successful children. This is not provider-side reconciliation when the provider itself loses its request ID.
- Added edit/reference/product workflow lifecycle events using the existing privacy allowlist. Duplicate character poses are rejected.

Evidence root: `.artifacts/seedream55-v2/`. `current-tests.json` (14 passing regressions), `continuation-layer-unit.log`, `edit-workspace-browser.json`, `browser-results.json`, `product-recovery-results.json`, `character-recovery-results.json`, `archive-current-verification.json`, `continuation-types-verified.log`, `continuation-security-retry.log`. Browser requests are mocked; the task/credit/project/storage service tests run actual services against in-memory SQLite and a memory bucket.

The first new build was interrupted without an exit marker and is NOT PASS (`build-continuation.log`). Full-build retry status is recorded separately below when completed. The first security-scan invocation failed on Windows GBK decoding; UTF-8 retry passed (692 changed files). No findings were suppressed.
