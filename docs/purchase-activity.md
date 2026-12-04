# Purchase activity receipts — 2026-11-17

Owner-approved surface: compact smoky 87%-opaque card, orange receipt icon, apricot masked account name, amber catalog product, warm white action and subdued timestamp. No website icon. Homepage and pricing only; English, Chinese and Japanese.

## Data boundary

Read-only existing orders/users; no migration or changes to checkout, credits or payment fulfillment. Only paid Stripe checkout sessions with explicit `livemode: true`, positive actual payment, no soft deletion and no renewal. Unknown provider proof is excluded conservatively. Current non-Stripe integrations are not advertised by this feed until their production proof is mapped. Refund records are excluded by status and receipt shape. Unknown catalog products are excluded. Up to ten different buyers in the last 24 hours; no sample fallback.

Public DTO contains HMAC-derived event key (not order/user ID), up to two characters of account first name plus ** (short names reveal fewer characters; one-character names use User **) (never billing name/email), catalog plan name/period and minute-rounded server payment confirmation time. Invalid/email-shaped account names become User \*\*. The existing Stripe adapter sets paidAt from checkout-session creation, so this feature uses the paid order write timestamp (`updatedAt`); it does not change the payment ledger. Server cache duration is 60 seconds, CDN TTL is 60 seconds and foreground clients refresh every 60 seconds. Refund removal is eventually consistent and may take a few minutes across these layers.

## Presentation and scheduling

First eligible message after 12 seconds of foreground, unobstructed browsing; seven seconds visible; subsequent messages after at least 45 seconds. Maximum three per tab session, persisted seen keys; close dismisses all subsequent receipts for that session. Hover, keyboard focus and hidden tabs pause. Dialogs suppress immediately on the next 500 ms tick and resume afterwards. Mobile fixed create controls and bottom-edge actions suppress the receipt. Link opens localized pricing, never starts a checkout. No orders/errors render nothing. Reduced-motion disables entrance animation.

## Validation

Unit tests: scripts/tests/purchase-activity.test.ts. Browser fixtures: scripts/tests/purchase-activity-browser.py (fixture payments are intercepted in test only). Actual feature has no mock-order switch or seeded purchases.

Verified actual React component/browser harness in .artifacts/purchase-activity-harness: English 1440px, Chinese 390px and Japanese 320px; initial compact card approximately 330 x 56 px; owner subsequently pinned the supplied reference: filled orange receipt/check, larger Inter typography, apricot name, amber product and pale gold period, about 415–440 x 58 px on desktop, compact on mobile. Passed duration, gap, max-three, hover pause, modal suppression and dismissal persistence. TypeScript check and real SQLite service tests passed. Root baseline hash refreshed solely for the approved optional toast mount after visual inspection; no homepage composition changes.

Full production Node build passed; full-page pricing browser tests passed for en/zh/ja (API fixtures corrected to match existing payment-products array contract). Final reference styling also passed the real-component harness including Inter font loading and compact English relative time. Cloudflare release build is validated separately before release.

Final Cloudflare output: `.artifacts/purchase-activity-final-output`; build log: `.artifacts/purchase-activity-final-rebuild.log`. `node scripts/tests/verify-purchase-activity-build.mjs` passed against this exact output, including two-character Chinese name masking, reference icon and color tokens. No deployment or database migration was performed.
