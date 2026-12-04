> UTC: 2026-11-18T01:30:35.307818+00:00
> HEAD: `81f3316f1fade2a52989432d259f8d1b9230b3d0` **plus dirty working tree; not a production source SHA**
> Environment: Windows local source, in-memory SQLite/D1 adapter, fixture browser; production public reads only.
> Scope: seedream55ai.com only. Evidence: code + local tests; no paid inference, live payment, migration or deployment.

# UI behavior evidence

Actual homepage: existing generator retained, branch action and three preview backgrounds added behind VITE_SEEDREAM55_WORKFLOWS_V2_ENABLED. Existing theme, fonts, section order, official galleries and prices preserved. Branch selection and preview background changes do not call inference. Parent output is enforced as the first edit reference on server.

Layer review: existing /image-layers-editor and /ai-poster-generator can show an owned successful layer task via ?layerTask=… with v2 enabled. No paid task starts from page load. OCR fallback font is explicit, longer text warns of clipping, native layers stay available in export. This is a result-review extension; integration with every existing manual transform control is not complete. OCR edits now persist in the existing owner-only project API and restore via layerProject.

Fixture browser: widths 360,390,430,1280,1440, actual React component, mocked owned API. Two OCR lines edited; no horizontal overflow, JS errors or paid requests. ZIP was downloaded and unpacked. Screenshots: `.artifacts/seedream55-v2/layer-review-{width}.png`; results `browser-results.json`. The first harness run omitted Tailwind source discovery and failed; the fixture harness was corrected and all five sizes rerun. These screenshots are not production or real model evidence.

## Additional executed browser acceptance

- OCR: two lines, color/font size/alignment, automatic wrapping, save and reload, ZIP native images + composite + OCR JSON + SHA-256 manifest. Actual React component; owned APIs and images are fixtures.
- Reference collection: actual StudioDesk integration, 10-image limit, ordered role tags, move up/down/remove. The server separately verifies every saved reference URL against the user's successful task output. Legacy uploaded references without an ownership record are not accepted into saved sets.
- Character kit: existing sticker URL gains a flag-gated four-pose workspace. Upload → server quote → explicit confirmation → persist intent before each submit → individual results → reload/resume → authenticated PNG ZIP. Browser fixtures observed exactly four mocked submits and zero additional submits after resume. No real model output is implied.
- Product kit: existing T17 retains successful output, confirms per-scene server quote and total, records each intent/task and distinguishes confirmed failure from unknown status. Four scenes maximum; no unbounded batches. This path has orchestration/service tests, not complete browser/provider acceptance.

Evidence: `.artifacts/seedream55-v2/{browser-results,reference-browser-results,character-browser-results}.json` and `{layer-review,reference-set,character-kit}-{360,390,430,1280,1440}.png`. All 15 component viewport cases passed. Public production home/pricing had another 10 read-only checks; those do not test unpublished v2 code.

Known UI limitations: layer transforms/locking/grouping are still in the preserved manual editor, not merged into the automatic-layer review. Character statuses use raw technical labels. Existing generic error text does not expose a dedicated operator reconciliation UI. None of these interfaces is production-accepted.

## Continuation verification

Layer review and reference collections passed five viewport fixtures after private-upload changes. Character kit first recheck timed out waiting for its confirmation button; a fresh full five-viewport run passed. The failed log is retained (`character-storage.log`) and is not silently represented as a pass. Current passing evidence: `character-storage-retry.log` and refreshed browser result JSON/screenshots.

Product set now persists before each model call and restores through `productProject`. Actual SQLite project save/reload and journal failure tests pass. Dedicated T17 browser refresh/interrupt acceptance has not yet been executed; do not mark its complete UI recovery VERIFIED from service tests alone.

Continuation recorded UTC: 2026-11-18T10:24:09.932114+00:00.

### Product browser follow-up

The dedicated T17 component now passes four mocked child jobs and successful refresh recovery at 360/390/430/1280/1440 pixels. Assertion checks durable intent before submit, restored upload thumbnail, model selection, no horizontal overflow, no browser errors and zero repeat submissions. Evidence: product-browser-results.json, product-browser.log and five product-kit screenshots. An English JSON message proxy avoids loading the complete generated translation barrel in this isolated fixture; this does not validate compiled locale rendering. Mid-flight interruption remains untested.

## Local completion pass — 2026-11-18T12:24:19.799514+00:00

Scope: local only. No production deployment/migration, live purchase/refund, paid inference, or production storage mutation.

- Edit workspace: authenticated GET/POST, server-verified parent output and derived round, per-account persistence, revision CAS, serialized/debounced writes, save-before-submit, account-close cancellation. Five SQLite rounds and a round-two branch restore passed; the real React hook restores draft input after refresh and rejects a stale second tab. This does not prove real model fidelity or the full production OAuth flow.
- Layer review: translation, rotation, scale, opacity, locks, named groups and z-order persist in the existing project service. Preview and PNG export use the same base-canvas transform/pivot. Locked members block grouped transformations; text controls honor locking. English/Chinese/Japanese labels added. Five viewport browser checks cover editing, lock, save/reload and ZIP; pure matrix/group/validation tests pass.
- Private storage: each persistence attempt gets an immutable object key. A stale lease cannot overwrite the winner or report success. Ready reads use the recorded key, retaining legacy-key compatibility. Active project references block explicit file deletion, project archive revokes shares, and a bounded owner-scoped retry helper handles deletion tombstones. No age-based purge was enabled and no production file was deleted.
- Product/character recovery: simulated accepted submission followed by a lost response; reload/resume uses the same intent. Two viewport tests for each workflow produce four unique mock tasks from five HTTP attempts, preserving successful children. This is not provider-side reconciliation when the provider itself loses its request ID.
- Added edit/reference/product workflow lifecycle events using the existing privacy allowlist. Duplicate character poses are rejected.

Evidence root: `.artifacts/seedream55-v2/`. `current-tests.json` (14 passing regressions), `continuation-layer-unit.log`, `edit-workspace-browser.json`, `browser-results.json`, `product-recovery-results.json`, `character-recovery-results.json`, `archive-current-verification.json`, `continuation-types-verified.log`, `continuation-security-retry.log`. Browser requests are mocked; the task/credit/project/storage service tests run actual services against in-memory SQLite and a memory bucket.

The first new build was interrupted without an exit marker and is NOT PASS (`build-continuation.log`). Full-build retry status is recorded separately below when completed. The first security-scan invocation failed on Windows GBK decoding; UTF-8 retry passed (692 changed files). No findings were suppressed.

## Product completion additions

`product-completion-check.py`: 360/390/430/1280/1440 PASS with actual T17 component and mocked API. Private-reference shape is saved before submitting, every child records the same parent/reference set, four completed outputs export to ZIP, and removing one selected scene retains three existing intents with no fifth generation. `no-ocr-check.py`: a no-OCR layer result remains transformable without invented text controls (390 px).
