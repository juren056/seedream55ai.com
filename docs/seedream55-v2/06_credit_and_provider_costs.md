> UTC: 2026-11-18T01:30:35.307818+00:00
> HEAD: `81f3316f1fade2a52989432d259f8d1b9230b3d0` **plus dirty working tree; not a production source SHA**
> Environment: Windows local source, in-memory SQLite/D1 adapter, fixture browser; production public reads only.
> Scope: seedream55ai.com only. Evidence: code + local tests; no paid inference, live payment, migration or deployment.

# Credits and provider costs

No price, promotion, credit-grant or production ledger rule was changed. Public snapshot reconfirms 12 welcome credits, 30-day validity, anonymous trial false. Country/free-reward restrictions remain intact.

The $0.99 SKU is `seedream-55-first-image-pack`, scene `seedream_55_image_pack`, ten 12-credit image units, limit three purchases/account. It is distinct from ordinary product listing and only supports the existing 5.5 text endpoint and eligible sizes. It must not fund layerize or arbitrary editing. Source: src/lib/seedream-image-pack.ts and src/modules/ai-tasks/seedream-image-pack.ts. Eligibility/payment operation not re-executed in production.

Spec's supplier price snapshot ($0.03 small output, $0.0405 2K, +$0.012/reference/output) is not a settlement invoice or an approved new tariff. Site credits and supplier USD are distinct; no FX conversion or margin promise is invented. Layerize has no approved maximum cost here and remains disabled. Account for payment fixed fees, refunds, storage and retries before changing any price.

New deterministic task PK uses the existing ai_task ledger; no second balance. Actual service + in-memory SQLite/D1 fixture: eight concurrent attempts produce one task and one 14-credit debit; repeated failure refunds only once; late success cannot alter failed terminal state. Evidence: scripts/tests/seedream55-intent-ledger.test.ts. Unknown signed submissions/status errors retain reconciliation state instead of blind refund/re-submit; loss of provider request ID is an operational gap.

Additional actual-service fixture: eight concurrent runCreativeImage requests submitted exactly once to mocked fal and debited 12 credits once; replay returned the original task, changed parameters were rejected. Output completion checks decoded PNG alpha before success: opaque/corrupt fixtures failed and refunded exactly once; genuinely transparent synthetic bytes succeeded. The client refuses a newly changed server quote rather than silently raising a previously confirmed price. Character/product kits show per-child and maximum additional credits; local editing, references, selection and ZIP export never start inference.

## Storage failure versus inference failure

The actual completion/webhook path was exercised with SQLite and a memory bucket. A simulated object PUT failure leaves the task processing with its original debit. Replaying the same callback resumes file persistence and reaches success without another model call or debit. Invalid decoded output is separately classified OUTPUT_INVALID and uses the existing refund path. Real provider cost and storage billing are not measured by this fixture.

Continuation recorded UTC: 2026-11-18T10:24:09.932114+00:00.

## No-cost recovery additions

The actual SQLite service test verifies five edit-workspace saves, branch restore and conflict rejection without credit changes. Product scene changes reuse successful child intents when model/prompt/reference inputs match; changed inputs invalidate reuse. Lost HTTP response tests replay the same client intent (four unique mock jobs, five requests). This does not recover a provider submission whose request ID was never stored. No real charge or paid request was performed.
