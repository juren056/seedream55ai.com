# Seedream sitemap refresh — 2026-10-26

Scope: update only the independent Seedream sitemap and its substantive-change record. Preserve the current en/zh publication boundary, page content, canonical URLs, model availability, payments, credits and original site resources. The historical docs/sitemap-refresh.md describes an older source-site release and is not this deployment record.

## Findings and changes

- Production XML had 121 entries but 120 unique canonical URLs: English `/` was listed both as the homepage and as the Seedream 5.5 model path. Exclude the model-page root alias from static model entries; retain the homepage's English and Simplified Chinese entries and reciprocal alternates.
- The exact 120 unique URL set matches the current prerendered HTML's self-canonical, indexable pages. Preserve it; do not add login, private pages, retired brand URLs, other locales or unpublished model pages.
- Replace old NB evidence image references with the fifteen current original Seedream homepage scenario images. They are editorial illustrations already visible on the homepage, not proof of provider output. Keep their existing asset revision URLs; XML-escape attributes/text.
- Record 2026-10-26 only for pages substantively changed by reviewed Seedream brand/default-model/copy releases (4e68b29, e0b14a3, ab14c5f): public image tools, the model/tool directories, Seedream Pro, the Chinese prompt category and current public Seedream content pages. Keep article metadata, later dates and untouched dates; never use request/build time as a blanket lastmod.
- Production D1 has zero published article rows. The six current local Seedream guides therefore account for all published dynamic blog entries; no remote published article is omitted by static generation.

## Verification and deployment

Final pnpm build, 170-page prerender, TypeScript, freshness checks and security scan passed. XML acceptance confirms exactly 120 unique self-canonical/indexable URLs, only en/zh-Hans alternates, fifteen valid current homepage images and 64 justified lastmod corrections; unchanged page metadata and later editorial dates are preserved. The rendered-content audit confirms all 170 pages retain their canonical/hreflang/indexability. Production verification is recorded after release. Evidence directory: .artifacts/seedream-sitemap/. Deployment must use the guarded independent seedream55ai-com identity and the existing production settings. No credential, DNS, schema, pricing or production feature-flag change is authorized by this sitemap task. Search Console submission/indexing is not claimed by updating the XML.

## Production receipt

- Active source: 7afa5cfa275f; Cloudflare Worker version: 9f2d15f1-6a03-47d8-a3ba-b63722721805; domain: https://seedream55ai.com.
- Guarded cf:ci:build, Wrangler dry-run and cf:deploy completed successfully, using the reviewed prebuilt output and the independent Seedream identity.
- https://seedream55ai.com/sitemap.xml returns HTTP 200 and application/xml. Published XML is byte-identical to the reviewed build; it has 120 unique URLs and the intended en/zh-Hans alternate policy.
- All 120 production page URLs returned HTTP 200 without redirects, with matching self-canonical and no meta/header noindex. The XML contains no private, retired or archived-locale entry.
- The 64 recorded lastmod corrections and fifteen current homepage images passed local artifact validation. Page content, 170 canonical/hreflang/indexability records, existing provider/Stripe settings and credit prices are preserved.
- Evidence: .artifacts/seedream-sitemap/sitemap-validation.json, production-validation.json, production.xml and deploy.log. Search Console submission/indexing has not been performed or claimed.

## Subsequent GSC submission and GA4 acceptance — 2026-10-26

This section supersedes the earlier receipt's statement that GSC had not yet been submitted. The user explicitly authorized GSC submission and GA4 verification; no application code, production key, feature flag, price or database schema was changed.

- Correct verified Search Console resource: `sc-domain:seedream55ai.com`. Submitted `https://seedream55ai.com/sitemap.xml` through the signed-in Google UI. Google confirmed submission; the report shows **Success**, last read 2026-10-26, **120 discovered pages**, zero videos. Evidence: `.artifacts/seedream-search-analytics/gsc-submitted.png` and `gsc-sitemap-status.png`.
- URL inspection for `https://seedream55ai.com/` confirms **URL is on Google / Page is indexed** and HTTPS. Evidence: `gsc-home-indexed.png`. The site-wide indexing report still says it is processing and to check again in about one day. Discovered URLs are not a verified count of indexed URLs.
- One optional request to recrawl the changed homepage failed: Google could not connect to reCAPTCHA and returned an indexing-request error. No challenge was solved/bypassed and no repeated indexing requests were made. This does not reverse the successful sitemap submission or the observed existing homepage index status. Evidence: `gsc-recrawl-error.png` and `gsc-index-report-processing.png`.
- GA4 resource **seedream55ai.com**, property `560719842`, web stream `16201078633`, stream URL `https://seedream55ai.com`, measurement ID **G-JPNV5JYJD7**. The Google UI, production public config and loaded script all match the owner's screenshot. Enhanced measurement is enabled; Google confirms the stream has been receiving traffic. Evidence: `ga4-stream-verified.png`.
- Live anonymous browser verification: one Google tag loader, HTTP 200; homepage `page_view`, SPA pricing `page_view` and `pricing_view` sent to the correct ID, HTTP 204. Initialization/privacy/deduplication regression passed. Evidence: `ga4-network-verification.json`. Its raw browser report also records three `ERR_ABORTED` collect completions, while the corresponding captured event responses are HTTP 204; receiving evidence was independently checked in GA4 rather than relying only on that transport log.
- A single normal Chrome pricing visit explicitly marked `utm_source=release_acceptance&utm_medium=qa&utm_campaign=seedream_ga4_verification` subsequently appeared in the real-time report. The pricing title showed one view and total `page_view` increased from 1 to 2. Also observed existing `scroll`, `session_start` and `user_engagement` events. No fake purchase, revenue, signup or generation was emitted. Evidence: `ga4-realtime-verified.png`, `ga4-realtime-dom.txt` and `acceptance-summary.json`.
- No runtime change or redeployment was necessary: the existing GA4 integration already worked. Current application source remains `7afa5cfa275f`, Worker `9f2d15f1-6a03-47d8-a3ba-b63722721805`.
- Google decides crawling/indexing; this evidence verifies submission, discovery, the homepage's current index status and current Analytics reception. It does not guarantee that all 120 URLs will be indexed or rank. Official references: https://support.google.com/webmasters/answer/7451001 and https://support.google.com/analytics/answer/10201247 .
