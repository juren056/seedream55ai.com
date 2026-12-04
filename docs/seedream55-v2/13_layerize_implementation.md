# AI automatic layer separation — 2026-11-19

Status: implemented locally; real-provider acceptance and production release pending. This is not evidence that a real image was separated successfully.

## Verified supplier pricing

Read the authenticated fal model playground in the owner's Chrome, without clicking Run: https://fal.ai/models/bytedance/seedream/v5.5/layerize . Input is $0.012 per request; each returned image including the base is $0.03 at 1K/1.5K or $0.0405 at 2K. The automatic-size tier depends on base pixel area; the site intentionally exposes only explicit 1K, 1.5K and 2K to bound the rate. No inference or payment was performed.

| Maximum images including base | 1K/1.5K supplier upper bound | 2K supplier upper bound | Proposed site reserve: 1K/1.5K | Proposed site reserve: 2K |
| ----------------------------- | ---------------------------- | ----------------------- | ------------------------------ | ------------------------- |
| 6                             | $0.192                       | $0.255                  | 77 credits                     | 149 credits               |
| 15                            | $0.462                       | $0.6195                 | 185 credits                    | 365 credits               |

Site tariff follows the existing 12/24 output-credit tiers plus 5 input credits. It is a site tariff, not a dollar conversion or a profit guarantee. Final charge is 5 plus 12/24 times actual image count. Failure/cancellation restores the entire reservation. The $0.99 special image-pack lots are excluded. Existing model tariffs, product prices, subscriptions and payment IDs are unchanged. Production activation awaits final acceptance of the new tariff and real-model checks.

## Implementation

- `src/lib/layerize-pricing.ts`: bounded counts, explicit sizes and versioned integer tariff; supplier estimates separate from credits.
- `src/modules/images/pricing.ts`: single owned private input; validated file bytes, dimensions/aspect ratio; explicit PNG; 6/15 image cap; optional bounded instructions and OCR. Arbitrary external references, foreign assets and auto resolution rejected.
- `src/lib/signed-generation-quote.ts`, `src/routes/api/studio/{quote,run}.ts`: layer cap and OCR bound into the existing authenticated HMAC quote. Server validates and recomputes price before submission.
- `src/modules/images/service.ts`: existing moderation, dispute/account restrictions, provider queue, stable task intent and signed private references reused. Unknown submissions retain the same task/reservation for webhook reconciliation, never blind-resubmit. Terminal callbacks cannot be overwritten by a late submit response. Outputs persist privately before settlement; actual stored image dimensions fill nullable provider metadata.
- `src/modules/ai-tasks/layerize-ledger.ts`: one D1 batch for task/reservation/FIFO lot spending; one batch for immutable refund lots and terminal status. Failed batches roll back both. Conditional terminal update protects duplicate callbacks. Original debit remains auditable. Refunds preserve source/order attribution; expired source lots receive seven-day restoration validity.
- `src/lib/seedream55-contract.ts`: accept documented null dimensions, name and description without discarding layer structures or OCR. Persisted files supply dimensions for placement.
- `src/blocks/seedream-layer-submit.tsx`: existing layer/poster URLs receive an explicit AI separation entry, private upload, capped quote and confirmation. Saved per-account intent survives reload and lost response; no automatic paid request on page load. After success, reuse the existing owner-only layer review, transform/OCR editor and ZIP export. Manual editor remains available.
- `VITE_SEEDREAM55_LAYERIZE_ENABLED`: independent default-off release switch in addition to the V2 switch. Local fixtures enable it; production configuration is unchanged.

No schema migration is required. D1 atomic batches are required for this new paid operation; other database backends fail closed.

## Executed evidence

Evidence directory: `.artifacts/layerize/`.

- `ledger.log`: actual task/credit services against an in-memory SQLite implementation of D1 batch. Eight concurrent identical submissions; one reservation. Actual-count partial refund; repeated success/failure callbacks; late terminal reversal rejection; cancellation; insufficient balance; invalid empty result; forced batch failure and retry. Owner-only source/size validation; exact fal payload and signed URL; same intent submits once; signed quote rejects changed cap/OCR/account. All network responses are mocked.
- `intent-regression.log`: existing task, credit, alpha, project ownership, reference sets, private storage lease/persistence and edit-history regression passed. Historical zero-cost completed Layerize record is now directly seeded for project tests; it is not allowed through the paid create path.
- Existing `seedream55-v2`, `seedream55-client-intent` and `seedream55-layer-transform` tests passed.
- `browser-results.json`: actual React component tested with mocked API in en/zh/ja at 390/1440 and English 768px. Quote confirmation, deliberately lost response, reload with same intent, terminal charged amount, no overflow or page errors. Screenshots accompany results. Not a real model output.
- Full-app dev server timed out during dependency prebundling (`browser.log` from initial attempt); isolated actual-component checks were used. `pnpm build` passed with both flags enabled locally. Serial `pnpm exec tsc --noEmit` passed with a 4096 MB heap after the earlier concurrent attempt exhausted memory. This is a local Node-target production build, not a Cloudflare release or a full-app browser acceptance.
- `security.log`: deterministic worktree scan passed. Manual review covers ownership, signed quote, SSRF boundaries, capped cost, duplicate task handling and D1 transaction behavior.

## Remaining acceptance / release boundary

The owner previously declined paid API calls. No real inference was executed. Two genuine samples (multi-object image and text poster), OCR accuracy, reconstruction quality and real private-R2 lifecycle have not been accepted by these mocked tests. A pair of 1.5K requests capped at six images costs at most $0.384 in published inference charges; $0.50 would cover this specific test allowance, excluding any new third-party paid services. Approval is still required before incurring that cost. Do not claim real output quality, complete fidelity or a production launch on fixture evidence.

Publish only after the remaining acceptance condition is resolved. Use existing `cf:build` / `cf:deploy` with the verified Seedream Worker/domain/database identity. Do not migrate/reset data. Rollback can disable only the new Layerize switch while preserving task polling, settlement and owner-private asset readers for accepted jobs.
