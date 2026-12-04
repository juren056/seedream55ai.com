# Admin order amounts and Stripe lifecycle — 2026-11-22

Owner request: show original price, discount and actual amount due; synchronize
failed/canceled/expired Stripe attempts while preserving billing, offers, risk
controls and retention. Automatic deployment is explicitly authorized.

## Implementation

- Existing admin table gains original price, discount, amount due and a separate
  collected/not-collected annotation. Historical Stripe Checkout snapshots supply
  amounts; current catalog prices are never used to reprice old orders.
- Provider status is stored in checkout_result.\_adminStripe, separately from the
  internal fulfillment claim. This distinction is deliberate: a card decline must
  not poison the created/pending claim used by successful retries. No new credit,
  refund, subscription, payment confirmation or cancellation path was introduced.
- Paid/refunded/partially-refunded/disputed settlement states take precedence over
  provider display observations. Compare-and-swap prevents stale concurrent writes.
- Verified webhook events reconcile the current Checkout state, rather than trusting
  event arrival order. Subscription creation attempts are linked via InvoicePayment;
  renewal declines cannot be assigned to the original purchase. Unrelated orders in
  the shared Stripe account are ignored.
- Reading the admin list reconciles up to ten visible orders against Stripe. Recent
  snapshots cache for sixty seconds; expired snapshots are terminal. The table
  refreshes once per minute while open. Provider failures retain saved data and show
  a sync-unavailable message. No payment is retried by this mechanism.
- Payment details (failure/decline code, risk level, cancellation reason, last sync)
  are collapsed by default. Earlier decline information is preserved after expiry.
- Admin API retains payments.read RBAC and returns only explicitly selected display
  fields, never raw checkout payloads, client secrets or card details.
- No schema migration or homepage baseline change required.

## Validation

- TypeScript passed after locale compilation.
- Unit/integration tests cover 799/399/400, zero-price and legacy values, other
  providers, failed/canceled/expired/paid states, renewal isolation, signed webhooks,
  invalid signatures, real SQLite persistence, cached reads and concurrent payment
  protection. All Stripe requests are mocked; no real charge.
- Existing hosted/embedded checkout, welcome-offer, Stripe health, CreationNudge
  and configurable 100/50 rewards tests passed.
- Four locale dictionaries validate with 4345 keys and zero placeholder mismatches.
- Security scan: zero high findings; two existing large audit screenshots only.

Build/browser/deployment evidence: .artifacts/order-status-20261122/.

## Additional owner request: status colors

Paid = green; failed = red; canceled = gray; expired = orange; processing = blue;
awaiting payment = neutral; refunded/partially refunded = purple/violet; disputed
= rose. Text labels remain visible in both themes. Primitive Badge styles are
unchanged; classes are applied only in the admin payments page.

An incomplete subscription Checkout may not yet expose subscription/payment-intent
links. Verified initial invoice metadata resolves its original order; the provider
Checkout customer and order metadata must match before using that association.
The linked PaymentIntent identifier is persisted for later read-only reconciliation.

## Production acceptance (2026-11-22)

Deployed release 9b8d31ce74b4; Worker version
2594f4d9-3ba9-480d-9707-3e6f4d5a5d27 on seedream55ai.com.
The existing Stripe destination now listens to 13 events: its original eight plus
checkout.session.expired, checkout.session.async_payment_failed,
checkout.session.async_payment_succeeded, payment_intent.canceled and
payment_intent.payment_failed. Destination URL and signing credentials unchanged.

Live admin verification: ORDkja5jbmwr7oomb shows original USD 7.99, discount USD
3.99, due USD 4.00, Not collected, Checkout expired (orange).
All three historical pages were visited. Read-only database verification found
18 expired observations, one current created observation, two settled paid orders,
and one legacy created order without a saved observation (ORDmthzgamw81nvd9).
That last record is not asserted to have synchronized successfully; failed reads
retain the existing record and allow later retries, rather than inventing a status.
No settlement status or credits were changed by reconciliation.

Production smoke checks: home and /es HTTP 200; sitemap HTTP 200 with 287 URLs;
unauthenticated /api/admin/orders HTTP 401. Final browser matrix: 12 passing
locale/theme/viewport combinations, including distinct status colors and collapsed
payment details. No real payment was made. Existing pricing, offers, risk controls,
credits, rewards and retention mechanisms remain unchanged.
