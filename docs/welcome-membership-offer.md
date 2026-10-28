# Account-scoped 24-hour membership offer — 2026-10-29

The owner authorizes real half-price memberships and explicitly excludes credit
packs. Scope is each account's one-time 24-hour window after its first sign-in
following this launch, not a visitor/session timer or a global 24-hour sale.
Existing signed-in sessions start their one-time window on the first offer read.
The welcome_offer table has one primary-key row per account. Login hooks initialize
it; an authenticated same-origin product POST reconciles existing sessions; pricing GET is read-only. Conditional insert
and immutable timestamps prevent reset on refresh, another login or another device.
The additive generated migration was reviewed and explicitly approved by the owner
and applied only to seedream55ai-db (ba2b4deb-0d46-468a-b9e9-287872b387de).

## Price and payment truth

Keep the catalog and old orders/subscriptions unchanged. Membership purchases
(including prepaid) receive half the real existing catalog price, rounded to the
nearest cent, during eligibility. Packs receive no discount. Monthly prices become
$4.00/$9.50/$22.50, yearly $45.85/$101.95/$229.45. Credits, credit expiry, annual
monthly delivery and every model tariff remain unchanged. Preview prices are
conditional on sign-in eligibility; expired accounts see the normal catalog prices.

Server-generated Stripe coupons use fixed cent discounts, duration once, immutable
account/product coupon IDs and the account deadline as redeem_by. Checkout keeps
its original recurring line-item amount, so only the first invoice is discounted;
subsequent periods renew at the disclosed regular amount. Prepaid memberships do
not auto-renew. No promotional codes can stack with this automatic coupon. The
request body cannot choose the coupon, discount, credits or price. expected_total
only detects a stale UI and returns 409; it never sets the server's amount.

Stripe requires at least 30 minutes for session expiry. A promotional checkout
opened before the account deadline reserves the offer for at most 31 minutes.
This completion allowance is explicitly disclosed on pricing/checkout, rather than
pretending an already-open Stripe session cannot outlive the eligibility deadline.
The returned checkout snapshot preserves the actual reserved amount. Receipt/order
original amounts and actual discounted collected amounts remain separately tracked
by existing webhook logic; existing renewal/refund/credit fulfillment is preserved.

## UI and boundaries

Homepage and pricing replace the existing announcement slot with a compact red ribbon (40px desktop, at most two lines on phones), instead of adding a second banner. The whole line is clickable and has a dismiss control. Copy is reduced to first-term half price, the account window and pack exclusion. This follows the one-sentence/one-action hierarchy observed on Photoroom pricing (https://www.photoroom.com/pricing). Membership cards
show the real current catalog price struck through, the half price, a per-account
countdown or sign-in condition, and renewal terms. Packs show exclusion and no
strike-through. Checkout shows the same original/net amount and disclosures.
SSR keeps existing public headings, content and list prices; personal offers render
after hydration. No metadata, URL, canonical, hreflang, sitemap or image changes.

The authenticated products response is private/no-store with Vary: Cookie. Browser
query keys include the account ID; the server's deadline and monotonic elapsed time
power the countdown. The clock cannot reset the stored window and stops on expiry;
there is no per-second database/API polling. Refreshing pricing never creates a
payment. Authenticated opening of checkout retains the existing explicit
pending-order/Stripe-session behavior; no real charge occurs without payment.

## Reproduction

Generate: pnpm db:generate:offers. Production migrate, only after owner approval:
pnpm db:migrate:offers --approved. The wrapper validates Seedream account/database
identity and applies only drizzle/welcome-offer's additive migration, not unrelated
schema changes. SQLite/Postgres/MySQL templates contain the table. No db:push or
existing-customer migration is used against production.

Run test:welcome-offer for D1-backed uniqueness/concurrency/expiry and Stripe coupon
contracts; run existing embedded checkout and annual-credit/refund tests. Browser
QA covers home/pricing/checkout, EN/ZH, 390/768/1440, both themes, preview/active/
expired states, pack exclusion, persistent deadlines, server price-change handling
and account-specific cache behavior. Preserve the 120-URL SEO snapshot, startup
budgets, source/build baseline and security checks. Mocked auth/payment boundaries
must be identified; no paid transaction or inference is required for acceptance.

The warm-query browser pass exposed existing header/reward/model-availability hydration races. Initial DOM now stays at the server guest/checking state until mount, without changing provider/authentication logic. Full offer rules are expandable below pricing cards; the checkout keeps its actual reserved price even when account eligibility ends.

Final security pass: account activation is an authenticated same-origin POST; pricing GET does not create state. Read-only/activation boundaries and cross-origin/unauthorized rejections are included in acceptance.

## Acceptance — 2026-10-29

The final 16-case browser suite passed home/pricing/checkout in EN/ZH at
390/768/1440px, both themes, preview/active/expired windows, unchanged packs,
real list-price strike-throughs, renewal disclosure, expiry without polling,
reload persistence, ribbon height/single-slot/dismiss behavior and stale-price
rejection. Auth/product states and checkout error responses were simulated.
Live local handler probes verified private/no-store pricing, anonymous activation
rejection and cross-origin rejection. The local Wrangler proxy occasionally
restarts mid-request; only that exact proxy transport error is retried for the
non-mutating authorization probes. Production probes do not use this retry.

D1-backed service/coupon contracts, existing hosted/embedded checkout contracts,
annual monthly-credit/refund/replay/cancel/scheduler acceptance, and the eleven-case
popup/direct-generation suite passed without real payment or paid inference.
Build generated 170 public pages. Final TypeScript, translations, 120-URL SEO
preservation, sitemap/media evidence, startup budgets and security gates passed.
The red ribbon replaces the original announcement slot (40px desktop, about
42–48px on the tested phones); it does not add another layer above the hero.
Detailed rules are expandable below pricing, with renewal terms on each card.
Deployment receipt and screenshots: .artifacts/welcome-offer/.

## Owner-approved visual refinement — 2026-10-29

The later request supersedes the plain red ribbon and repeated descriptive labels
above. Keep the same announcement slot at 40px desktop / 42px phone, with a static
berry/coral/rose/violet gradient. Use only “50% OFF” / “限时5折”, a short action,
and the active account clock. No countdown is fabricated for guests.

Eligible membership names receive an orange-to-pink “Save 50%” / “5折” pill.
Current and real former prices stay visible. A compact line states the actual
subsequent monthly/yearly charge; full conditions remain expandable on pricing
and checkout. Credit packs and expired offers show ordinary prices without promo
badges or repetitive exclusion/expiry labels. This is a presentation-only change:
account windows, coupons, rounding, checkout reservations, subscriptions, credits,
authentication and all server billing rules remain unchanged.

Refinement acceptance: production build / 170 public pages, TypeScript and both
locale catalogs passed. Sixteen browser cases passed at 390/768/1440px in EN/ZH
and both themes, including discount/recommendation badge non-overlap, single-slot
gradient ribbon, pack exclusion, expiry, dismissal and compact checkout disclosures.
Auth/product states and checkout errors were simulated; no real payment was made.
The 120-URL SEO snapshot, sitemap/media evidence and startup budgets passed.
Screenshots and logs: .artifacts/offer-polish/.
