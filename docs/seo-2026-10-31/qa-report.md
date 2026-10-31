# QA report — 2026-10-31

Scope follows the task documents and the owner's later exclusion of model identity/status changes. This report distinguishes real HTTP/browser checks, local UI fixtures and unperformed paid operations.

## Passed before publication

- Final isolated `pnpm cf:build`: 255 static public locale pages, sitemap, robots and eight agent documents; homepage source/copy/image baseline passed. First retry encountered Windows EBUSY while the earlier preview held the output; the preview was stopped and the final build completed. No failure was reported as a pass.
- `node --max-old-space-size=1792 node_modules/typescript/bin/tsc --noEmit`: final exit 0. An earlier invocation before Paraglide compilation had stale generated-message/type errors; the final build regenerated those artifacts and the check passed.
- `pnpm exec tsx scripts/verify-seo-collections.ts`: all thirty known case IDs prepare the intended prompt, Pro model, operation, supported canvas, single output and exact documented reference or an empty own-photo input. Unknown IDs are rejected; original alias endpoints/credits remain equal to their prior registry contract.
- `pnpm test:models`, `test:analytics`, `test:auth-navigation`, `test:prepaid`, `test:welcome-offer`, `test:agent-discovery`, `test:homepage-showcase`, `test:brand`, and `pnpm exec tsx scripts/verify-locale-publication.ts`: passed.
- `pnpm test:public-creative`: passed after correcting a stale assertion that checked the homepage against the old generic example registry. The test now verifies all four actual homepage preview prompts and their existing image files, while retaining model/tool/route/icon checks. Application model status was not changed to satisfy the test.
- Responsive Chromium at 360/390/768/1440: five collections, English/Chinese/Japanese home, pricing, sign-in, directories and supporting articles; no horizontal page overflow or page errors. At 390, all thirty visible Copy/Use actions were exercised with exact prompt equality and reference presence. No generation/payment API mutation occurred.
- Final 390/1440 recheck: compact introduction, six SSR cards each, unchanged default Seedream 5.5 label, root WebSite + SoftwareApplication schema, and responsive article cover. Phone cover loads the existing 384px resource; desktop retains the full image. Actual stylesheet/theme tokens are reused.
- Local availability-failure fixture: the unchanged error explanation appears and preparation remains accessible; no provider call was submitted. The first assertion matched the same existing message in both form and preview; the locator was made unambiguous and the fixture passed.
- SEO comparison of all original 136 sitemap URLs: same URL set, canonical, robots and hreflang; unchanged title/description/H1 outside the five authorized category pages; visible changes confined to the documented content/link scopes. The existing homepage readable text and machine-readable identity documents are unchanged.
- All 85 Japanese built HTML pages checked: exactly sixteen indexable core URLs and sixty-nine noindex fallbacks; no added untranslated hreflang target.
- 242 internal link targets checked against the final preview: 240 returned 200, `/zh/` and `/ja/` returned the existing 307 normalization to their 200 canonical routes. Seventeen external targets checked: twelve returned 200; AI-assistant handoff pages and Reddit produced access restrictions/network errors, not verified 404s. Do not delete those links on the basis of a blocked automated request.
- Startup JavaScript gzip budgets passed: homepage 449,756 → 460,168 bytes; model-guide article 534,715 → 546,193; Chinese prompt page 494,974 → 506,070. The small case-handoff data increase remains below existing budgets; this is not a claim that all unused-JS work is complete.
- Scoped Prettier checks/formatting and the deterministic worktree security scan passed. Manual review found no new SQL/command execution, untrusted HTML, secret exposure, arbitrary remote image URL, auth bypass or client-authoritative billing path. Staged scan is repeated before the release commit.

## Performance evidence and limits

Eight production navigation Lighthouse runs were attempted before publication: seven completed, while homepage desktop hit a DevTools protocol timeout. Mobile LCP was approximately 2.04s (home), 1.57s (prompts), 1.43s (product tool), and 4.10s (model-guide article). Those four runs measured CLS 0. Mobile TBT remained approximately 956–1,294ms and deserves further profiling; it is not INP. Desktop successful scores were 0.95–0.99.

