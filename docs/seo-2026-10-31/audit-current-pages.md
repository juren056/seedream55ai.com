# Public-route audit — 2026-10-31

Baseline source: live sitemap, robots and raw HTML fetched without login. [Full 136-URL inventory](audit-current-pages.csv) records HTTP status, language, title, description, canonical, robots, H1, internal link count, schema types and review flags. Evidence HTML and API snapshots remain in ignored `.artifacts/seo-20261031/`; no private account data was crawled.

## Findings

| Priority | Finding                                                    | Evidence / action                                                                                                                                                                                                                                                  |
| -------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| P0       | Five core prompt categories contain little useful content  | Approximately one initial brief per page. Upgrade the existing URLs, with six differentiated SSR briefs and working safe handoffs each.                                                                                                                            |
| P0       | HTTP apex and HTTPS www permanently canonicalize correctly | Apex HTTP is 301 → HTTPS apex; HTTPS www is 301 → HTTPS apex. Path/query checks passed. HTTP www currently takes two 301 hops. Zone API read returned 403; no unauthorized rule was changed. One-hop consolidation remains **[NEEDS VERIFICATION]** in Cloudflare. |
| P0       | Existing model brand and actual provider differ            | Repository and public model payload confirm existing mapping. Latest owner instruction explicitly preserves it; do not report it as fixed.                                                                                                                         |
| P1       | Other three English prompt categories remain short         | `/prompts/ui`, `/prompts/illustration`, `/prompts/photography`: retain URLs, do not create thin substitutes or delete them. Outside the five requested priority collections.                                                                                       |
| P1       | Article cover over-delivery on mobile                      | Lighthouse identified the model-guide image as LCP and image savings. Reuse existing 384/640/full-width variants with sizes and eager priority.                                                                                                                    |
| P1       | Directory intent is dispersed                              | Prioritize existing Seedream/image workflows and add direct category links; preserve video/other functions and searchable filters.                                                                                                                                 |

All 136 baseline sitemap URLs returned 200, a self canonical and one H1. No duplicate title, description, H1 string or canonical was found in that set. A low word count is an intent-review flag, not proof that a functional tool page is low quality. Source HTML contains Article/WebPage and BreadcrumbList records; application and website schema require rendered confirmation in the QA run. No ratings or fabricated test data are added.

## International scope

Keep English, Simplified Chinese and Japanese active. Japanese indexability remains limited to the sixteen reviewed core URLs; untranslated variants remain noindex and are not new Japanese hreflang targets. Five upgraded category pages retain their existing English-only indexability. No new empty translation or alternate URL is advertised. The sitemap stays at 136 URLs.

## Real Search Console baseline

Read/exported the domain property on 2026-10-31. Both “28 days” and “3 months” currently contain only the short 2026-10-24–28 window: **2 clicks, 55 impressions, 3.6% CTR, average position 27.7**. Search Console totals and page/query rows are not additive equivalents because of privacy and aggregation. Exports are private under `.artifacts/seo-20261031/gsc/{28days,3months}`.

- Query examples with impressions but no clicks: `seedream 4.5` (2), `seedream 5.0 flash` (2), `seedream api` (1). This is too little evidence to infer demand, a stable ranking or poor snippet performance.
- Page examples with impressions but no clicks: `/guide` (15), `/prompts` (11), `/api` (9), `/editor` (9), `/free` (8).
- Clicked pages ranking 5–20: no robust candidate in this export. Do not invent a prioritization signal.
- Crawled/discovered but not indexed: GSC Page Indexing says “processing data, return in about a day”; **[NEEDS VERIFICATION]**, not an inferred indexed count.
- Potential intent overlap: `/editor` = reference-edit briefing/workbench; `/ai-image-editor` = operational tool. `/prompts/chinese` = templates; bilingual poster article = process tutorial. Preserve their existing URLs and clarify links; no speculative 301 merge.
- GSC still reports an HTTP root row from the short historical window although current HTTP requests permanently redirect. That does not by itself demonstrate a current redirect defect.

## Follow-up windows

Compare comparable Query/Page/device/country exports on **2026-11-07, 2026-11-14 and 2026-11-28**, then pair them with prompt apply → signup → accepted generation → successful generation → product purchase. These are review dates, not newly scheduled automations. Split new Japanese pages from unchanged English/Chinese pages. Use GSC URL Inspection and Page Indexing for indexing conclusions. Do not use `site:` counts.

API cost/margin and paid conversion remain **[NEEDS VERIFICATION]** from sufficient first-party billing/funnel data. No paid tasks or purchases are created merely to obtain SEO examples. Do not draw a negative conclusion from this tiny sample.
