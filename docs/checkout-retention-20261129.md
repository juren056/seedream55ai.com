# Pricing assistance and checkout return recovery — 2026-11-29

Owner approved implementing the researched first phase: pricing-page light assistance and checkout-return recovery, four languages, mobile/desktop, no additional discounts, no repeated prompts, tests before direct production deployment.

## Experience and boundaries

- Full pricing page only; the compact homepage price section does not mount either new assistance block. The light card requires 20 seconds plus a billing-tab/range interaction. Desktop uses a top-edge mouse-exit signal; touch devices use engaged dwell. It is a nonmodal card with a close action and Escape dismissal; no browser-back interception or beforeunload confirmation.
- The CTA selects the existing 100-credit Mini pack in the pricing table. It never initiates checkout. The amount comes from the existing catalog and remains charged in USD. Existing subscription, welcome-offer and tax calculations are unchanged.
- Stable 50/50 browser-level hint/control assignment; eligibility, display, action and dismissal events contain no session references, order identifiers or personal content.
- New hint: once per tab session, at least 24 hours between displays. Known paid customers are excluded. Existing visible dialogs, earlier dialogs in the same session, the homepage nudge, active checkout intents, payment iframes, editable inputs and visible floating purchase/create notices suppress the new hint. If an existing dialog/receipt appears later, the new hint closes. Existing popup triggers/timing/cooldowns/mounts are not changed.
- A passive root observer records existing dialogs across navigation. It does not open, close or modify those dialogs. Homepage CreationNudge retains its 5-second delay, 3-hour cooldown and original guards.

## Return and payment safety

- Checkout's back link leads to Pricing. A same-user, short-lived sessionStorage reference remembers product, provider session reference, internal return path and start time. No client secret, card information or cached price is persisted. Late responses cannot overwrite newer intents or resurrect a cleared intent; an intent event updates a pricing card when a pending request finishes after navigation.
- Hosted Stripe cancellation returns to the correct locale's checkout route with `canceled=1`. It shows recovery before enabling payment, rather than creating another order automatically. Reload/return with a stored intent and no matching query-cache session also enters recovery first.
- GET recovery authenticates the user and checks order ownership and soft deletion before provider access. It observes existing Stripe state without settling, retrying, canceling or creating an order. Paid/closed orders are suppressed, and another payment of the same product since this attempt started prevents a duplicate invitation. Processing payments have no pay CTA. Current catalog/offer net amount and currency must match; a changed/expired price requires reviewing plans. Tax is excluded from this comparison.
- Only an explicit POST resume returns the original hosted URL or original embedded client secret, with private/no-store responses. Hosted URLs must use HTTPS on checkout.stripe.com. The existing session is restored to React Query; no session-creation API runs during resume. Default Stripe payment snapshots continue to strip client secrets.
- Waffo returns retain their reference too. Its existing integration confirms payment by webhook only, so unconfirmed returns direct the customer to Billing/help instead of inviting another charge; confirmed failure permits reviewing plans.
- No schema migration, discount additions, recovery emails, credentials or provider payment-method configuration changes.

## Validation

Evidence: `.artifacts/checkout-retention-20261129/`.

- 27 real recovery API/service cases using an isolated in-memory SQLite table and read-only provider fixture: ownership/authentication, CSRF, validation, paid/processing/expired/failed states, newer/older attempts paid after the current attempt began, existing offer expiry, tax comparison, URL validation, secret exposure rules and zero new orders. No real payment calls.
- 24 storage/policy assertions: 24-hour boundary, same-session suppression, owner binding, stale/invalid references, blocked storage, stable experiment assignment and late-response/tombstone handling.
- 64 actual component layouts: English/Chinese/Japanese/Spanish × hint/recovery × 320/390/768/1440px × dark/light. Fixed-card width/position, overflow and 44px controls checked; visual review corrected one floating-card class composition issue.
- 16 browser behavior checks: dwell/engagement, Mini selection without checkout, control group, earlier dialogs/nudge, cooldown, paid customer exclusion, a later dialog closing the hint, touch layout, ready/processing/expired/paid/closed/error returns, and Pricing → original embedded checkout. All observed checkout-creation counts during recovery were zero.
- 14 creation-API regression cases with mocked provider/session creation: English/Chinese/Japanese/Spanish explicit and inferred cancel-return locales, the cancellation marker, session reference, existing price, expected-total mismatch, active-subscription exclusion, retired-product rejection and same-origin redirects. No real orders created.
- Final serial `tsc --noEmit` passed. Security worktree scan passed with zero HIGH and two pre-existing MEDIUM oversized audit images outside this change. Four protected source hashes were refreshed after scoped review; images and protected copy were not changed.
- Initial parallel full-worktree checks exhausted workstation memory; final full checks are run serially after closing task-owned preview/browser processes. Final build/deployment results are recorded below after completion.
- Production prerender caught a checkout search canonicalization regression before deployment: returning a boolean added `canceled=false`, while the router parses an unquoted `1` as a number. The marker now validates to numeric `1` or undefined and the component converts it to a boolean. Added 24 route regression cases using the real TanStack search parser/stringifier, covering bare checkout, product selection, cancel returns and roundtrip stability across all four locale paths.
- First successful build generated all 420 pages and passed the full static comparison: body copy, imagery, metadata, JSON-LD, analytics integrations, sitemap and robots remained unchanged. Twelve real compiled SSR checkout routes returned 200 with no redirects/user cookies.
- Compiled-browser acceptance additionally caught a cancellation-query hydration mismatch against the query-free prerendered checkout document. Recovery now starts with the same neutral state on the server/client and resolves the return marker in an effect, while the existing return-resolution guard prevents session creation. Repeated typecheck, 64 responsive scenes and all 16 behavior checks passed after this fix. No release occurred before the compiled-browser gate.

## Published release and live acceptance

- Final `pnpm cf:build` passed, including 420 public pages, protected homepage baseline and 416 inner-page breadcrumbs. Repeated 420-page comparison and 12 compiled SSR routes passed.
- Final compiled-browser gate passed all 16 English/Chinese/Japanese/Spanish phone/desktop pricing and canceled-checkout scenes, with zero page errors and zero checkout-creation requests. The harness waits for authentication loading and hydration before interacting with SSR controls; this prevents a premature synthetic interaction from missing the actual client listeners.
- Final serial typecheck and security scan passed. No HIGH findings; the same two existing oversized audit-image MEDIUM findings remain unrelated to this change.
- Deployed the verified prebuilt bundle using `pnpm cf:deploy --prebuilt --release-config .artifacts/checkout-retention-20261129/output/server/wrangler.json` to Seedream's existing Worker/domain/D1/R2 identity. Production version: `28147d4c-54a6-4dad-9b8c-1b73c6a68cb8`.
- Published-site acceptance passed all 16 four-language phone/desktop scenes, verifying localized hints, Mini selection, cancellation fallback, no overflow, no unsafe resume CTA and no Stripe frame/new checkout requests on guest cancellation. Evidence: `live-acceptance.json`, `live-test.log`, screenshots in the artifact directory.
- Read-only production API checks: unauthenticated recovery returned HTTP 401; the signed-in browser rejected an invalid reference as `Invalid checkout` and a synthetic nonexistent order as `Checkout unavailable`. Temporary verification tab closed; user-owned tabs retained.
- No real charge, provider payment-session creation, schema migration, coupon addition or account/credential change was performed during acceptance.
