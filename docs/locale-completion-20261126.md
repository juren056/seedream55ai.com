# Four-language public release — 2026-11-26

The owner requested complete coverage for the four active languages (English, Simplified Chinese, Japanese and Spanish), with deployment after validation. The 14 archived languages stay archived.

## Resulting coverage

The public prerender matrix contains 105 routes per language, 420 localized HTML documents. Each language has 101 sitemap entries; checkout and the three existing video routes remain excluded from indexing. Translated language variants use their own canonical URL and reciprocal en/zh-Hans/ja/es/x-default alternates.

## Implementation

- Completed the six Spanish editorial articles and six static/legal pages, with local metadata and preserved evidence/related links. Original reproducible example prompts remain explicitly marked as English.
- Completed Spanish model/tool/workflow copy and corrected draft terminology for prompts, text-to-image, credits, models and provider names.
- Added translations for all 30 prompt collection case titles, notes and review checklists in Chinese, Japanese and Spanish. Localized collection metadata, category names, evidence notices, actions and FAQs; kept original prompts, task identifiers, images, reference files and evidence URLs.
- Opened the existing Spanish publication gate and expanded Japanese/Spanish path lists to the full public route set. All launch routes now advertise the four translations. Added the previously Chinese-only how-to guide and English-only prompt collections to the other language editions.
- Fixed Spanish tool/model canonical declarations and translated checkout titles with localized canonical URLs. No checkout pricing, credits, coupon, subscription, provider or task execution behavior changed.
- Preserved homepage composition, artwork, popup timing/guards, retention rules and campaign behavior. The baseline refresh is limited to the reviewed guide metadata source and six existing Japanese pricing labels translated from English. Protected English/Chinese homepage copy is unchanged.

## Validation

Publication/source test checks full route parity, MDX availability, identical message keys, exact interpolation parameters and archived-language behavior. TypeScript and offer regression tests are recorded in `.artifacts/locale-completion-20261126/`.

The first static review rendered all 420 documents and 404 sitemap entries. It found Spanish tool/model canonicals pointing to English and one Chinese Pro paragraph; these were fixed. The review also caught a Spanish homepage hydration warning while source edits spanned the client/SSR build; the final release is built from fixed source and must pass the browser checks before deployment.

Final release build, HTML audit, browser and production evidence are appended after completion. No database migration or paid payment/generation test is part of this release.

## Final pre-deploy acceptance

The fixed-source Cloudflare build (`shipping-build.log`) and built homepage baseline gate passed. `audit-shipping.log` verifies 105 HTML documents and 101 sitemap URLs per language, reciprocal alternates, localized canonical URLs, one H1, language attributes and zero unreviewed English body fallbacks / Spanish CJK interface fallbacks. Original English prompts and official English source titles are explicitly retained as reproducible examples and citations.

`browser-shipping.log` passed 192 combinations: 12 representative routes × four locales × 390/1440 widths × light/dark. No runtime/hydration error or horizontal document overflow remained. Screenshots were reviewed for Spanish tool pages, articles and prompt collections. TypeScript, message interpolation/MDX/route parity, and welcome-offer regression checks passed. Security scanner reported zero HIGH and only the two pre-existing oversized screenshots. No commit or paid task/payment test was performed.

## Deployment and live acceptance

Deployed to https://seedream55ai.com with Cloudflare version `60492cb4-ee15-45a4-b6ce-871fa78694c0` on 2026-11-26. `live-pages.log` confirms all 420 localized URLs return HTTP 200 without language redirects, with correct language, canonical and one H1. `live-sitemap.json` confirms 101 entries per language, 404 total, with all five reciprocal alternates.

The additional 768px tablet run passed 96 cases. Together with the 192 mobile/desktop cases, 288 page/locale/viewport/theme combinations passed across 390/768/1440px. Four-locale real-public-API Black Friday checks passed; the payment regression passed 24 cases with all 17 loaded icons, three rows and the removed footer text still absent. The normal deployment indexing hook reported 380 submitted URLs accepted with HTTP 200; that is submission acceptance, not a claim of search-engine indexing.

All requested four-language completion and release work is complete. Evidence is under `.artifacts/locale-completion-20261126/`; core publication tests persist in `scripts/verify-locale-publication.ts`.
