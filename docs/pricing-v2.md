# Seedream pricing update — 2026-10-26

Owner request: execute the reviewed pricing plan and publish automatically. This
supersedes the earlier pricing-preservation boundary for these tariffs only.
Theme, model capabilities, actual endpoint routing and existing customer records
are preserved.

Monthly Starter / Creator / Pro remain $7.99/400, $18.99/1100, $44.99/2800.
Mini remains $2.99/100. New Flex and Power purchases use `credits_flex_v2`
($10.99/450) and `credits_power_v2` ($25.99/1200). Old product IDs remain
resolvable for historical payment callbacks but are closed to new checkout.
Order snapshots and existing subscription credit grants remain authoritative;
there is no balance rewrite or subscription migration. New v2 annual memberships are enabled after the owner’s follow-up request. They use the planned annual prices $91.70/$203.90/$458.90 and 400/1100/2800 credits per month, respectively. Legacy annual SKUs stay closed.
New-account reward is configured as 20 credits, valid 30 days, granted once.

The authoritative website policy is `src/config/creative-pricing.ts`, revision
`2026-10-26-v2`. Seedream 5.5 retains its approved Pro adapter and identical
tariffs. Pro generation/editing costs 12/14 credits through 1536² pixels, 24/26
above that boundary; extra editing references after the first cost 1 each.
Flash/Lite/4.5/4.0/3.0 retain 4/5/6/4/4. Nano 2/Pro default rates are 12/24;
no unsupported resolution control has been added.

Token-priced models use declared parameter budgets, **not measured token
settlement**. Nano 2.1 budgets are 12/18/32 at 1K/2K/4K, plus 2 per reference
and 1 for each started 4,000-character prompt block after the first. Nano Lite
starts at 6 with the same input adjustments. GPT 2.5 quality budgets are
8/12/20/32/64 for low/medium/high/xhigh/max through 1 MP, scaled by known pixel
area above 1 MP, plus 4 per reference and 3 per extra prompt block. Auto quality
uses max; auto size budgets 4 MP. These are website tariffs, not a provider
invoice prediction, and successful tasks incur no later additional debit.

FLUX costs ceil(4.5 + 2.25 × (additional output MP + input MP)). Input sizes
come from bounded PNG/JPEG/WebP header reads, using the private R2 binding,
own static assets or HTTPS fal.media files with redirects rejected. No arbitrary
URL fetch is introduced. Each image MP rounds up at 1024² pixels.

All three image submit APIs share a no-inference quote and themed confirmation
dialog. The server recalculates the charge and rejects a stale version or price
before ledger consumption. Batch costs multiply the full unit quote. Tasks
retain their original charge; failed-task reversal stays transactional and
idempotent. Quote cancellation creates no task or debit.

Provider evidence, checked 2026-10-26:

- https://fal.ai/models/bytedance/seedream/v5/pro/text-to-image
- https://fal.ai/models/bytedance/seedream/v5/pro/edit
- https://fal.ai/models/fal-ai/nano-banana-2
- https://fal.ai/models/fal-ai/nano-banana-pro
- https://fal.ai/models/google/nano-banana-2.1
- https://fal.ai/models/google/nano-banana-2-lite
- https://fal.ai/models/openai/gpt-image-2.5/flare/text-to-image
- https://fal.ai/models/openai/gpt-image-2.5/sunburst/text-to-image
- https://fal.ai/models/fal-ai/flux-2-pro

List prices may differ from the account invoice. No real charge or paid inference
is authorized merely to verify this deployment; use contract/mocked ledger
tests, browser cancellation, production public facts and authenticated quotes.

## Annual delivery implementation

The 2026-10-26 follow-up explicitly opens annual checkout after implementation.
No database schema migration or old-customer rewrite is needed. A paid annual
period has a deterministic first-month credit marker containing its frozen
monthly amount, annual dates and funding order. Subsequent monthly anniversaries
always anchor to the original UTC date/time and clamp month ends. Credits expire
at the next anniversary; missed expired months do not accumulate retroactively.

D1 does not provide interactive transactions through the existing compatibility
shim. New annual checkout and renewal therefore use actual atomic D1 batches
for paid order, subscription and initial monthly funding. Further monthly grants
use conditional atomic inserts with a unique subscription/year/month key.
Refunds atomically claim a cumulative refund key, adjust unused current credits
and update the funding order. Order-state/payload predicates prevent stale grant
reads from winning a refund race. Disputed/refunded funding and immediate
termination block later delivery; cancel-at-period-end keeps the paid year.

The existing tables suffice. A signed internal route reconciles up to 50 active
annual subscriptions per hourly Cloudflare cron, advancing a persisted cursor.
Account balance reads and task submission also reconcile that user immediately;
this fallback makes grant availability independent of cron delay or outages.
The scheduler signature expires after 60 seconds, and the shared auth secret is
never sent over an external network. The scheduled Worker hook dispatches
internally. The deployment must include cron `17 * * * *` and pass a local
scheduled-event invocation before release.

Acceptance uses an in-memory SQLite-backed D1 binding, including injected batch
rollback, concurrent callback replay, month-end and leap-day arithmetic, missed
months, renewal cancellation, partial/full refund, stale paid events, renewal
and HMAC verification. Real provider charge/inference remains untriggered.
