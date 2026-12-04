> UTC: 2026-11-18T01:30:35.307818+00:00
> HEAD: `81f3316f1fade2a52989432d259f8d1b9230b3d0` **plus dirty working tree; not a production source SHA**
> Environment: Windows local source, in-memory SQLite/D1 adapter, fixture browser; production public reads only.
> Scope: seedream55ai.com only. Evidence: code + local tests; no paid inference, live payment, migration or deployment.

# Release and rollback — CURRENT STATE RELEASED

## 2026-11-18 owner-authorized release

Version `127757da-c4d6-4e48-8554-a9a252dc0d4d` now serves 100% of seedream55ai.com traffic. Previous version: `dc34e343-44ad-4d72-b67d-f8023d42b81c`. V2 is enabled in build/runtime; paid Layerize submission remains hard-disabled. No database migration or paid calls occurred. Evidence and exact source snapshot: `.artifacts/current-state-release/`.

For rollback, preserve private-asset readers and existing project/task metadata: first consider a rebuilt release with the V2 switch disabled. Do not blindly roll back the entire Worker after private assets are created, and never reset the ledger or database. The previous version identifier is recorded for diagnosis, not an instruction to execute a rollback. The historical pre-release requirements below describe full-spec acceptance; the owner subsequently authorized publishing the current partial state without paid validation.

## Historical pre-release assessment

No production release or migration was performed. New release switch `VITE_SEEDREAM55_WORKFLOWS_V2_ENABLED=false` by default. Local preview/build can set true to test signed intents, explicit branch UI, server alpha check and layer review. Layerize paid submission stays hard-disabled (`seedreamLayerizeSubmissionEnabled=false`) regardless of that switch.

Current production remains dc34e343-44ad-4d72-b67d-f8023d42b81c. Preserve its artifact; do not deploy old origin/main. Prior safe scoped version 1ecd7d78… is documented, but reverting the whole site would remove official galleries, so do not execute it as an automatic rollback. Never restore the older a948… purchase-demo release.

No new DB schema migration is required for the currently implemented optional V1 metadata/task PK path. Future provider-request uniqueness and persistent layer/reference design require reviewed migration/ADR before production. Existing user data and ledger must not be reset.

Before any requested release: produce immutable source manifest/commit, complete remaining implementation, pass final build/typecheck and full app visual checks, validate isolated paid cases with budget, approve tariff/limits, obtain explicit production deployment authorization, use existing cf build/deploy identity guard, then verify real URLs and rollback flag behavior. This document is not approval to deploy.

## ADR: optional metadata reuse, not a new ledger

This patch reuses `ai_task` deterministic primary keys for same-user intent uniqueness and the existing credit service for debit/refund. It reuses `post` project V1 with optional edit/reference/layerReview/characterKit fields. Old V1 readers retain their required canvas/layers/assets fields; no image binary or 100-layer array is embedded in project JSON. Project save remains bounded at 2 MB. There is no schema migration to apply for this subset; rollback is the default-off build flag plus a reviewed source-only reversal, with existing project data retained.

This ADR does not claim to implement the spec's complete private asset/provider_job/quote_reservation lifecycle. That still needs a separate reviewed schema/storage design, isolated bucket verification, persistence journal and cleanup policy. Existing public unguessable upload URLs are not equivalent to owner-authenticated private storage. Do not enable the public Layerize workflow or call the full v2 release ready until this gap is closed. No db:push, production SQL, billing operation or deployment was executed.

Final local build/typecheck/test snapshot passed, but release remains BLOCKED by the listed functional/storage/evidence gaps and absent production authorization. New code remains unpublished.

## ADR: private asset metadata and rollback

Reuse `post` typed rows instead of a new production migration. Objects are under a private R2 prefix and require the asset API even when workflow UI is disabled. **Do not roll back the asset reader after enabling private assets in production:** existing saved results would become inaccessible. Roll back UI/submission flags while retaining authenticated read/download support. This code has not been deployed and no production object was written.

Tombstone deletion is available for an explicitly requested single owned asset. Automatic retention and project-reference-aware cascading deletion are not authorized or implemented; no cleanup job was run. Real R2, provider callback retries and capability-link timing require isolated acceptance before release.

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

## Final verified local snapshot — 2026-11-18T12:40:11.869395+00:00

- Full `pnpm build`: PASS, exit 0 (`build-local-complete.log`, `build-local-complete-exit.txt`): client 4m48s, SSR 4m02s, Nitro 18.50s, node-server preset. V2 enabled only in this local build. Earlier interrupted attempts are not counted as passes.
- Final `pnpm typecheck`: PASS, exit 0 (`local-complete-types.log`). The last correction was an explicit TypeScript callback annotation; runtime behavior unchanged.
- Regression suite: 14/14 PASS; additional layer-matrix and product-reuse tests PASS.
- Built application smoke: 14/14 PASS at 390/1440 px across home, pricing, product kit, transparent stickers, layer editor, Chinese home and Japanese home. HTTP 200, no page errors or horizontal overflow. Anonymous edit-workspace API returns 401. Evidence: `local-preview/final-browser-results.json` and `final-*.png`.
- Preview: http://localhost:3000/?qa=1, isolated local SQLite, no production provider configuration. It previews UI, not a paid end-to-end account.
- No deployment, production SQL, production storage write, live payment/refund or paid generation.
- Overall master-spec acceptance remains PARTIAL / NOT RELEASE READY. The remaining gaps above were not hidden or promoted to PASS.
