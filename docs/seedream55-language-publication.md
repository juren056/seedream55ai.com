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

## Production acceptance

Application source: `e0b14a3db8998f11adb062aeef52648364c9c168`. Cloudflare version: `6953db25-af88-41e9-892b-3aa4e4408043`. The production API version header is `e0b14a3db899`.

Online verification passed eighty temporary language redirects and the desktop/mobile English/Chinese language menus, stale-cookie fallback, query/fragment retention and sitemap language checks. The online pricing cached-config regression passed in English and Chinese without JavaScript errors. Ten current pages, ten discovery documents, legacy 410 policy, anonymous generation/payment/admin guards, WWW redirects and fifty-nine image/icon hashes passed the release HTTP checks. No actual paid generation or payment was submitted.

Original Worker version is unchanged at `24f9d8b3-ed60-4482-87b0-fe7141246b54`; secret names are unchanged. No database migration, account update, provider change or secret rotation was performed. All thirty-five business-source hashes remain unchanged.

| 级别 | 位置                        | 问题                         | 修复建议 |
| ---- | --------------------------- | ---------------------------- | -------- |
| 通过 | 11 个修改文件，源码与暂存区 | 安全扫描及人工差异复核无发现 | 无需修复 |

Online evidence: `.artifacts/two-locales/online/locale-report.json`, `online/language-menu-en-1440.png`, `online/language-menu-zh-390.png`, `online-http.log` and `pricing-hydration-online.log`. This final documentation update records acceptance only; it does not change the deployed application.