The homepage desktop retry completed successfully: score 0.89, LCP 1.86s, CLS 0.0047, TBT 39ms. All eight baseline page/device combinations therefore have a completed run; the original failed attempt is retained.

The article-cover resource was identified as the article's LCP; its existing responsive variants are now used. Production follow-up measurements and the release receipt are saved under `.artifacts/seo-20261031/` after deployment. Single-run lab differences are not proof of a ranking or conversion improvement. Navigation Lighthouse cannot provide field INP; sufficient CrUX/GSC field samples are **[NEEDS VERIFICATION]**.

## Preserved and not claimed

- Model registry, labels, default, availability explanations, endpoint mapping, pricing amounts/credits and homepage composition are unchanged against the pre-task commit. No DB migration, credential write or Cloudflare zone mutation occurred.
- No real signup, paid image generation, Stripe/Alipay charge, subscription renewal or refund was submitted. Unit/service regressions and unchanged live catalog checks do not replace a real paid end-to-end test. Existing logged-in production behavior is **[NEEDS VERIFICATION]**; the browser extension detached before that additional check.
- HTTP apex and HTTPS www permanently reach the canonical host with paths/query intact. HTTP www still has two permanent hops. Cloudflare zone API read returned 403; one-hop consolidation remains unverified and is not claimed fixed.
- GSC indexing report is still processing. The 28-day and three-month exports contain only a short window and 2 clicks/55 impressions. No indexed count, search-volume estimate, conversion diagnosis, traffic uplift or guaranteed indexing is inferred.
- Status/release/comparison pages and native 5.5 relabeling are excluded by the owner's latest instruction. The matched-model comparison remains unpublished without reproducible results.

## Evidence

- Audit, mapping and implementation notes: sibling files in this directory.
- Initial complete responsive test: `.artifacts/seo-20261031/local/report.json` and `qa.log`.
- Final screenshots: `.artifacts/seo-20261031/final-local/390-poster.png`, `1440-poster.png`, article and home images; failure fixture is separately named.
- Full HTML snapshots, original model/product payloads, Lighthouse JSON and GSC CSV exports remain ignored local evidence, not public user/account data.
- Production release headers, unchanged model/product payloads, all 136 URLs and production screenshots were verified against the immutable release receipt.

## Final production acceptance

- Live application commit: `8f1d92c21920`; Cloudflare Worker version: `5da4c81c-31a1-41c1-ab22-95aee9036068`, Worker `seedream55ai-com`. The earlier content release was `182d525076af`. Report-only commits do not change the live application version.
- Production sitemap: all 136 URLs return 200. The downloaded live HTML passes the original URL/canonical/robots/hreflang and scoped metadata/body comparisons. Live models and product payloads match the original snapshots, excluding only the increasing offer server clock. No migration occurred.
- Live Chromium at 390/1440: five collections and selected EN/ZH/JA core pages pass layout, schema and default-model checks. No page errors or generation/payment mutations occurred. Screenshots are in `.artifacts/seo-20261031/production/`.
- Live quote exposure: zero events while offscreen, one when at least half the quote is visible, still one after repeat scrolling, two after changing to an allowed 16:9 setting and viewing the new quote. Existing guest batch restrictions remain intact.
- Live handoff on mobile: the documented poster reference loads and decodes; the subsequent own-photo brief clears that reference; a text-generation brief selects the correct operation. Exact prompt and Pro choice survive scrolling. No task is submitted.
- Final isolated production build, TypeScript and staged security checks passed after the quote visibility correction. This correction changes telemetry only.
- Full measurements, including slower repeat runs, are recorded in [performance-results.md](performance-results.md). Responsive cover delivery reduces image bytes but does not establish a consistent overall LCP improvement. Core Web Vitals are not accepted as fully green.

GSC follow-up: retain the existing 136-URL sitemap and review the five changed category URLs after the indexing report finishes processing. Suggested review dates are 2026-11-07, 2026-11-14 and 2026-11-28; these are recommendations, not scheduled automations or indexing guarantees.
