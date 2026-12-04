# Remove the purchase-recovery card — 2026-11-29

The owner explicitly requested deletion of the “Continue your purchase” card mechanism. This authorizes removing its mounts under the popup/retention boundary.

- Deleted the `CheckoutRecovery` block and both pricing/checkout mounts. Removed the reusable checkout shell's recovery-card slot. Pricing no longer polls stored sessions or offers recovery/review/help/dismiss card actions.
- Kept the distinct seven-fold retention offer, its triggers and signed deadline, and the internal original-session reference required to verify checkout departures. The server status endpoint is still needed for settlement checks, not to display the removed card.
- Returning to a valid Stripe embedded checkout opens its existing form directly, without creating an order. A valid hosted checkout uses the ordinary Pay action, with no automatic redirect back into hosted checkout.
- Paid or processing sessions go to Billing. Closed/expired sessions and returns without a verifiable intent cannot automatically create an order: the normal inline checkout error/retry flow requires an explicit retry. Unknown/network failures retain the intent and retry its verification. Server ownership, settlement and reserved-price validation remain authoritative.
- Existing checkout/hosted fallback/Alipay paths, USD billing, welcome/retention pricing, authentication and webhook behavior remain. No database migration, provider or credential change.

Acceptance evidence is stored in `.artifacts/remove-recovery-card-20261129/`. Only the shared pricing source hash is refreshed after its explicitly approved recovery-card mount removal; homepage composition, artwork and copy are preserved.

- Source acceptance passed 16 four-language phone/tablet/desktop checkout layouts and 15 payment/retention checks. Pricing has no recovery card or proactive session queries; embedded returns reuse the original form; the seven-fold departure offer still opens.
- Additional checks passed for HTTP/unknown/cached-paid returns and actual transport failure. Unknown original settlement exposes neither a fresh Stripe fallback nor an alternate payment button; explicit retry verifies the original session. No real payments.
- Full TypeScript and scoped security-scan passed (five changed/deleted files, zero findings). Manual review covered ownership, settlement, reserved amounts, explicit retry, cache re-entry and Stripe URL allowlisting.
- Fixed the checkout container's pre-existing missing CSS-class separator so the ordinary payment form/buttons receive their intended styles after removal.

## Release

- Production build and approved homepage/breadcrumb policy gates passed. The 420-page comparison confirms public body text, images, navigation, metadata, other structured data, analytics, robots and sitemap unchanged.
- Sixteen compiled-browser pricing/checkout scenes passed across all four languages and phone/desktop. Existing Flex credit-pack and Creator membership sessions open the ordinary original payment form, with no recovery card or new checkout creation. Pricing has no proactive recovery request. Seven-fold departure offers still work.
- Deployed the verified prebuilt artifact to the existing Seedream Worker/domain/database/storage identities. Version `2099e5c2-b229-4466-8325-213c17c094dd`.
- Published-site acceptance passed all 16 four-language phone/desktop scenes. The removed recovery card never appears; original-session checkout and the distinct seven-fold offer remain operational. Zero page errors or real orders/payments; provider/auth responses were controlled fixtures.
