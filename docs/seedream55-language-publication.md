# Seedream language publication — 2026-10-26

The owner requests publishing English and Chinese only, leaving other languages offline for now. Chinese in this release is Simplified Chinese (`zh`). This change is authorized for automatic deployment to the existing independent Seedream resources.

## Publication contract

- Compiler/runtime locales: `en`, `zh`; English stays unprefixed and Chinese stays under `/zh`.
- All language menus, including the header, mobile navigation, footer and account controls, use that runtime locale list.
- Sixteen other translation source files remain unchanged. They are not compiled into the released translations and their 1,248 prerendered pages leave the release. The resulting public artifact contains 170 content pages plus language-neutral verification/discovery files and assets.
- Paused language URLs temporarily redirect to the same English path. Traditional Chinese URLs temporarily redirect to the corresponding Simplified Chinese path. GET/HEAD use 302; other methods use 307 to preserve request semantics. Query parameters are retained and redirects use `Cache-Control: no-store`. Targets are same-origin paths, never user-supplied hosts.
- Existing retired-brand URLs keep their 410 response before the locale redirect policy. Active unprefixed API URLs remain unchanged.
- No permanent language removal or translation deletion is intended. To re-enable a language, update compiler locales, localized URL patterns, archived-locale policy and prerender paths together after reviewing that translation.

## Local acceptance

Production build and type checking passed. Locale publication, authentication navigation, credit ledger, prepaid membership, agent discovery and scoped i18n checks passed. The locale source test verifies all sixteen archived catalogs remain available.

The rendered public audit matched the exact 170-page publication list, found no old brand promotion and confirmed unchanged canonical, hreflang and robots metadata against the preceding Seedream release. Ten discovery documents passed; sitemap hreflang remains `en`, `zh-Hans`, `x-default`.

Browser acceptance passed eighty paused-language URL cases, safe redirect targets and method preservation. English/Chinese switching passed on 1440px desktop and 390px mobile, retaining query parameters and fragments. Stale Russian and Traditional Chinese locale cookies safely resolved to the published English page; no JavaScript errors occurred. Mobile language selection was checked inside the navigation drawer. The existing four-theme/viewport homepage, auth, pricing and article review and immediate-config pricing hydration regression also passed without paid submissions.

Evidence is under `.artifacts/two-locales/`: build/prerender/typecheck logs, `rendered-brand-audit.json`, `locale-local.log`, `local/locale-report.json`, `local/language-menu-*.png`, `local/report.json` and cached-config regression logs. No price, credit, authentication, provider or payment business source changes are included.

## Deployment boundary

Only Worker `seedream55ai-com`, domain `seedream55ai.com`, D1 `seedream55ai-db` and R2 `seedream55ai-uploads` may be deployed. Do not change the original Nano Banana Worker, credentials, administrator roles or database schema. Apply no migration and rotate no secrets for this release.

Production receipts are recorded after online verification.
