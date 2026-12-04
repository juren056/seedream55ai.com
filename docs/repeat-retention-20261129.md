# Repeat retention offer — 2026-11-29

Owner request: remove the 24-hour display cooldown and once-per-tab limit; show the existing seven-fold offer on each qualified pricing entry or unpaid checkout departure. An expired ten-minute offer renews on the next trigger; refreshing an active offer preserves its signed deadline.

## Implementation

- Removed historical display-cap reads and writes. Retained the five-second pricing delay, welcome-offer eligibility, dialog/focus/visibility avoidance and payment-state checks.
- Claim endpoint reuses an existing signed offer only while active. Expired same-user offers get a new signed ten-minute window. Invalid signatures and foreign-user tokens remain rejected; checkout still rejects expired tokens.
- The actual Back to plans link now records the checkout departure before navigation. Focus changes retry deferred display. The pending departure is consumed only when the verified offer actually displays, allowing reload recovery during a pending request.
- Per-navigation delivery deduplication prevents two overlapping triggers or an immediate second offer after Apply. It resets on a new entry and is not a tab/session frequency cap. Paid, closed and processing returns suppress the current entry, including its ordinary pricing timer.
- The deleted gray checkout recovery card remains absent. No new payment is started by displaying, dismissing or applying the offer. No schema, original prices, discount scope or provider-session logic changed.

## Validation

Real API/signature tests cover active reuse, exact-expiry renewal, repeated renewal, refresh stability, eligibility, ownership and checkout rejection of stale tokens. Isolated browser tests cover four languages at mobile/desktop widths, repeated pricing and checkout returns, actual Back to plans clicks, browser Back, deferred focus, pending-request reload, rate-limit retry, payment-state suppression and zero real orders.

Production build, protected homepage checks, public-page comparison, compiled-asset tests and live release verification are recorded in `.artifacts/repeat-retention-20261129/`.

Release: `92006398-bee1-4b42-a2e3-8247e99ee5de` on the approved `seedream55ai-com` Worker. TypeScript and scoped security checks passed (zero findings). All 420 public pages retain their previous content, metadata, images, analytics and sitemap/robots. Compiled checks passed 40 multilingual scenes plus six settled-navigation scenes. Live authentication/payment states are isolated fixtures; no real orders or charges are created.

Post-deployment: 40 live browser scenes passed across English, Chinese, Japanese and Spanish at 390/1440 pixels, including repeated pricing entries, active refresh and two actual Back to plans clicks per layout after navigation settles. Eight live critical pages match the released assets and metadata. Unauthenticated offer claims return 401. Screenshots and acceptance JSON are retained with the release artifacts.
