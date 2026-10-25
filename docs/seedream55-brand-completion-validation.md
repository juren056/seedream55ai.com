# Seedream brand completion acceptance

Scope: `seedream55-brand-completion.md`. The implementation preserves layout,
the double-leaf icons, fifteen homepage scenes, the prompt library and business
behavior while replacing the incomplete marketing theme and content.

## Changes

- Dark/light semantic surfaces apply to cards, portalled dialogs, authentication,
  alternating homepage sections and checkout. Promotional yellow styles in the
  creation and purchase dialogs are replaced by the Seedream palette.
- Sign-in/sign-up use three original artworks, with responsive WebP variants.
  Mobile places the form before the single main image. Provenance is recorded
  in `seedream55-auth-artwork-provenance.json`.
- The comparison covers Seedream 5.5, 5.0 Pro, 5.0 Lite and 4.5. It links to the
  family guide, without activating unconfigured models or copying their prices.
- The old 2.1 / 2 link is replaced by Seedream family guidance.
- Price cards explain account credits and the server quote instead of presenting
  another model's request estimates as Seedream pricing. Amounts and grants are
  unchanged. The public product API is checked against all six primary offers.
- Six original English/Chinese guides are published as twelve MDX files, with
  appropriate titles, descriptions, hero images, FAQs, related links and sources.
  Homepage, pricing, blog and machine-readable comparison links point to the
  current Seedream content.
- Historical non-equivalent comparisons keep their evidence and URLs with
  noindex; real provider names and prompt-library provenance remain truthful.

## Verification

Evidence is under `.artifacts/brand-completion/`:

- `business-before.json`: 35 financial, provider, auth and API source hashes,
  compared unchanged after implementation.
- Production build, TypeScript and prerender logs: 1,544 public pages, sitemap,
  robots and eight machine-readable documents.
- `verify-seedream-brand.ts`: family, pricing/credit contracts, article structure,
  and explicit checks against old provider declarations in pricing copy.
- Existing credit-ledger, prepaid-membership, Creative Studio, auth-navigation,
  homepage-showcase and fifteen-scene checks pass.
- `final/report.json`: English dark 1440px, Chinese dark 390px, English light
  768px and Chinese light 390px. Real color values, form-first mobile order,
  input/placeholder and primary-button contrast, no horizontal overflow or
  browser script errors, all fifteen scene handoffs, six primary catalog prices,
  monthly tab switching and the Mini-pack checkout handoff.
- All twelve article routes are inspected for metadata, headings and links;
  historical comparison pages are checked for retained content and noindex.

The visual review found and corrected legacy auth theme precedence, an old API
related card on pricing, purchase-dialog colors and a duplicated article cover.
A final factual-copy check also removes the old Google price-list/subscription
declarations. No additional visual redesign is introduced by that correction.

## Test limits

No customer account is created, no email is sent, and no real paid generation,
payment settlement or webhook delivery is performed for this marketing update.
Anonymous access guards, catalog values and checkout handoffs are checked; these
are not a claim of an end-to-end authenticated purchase. No production schema or
secret changes are required. No field Core Web Vitals or pixel-equivalence claim
is made. The existing provider integrations retain their actual identities.

Publication details and production verification are recorded after the release.
