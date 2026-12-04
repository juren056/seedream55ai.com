# Conservative SEO and prompt work — verification

## Scope

Executed the plan preceding the new-model-page discussion in the supplied ChatGPT conversation. Nano Banana 3 / GPT Image 2.6 pages are excluded. Existing titles, H1s, descriptions, canonical URLs, robots metadata and hreflang remain unchanged. Homepage composition, popup/retention rules, pricing, credit rules and provider routing remain unchanged.

One English Christmas page, 12 editable researched prompts, related internal links, existing free/cost guidance and public Seedream 5.5 examples were added. Prompt research and image provenance are in `seo-20261203-prompt-research.md`. These are suggested prompts, not claims of 12 locally measured outputs. No paid generation was performed. Two verified public model images are used; complete original-input/output pairs for all templates were not available and have not been fabricated.

## Current analytics baseline

- GA4 property **560719842**, stream **16201078633**, measurement ID **G-JPNV5JYJD7**. Reporting timezone **China / GMT+08:00**; report currency **CNY**. Neither was changed.
- Internal Traffic exclusion filter exists in **Testing** mode. It remains in Testing while classification is observed; historical traffic is not retroactively removed. Existing admin/QA session classification is retained.
- Unwanted referrals were empty. Added only `accounts.google.com` and `checkout.stripe.com`; GTM **version 2** published 2026-12-03 00:34 China time, with only this setting changed. Google Search is not excluded.
- GSC 28-day UI interval **2026-11-03 through 2026-11-30**: **15 clicks, 340 impressions, 4.4% CTR, average position 27.4**. Homepage 8 clicks; `/free` 2; `/prompts`, `/zh/pricing`, `/brand-kit`, a Chinese poster article and `/zh/free` 1 each. Search clicks are not GA4 sessions; do not compare them as identical metrics.
- GSC indexing report last updated **2026-11-27**: 183 indexed, 402 excluded. Reasons: noindex 80, redirects 98, alternate canonical 27, robots 10, 404 6, discovered/not indexed 165, crawled/not indexed 15, different Google canonical 1. These are report counts, not proof that every exclusion is a defect. Existing access/index policies were not broadly removed.
- D1 read-only aggregate for order-created timestamps **2026-11-03 00:00 UTC to 2026-12-01 00:00 UTC**, excluding deleted orders: owner-test cohort 2 paid orders / USD 23.08; remaining cohort 1 paid order / **USD 9.50**, plus 6 created orders. Known owner identities and explicit provider test-mode records are separated. This UTC interval is not identical to the GA4 China-time interval; it demonstrates that GA4 zero revenue did not establish zero paid orders. No rows were written.
- Bing currently opens a signed-out screen. Historical Bing figures from the supplied analysis have not been presented as newly verified figures.

## Implementation validation

- `pnpm typecheck`: passed.
- Existing `pnpm test:analytics` and `scripts/tests/seo-observation.test.ts`: passed. Covers actual recorded payment amount, known test exclusions, pending/failed payments, browser deduplication, private-field exclusion, canceled vs failed terminal events and 12 template handoffs.
- `pnpm cf:build`: passed; original homepage baseline and breadcrumb policy passed. Existing chunk-size and deprecated `inputValidator` warnings remain.
- `node scripts/verify-seo-plan-preservation.mjs`: all **422 prior built HTML files** retain title/H1/description/canonical/robots/hreflang exactly; new English page has one H1 and self-canonical, appears once in sitemap, and has no invented translated alternates.
- Built SSR checks: English Christmas URL 200; `/zh`, `/ja`, `/es` versions redirect 302 to the single English URL. Anonymous purchase-observation request returns no purchase with private/no-store caching.
- Ego browser: all 12 template buttons populate actual generator prompt, Seedream 5.5, correct text/edit mode, aspect ratio, 1K and one output. No generation/payment POST occurs. Pet filter yields three templates; All restores 12; copy shows confirmation.
- New page reviewed in light/dark, 390/768/1440 widths; no horizontal overflow. Existing free guidance checked in four languages on 390 and 1440 widths. All three example pages checked in four languages at mobile width.
- Initial static-preview errors were caused by missing `_serverFn` content handlers in the local preview server. They were resolved by serving the built read-only handler; production source did not need a workaround. Subsequent localized page assertions passed.
- Security scan: zero HIGH findings; two pre-existing MEDIUM large audit-PNG warnings. No commit, migration, provider credential change or paid test order.

## Measurement limits and follow-up

## Production release

Deployed to `seedream55ai-com` / `seedream55ai.com` on 2026-12-03 (Asia/Shanghai), release `9e189159bbc3`, Cloudflare version `7fdceeb5-63a9-46ad-b457-12ac4160501f`. Deployment reported 21 IndexNow submissions accepted with HTTP 200; acceptance does not mean indexing.

Production GET checks passed for the homepage, pricing, all four free pages, new Christmas page, sitemap, robots, both new images and anonymous private/no-store payment-observation endpoint. Sampled existing metadata matches the recorded baseline. Browser confirmed all 12 template controls, a successful prompt handoff into the generator and the loaded model example. No generation or payment was submitted. Evidence: `.artifacts/seo-plan-20261202/production-results.json` and `production-browser-results.json`.

## Remaining measurement limits

Purchase browser observation uses the signed-in user's server-recorded paid order and actual paid amount; it cannot measure customers who never return or block analytics. It does not backfill historical GA4 revenue. Terminal event deduplication is per browser storage, not a distributed task ledger. Use `generation_outcome` as the canonical outcome metric; diagnostic failure events must not be added to it.

After collection resumes, inspect test-filter dimensions and real purchase events before activating permanent internal-traffic exclusion. Review complete 7/14/28-day windows for original landing pages, seasonal templates, completed generations and purchases; future SEO gains and those future checks cannot be claimed now.
