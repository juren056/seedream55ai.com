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

## Production release — 2026-10-26

- URL: `https://seedream55ai.com/`.
- Accepted application source: `c5f7858`.
- Cloudflare version: `0ef97afe-76ee-40ad-8cf5-4308dbc9d706`, serving 100%.
- The guarded canonical deployment, resource identity check, dry-run and upload
  completed successfully. Runtime `x-app-version` confirms `c5f7858`.
- `online-report.json`: all 54 scene/auth image files match the local bytes;
  fifteen homepage scenes, robots, sitemap, machine documentation and favicon
  are present. Anonymous admin, generation and checkout calls are denied.
- `online/report.json`: all four viewport/theme/locale configurations pass with
  no browser script errors or horizontal overflow. All twelve article routes
  pass title, metadata, single-cover and related-link checks. Both inspected
  historical comparisons retain content and noindex. The source credit catalog,
  monthly tabs, Mini-pack checkout handoff and all fifteen task handoffs pass.
- Online verification exposed a cached-config hydration race in welcome-credit
  marketing copy. The diagnostic proved that a fast response could insert the
  reward paragraph before hydration completed. `c5f7858` defers that display
  until mount, without changing rewards, account configuration or billing.
- The immediate-config regression passes in local Worker preview and on the
  public domain, in English desktop and Chinese mobile. The reusable test is
  `scripts/verify-pricing-hydration.py`; run it with Python Playwright and a local
  Worker preview, or set `PRICING_HYDRATION_BASE_URL` to a review origin. It mocks
  public configuration only inside its own browser and makes no reward grants.
- Final TypeScript check passes (`typecheck-accepted.exit = 0`). Credit ledger,
  prepaid memberships, Creative Studio, auth navigation, source/built baseline,
  scene uniqueness, brand contracts and security checks pass.
- `www` redirects with 301, preserving path and query. The original Nano Banana
  Worker remains at `24f9d8b3-ed60-4482-87b0-fe7141246b54`. No D1 migration or
  credential rotation was performed; the existing secret names are retained.

Current screenshots are under `.artifacts/brand-completion/online/`. Popup
captures wait for image decoding before capture. The earlier pre-release and
diagnostic captures remain evidence of the repair process, not the accepted
production result. No real payment settlement or paid model call was performed.

Main commits: `180705e` (theme and editorial), `a9755a2` (single article cover),
and `c5f7858` (cached reward-copy hydration). Subsequent validation/test-only
documentation does not change the deployed application artifact.
