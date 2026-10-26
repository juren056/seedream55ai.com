# Seedream Aurora Studio theme

Superseded on 2026-10-26: the owner requested restoring the pre-Aurora theme while retaining only the screenshot-selected multicolor hero. This document records the earlier release, not the current theme boundary.

Owner approval: 2026-10-26, after the multicolor browser previews; implementation and automatic production deployment requested.

## Scope

- One semantic light/dark palette: cyan for actions and state, blue/violet gradients for primary creation, violet for featured plans and creative tools, rose for portrait/art features.
- Soft blue/violet/rose hero background, restrained gradient text on the product name, fine panel borders and consistent header/hero/control geometry from the approved preview.
- Three feature roles, four capability accents, colored workflow icons and featured pricing styling.
- Shared authentication, account portal, check-in and focus colors. Disabled/error states and existing reduced-motion behavior remain intact; forced-colors retains a readable heading and panel border.
- Existing sections, fifteen scenes, icons, articles, translations and metadata are retained. No TypeScript/business logic, provider gates, tariffs, credits, authentication or payment code changed.

Implementation: `seedream-theme.css` contains semantic palette/gradient tokens, `seedream-aurora.css` contains the approved visual layer, and `globals.css` imports it after the existing brand layer. No new JavaScript, external font or image dependencies.

## Acceptance

- Isolated production build and 170 public-page prerender passed.
- TypeScript `tsc --noEmit` passed.
- Browser regression: English desktop 1440px, English tablet 768px, Chinese mobile 390px, in dark/light combinations. Home, creative-choice popup, 15 scene handoffs, login, registration, pricing, blog and 12 bilingual article routes passed with no page errors or paid requests.
- Package/credit amounts preserved; switching between monthly subscriptions and one-time packs, and the local checkout summary, passed.
- 170 rendered pages and 10 discovery documents passed public-brand checks. All 170 canonical/hreflang/indexability comparisons unchanged.
- Primary gradient text contrast minimum: 5.17:1. Feature-button hover contrast: 6.71:1, 7.16:1 and 6.32:1. Light/dark popup and input contrast passed.
- Actual built desktop/mobile dark/light screenshots compared with the approved previews. Numeric image differences are recorded locally, alongside the visual review; dynamic text/rendering can differ. No claim of pixel-perfect reproduction is made.
- Only the three reviewed theme source hashes were refreshed in the homepage baseline. Existing section, copy, asset, pricing, model and business-source hashes were preserved.

Local evidence: `.artifacts/seedream-aurora-release/`, including `review/`, `screenshots/`, `preview-comparison.json`, `color-acceptance.json` and `public-brand-audit.json`.

Concurrent Yandex verification work in `public/yandex_2e5642836e53f78b.html`, `public/_redirects` and `scripts/prerender-public.mjs` is preserved in the workspace and not staged by this task. The reviewed theme artifact retains the previous redirect/header behavior and excludes the new verification file. This theme task does not publish new ownership verification or change external account access.
