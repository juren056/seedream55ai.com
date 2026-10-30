# Japanese publication — 2026-10-30

Owner requested a Japanese version. Add `ja` under `/ja`; preserve English and Simplified Chinese, keep the other fifteen archived locales paused, and deploy only Seedream resources after acceptance.

- Reuse retained Japanese UI translations; refresh core homepage/generator/checkout/offer/rewards/prompt-library copy from current facts and fill all catalog keys with safe existing fallbacks. Original prompt templates and technical model/product names remain unchanged where appropriate.
- Add six Japanese legal/information pages and six Japanese Seedream guides. Source English/Chinese wording and article metadata remain unchanged.
- Publish sixteen reviewed Japanese core URLs in sitemap and hreflang. Japanese variants of untranslated historical articles and English-only tools remain noindex with the existing canonical fallback. Do not advertise untranslated content as Japanese search landing pages.
- Locale menus expose English, 简体中文 and 日本語. APIs remain unprefixed. Japanese auth callback loops are rejected alongside existing English/Chinese loops.
- Add Japanese private paths to robots. Prerender 255 public locale pages; index only the reviewed subset.
- SEO verification retains the original 120 EN/ZH records. The explicit `--added-locale ja` exception validates the exact Japanese sitemap set and excludes only its new hreflang/footer choice/robots rules when comparing original pages. It does not allow original copy, titles, canonicals, headings or links to change.

Acceptance: locale completeness/placeholders, safe archived routes, auth navigation, full CF build, TypeScript, EN/ZH SEO preservation, Japanese canonical/hreflang/schema/noindex, menus retaining query/fragment, EN/ZH/JA responsive screenshots, pricing/catalog parity and security scan. No real generation, registration or purchase required; no DB migration.

## Acceptance

- Final low-memory `pnpm cf:build` passed with 255 prerendered public pages. TypeScript, three-locale key/placeholder validation, safe archived-locale redirects and Japanese auth-loop checks passed.
- All 85 Japanese prerendered HTML pages were inspected: exactly 16 reviewed core pages are indexable with self canonicals and en/zh-Hans/ja/x-default alternates; 69 untranslated variants remain noindex and canonicalize to their existing source language.
- The original 120 EN/ZH SEO records, headings, readable content and internal links passed comparison with only the explicitly validated Japanese locale addition. Startup resource budgets passed.
- Chromium browser checks passed at 360/390/768/1440, dark/light: Japanese home, pricing, sign-in/up, guest checkout, a guide and contact; all four pricing tabs; model search and prompt fill; actual ja→en→zh→ja footer switching with query, fragment and generator draft preserved; exactly three choices in mobile/desktop language menus. No page errors or API mutations.
- Japanese price descriptions were reviewed against the current catalog, including Mini Pack, 450/1,200-credit packs and the real 24-hour membership offer. Historical 12-hour/35%/45% marketing copy was removed from the Japanese active catalog. Provider configuration, prices, grants and payments remain untouched.
- Preview evidence is under `.artifacts/japanese/local/`; static metadata evidence is `metadata.json`. Production checks are recorded after deployment. No real signup, generation or payment was submitted. Physical devices and third-party payment iframe language were not tested.
