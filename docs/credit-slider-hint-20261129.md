# Pricing credit slider gesture cue — 2026-11-29

Owner request: make the pricing credit slider's drag interaction discoverable, with a finger gesture cue informed by established product patterns.

References: IBM Carbon slider guidelines (short labels above the track, mouse/touch/keyboard input) and Shopify Polaris range slider (brief contextual help and current-value feedback). The animated finger is a custom enhancement, not a claim about either reference product.

## Scope

- Extract the existing native range input into a props-only CreditRange component. Preserve the three discrete positions, selected products, credit calculations, local price estimates and checkout selection.
- Add a localized hand/arrows cue beside the current credit count. The hand sweeps twice after becoming visible, pauses offscreen or in a hidden document, and becomes static after user interaction. Reduced-motion users receive the static cue.
- Add an explicit accessible name and keyboard help, retain native keyboard support, and enlarge the native input's touch target to 44px.
- English, Simplified Chinese, Japanese and Spanish; wrapping help at narrow widths; existing light/dark tier colors.
- No changes to offers, popup/retention mechanisms, billing or payment integrations.

## Verification

Evidence is recorded under `.artifacts/credit-slider-hint-20261129/`.

- Passed 224 control scenes: four languages × 320/390/768/1440px × light/dark × seven pack/monthly/annual sliders, using the actual PricingTable and incumbent production styles.
- Native Home/End/ArrowRight input, real CDP touch dragging, selected checkout product/credits/cents, visible/offscreen cue state, reduced motion and no automatic value changes passed. Checkout was intercepted by the fixture callback; no payment was created.
- Full TypeScript check passed (`tsc --noEmit`). Security worktree scan: zero HIGH; two pre-existing MEDIUM oversized audit PNG files outside this change.
- `pnpm cf:build` passed: 420 static public pages and the 416-inner-page breadcrumb gate. Compared with the previous release, all 420 pages retain body content, images, metadata, JSON-LD, analytics initializers and partner widgets; sitemap/robots are identical. Slider enhancement is hydrated client UI.
- Sixteen built-artifact browser scenes passed: four languages × mobile/desktop × homepage/pricing, including current credit/value announcements and native first/last-position changes. Build files were served under the production origin via Playwright request fulfillment so Paraglide's canonical locale paths were exercised. Initial localhost/trailing-slash fixture attempts were corrected; production source did not require changes.
- Prebuilt deployment passed (exit 0), Worker `seedream55ai-com`, version `32ad4aff-044f-40de-bdf6-1b5df49bc868` on 2026-11-29 Asia/Shanghai. Existing domain/account/D1/R2 identity verified; no migration.
- All sixteen production browser scenes passed with HTTP 200: English, Chinese, Japanese and Spanish × 390/1440px × homepage/pricing. Localized hint, reduced-motion behavior, native first/last-position updates, accessible name/help, 44px target, overflow bounds and single analytics initializers verified. No checkout requests made.
