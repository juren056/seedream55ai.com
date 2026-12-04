# Indexing optimization — 2026-11-26

## Evidence and scope

GSC's aggregate report was last updated November 16: 102 indexed and 291 excluded. Individual URL inspection is newer: the homepage is indexed (November 23 crawl), and `/blog/image-export-resolution` is already indexed (November 17 crawl), although the aggregate exclusion examples still show the article. A live URL test establishes present crawl/index eligibility, not actual inclusion or Google's eventual canonical selection.

Three inspected duplicate examples selected another domain: `/zh/pixel-art-generator` and `/remove-matcha-filter` selected equivalent URLs on nanobanana21pro.com (November 4 and November 1 crawls); `/ja/terms-of-service` selected gpt-image-2-6.com (November 3 crawl). Current self-canonicals were correct. The first two main texts were still substantially shared with the other domain. Current Japanese terms already contain independently updated operating, credit and subscription details.

## Implementation

- Rewrote Chinese pixel-tool copy around actual grid, sampling, palette and local conversion decisions, distinguishing these from AI generation.
- Rewrote English green-cast correction copy with concrete skin/neutral/real-green checks and realistic restoration limits.
- Added a four-language export-sizing example using an actual 960×640 existing asset, clearly distinguishing proposed target dimensions from measured AI output. Added 16 locale-correct contextual tool links and an additional Spanish guide link.
- Corrected Spanish crop terminology and Japanese crop heading. Updated lastmod only for the three materially changed page paths.
- Performance review caught a first-viewport example image marked lazy; changed that image to eager loading with high fetch priority before the release rebuild.

No homepage composition, popup/retention, billing, auth, credit, generation or database behavior was changed by this pass. Existing unrelated worktree changes were preserved.

## Skills and validation

Applied seo-google, seo-sitemap, seo-hreflang, seo-content, webapp-testing and repository launch-audit, security-scan and deploy-cloudflare workflows. Existing explicit owner authorization covers publishing after successful checks.

Evidence is under `.artifacts/indexing-20261126/`. Initial checks passed: TypeScript, publication coverage (105 pages × four languages), localization naturalness, 404 sitemap canonical/indexability/reciprocal-hreflang entries, and 360 browser combinations (15 routes × four languages × three widths × two themes). Security scan reported zero high findings and two pre-existing oversized audit PNG warnings.

The first release candidate was withheld after Lighthouse simulated desktop LCP reported approximately 4.25 seconds versus 0.84 seconds for the prior release. Its first-viewport image was lazy, so that discoverability issue was corrected. The final candidate still reports 4.25 seconds simulated LCP, despite the same trace recording 0.84 seconds observed LCP, an 83 ms image download completion, and all three image-discovery checks passing. This is a simulation/trace discrepancy, not evidence that an observed 4.25-second delay was fixed.

A controlled follow-up used Lighthouse's actual DevTools throttling mode for both versions, sequentially on the same machine: baseline desktop performance 94, LCP 828 ms, TBT 174 ms; final candidate performance 95, LCP 1135 ms, TBT 66 ms. CLS was 0.00062 for both. The candidate meets the desktop LCP threshold in this actual-throttling check, although its LCP is 306 ms slower than the baseline. Mobile simulated LCP remains about 3.93 seconds versus 3.92 seconds baseline, with zero CLS; this existing mobile limitation is not claimed solved. These are local lab results, not production CrUX field data.

Final `pnpm cf:build` succeeded with 420 prerendered public pages and the unchanged approved homepage baseline. The final output passed all 404 sitemap canonical/indexability/hreflang checks and four localized example/link checks.

## Search Console submissions

`/es/tools` and `/ja/terms-of-service` passed live tests and received confirmed priority-crawl queue receipts on November 26. The two changed tool pages subsequently passed post-deployment live tests and also received confirmed priority-crawl queue receipts. Do not resubmit those URLs merely to increase priority. These requests do not guarantee indexing or a deadline.

## Release status

Final candidate passed all 360 browser cases before release. Deployed with `pnpm cf:deploy --prebuilt` to the approved `seedream55ai-com` Worker and `seedream55ai.com` domain. Version: `df21e10d-27fd-4b2a-861e-d5ea24cb68fd`. No migrations or credential changes.

Post-deployment checks confirm revised tool copy, all four language examples, eager/high-priority example images, 16 contextual links, 404 sitemap URLs and selective November 26 lastmod dates. The deploy hook additionally submitted 12 changed URLs through the existing IndexNow flow, all HTTP 200; this is separate from Google indexing.

All 420 live localized URLs passed HTTP status, language, canonical and H1 checks. The updated `/remove-matcha-filter` passed GSC live testing at 19:32, and `/zh/pixel-art-generator` passed at 19:34. Both received confirmed “added to priority crawl queue” receipts. Actual index inclusion and canonical reassessment remain pending Google recrawling.
