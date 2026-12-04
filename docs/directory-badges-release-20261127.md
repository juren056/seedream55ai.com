# Directory links and combined release — 2026-11-27

Owner supplied AI Tool Center text link and Acid Tools badge markup, then explicitly requested deployment. Add https://aitoolcenter.com/ with its supplied title and text, plus Acid Tools product link and 175×54 original badge (fetched/decoded), rendered at 15px height. Existing LaunchBuff and StartupTrusted links remain. Group now uses 384px width including gaps, wrapping on narrow screens. Drift distance follows group width; hover/focus pause and reduced motion preserved. All links have 44px minimum target height.

Four widths (320/390/768/1440) passed: four links, proportional 15px badges, 44px targets, exact new hrefs, loaded Acid asset, no overflow and focus pause. Only footer block and badge chrome CSS baseline hashes refreshed for this request. No platform submission or verification is performed.

The release also includes the already validated mobile floating CTA and pricing-card redesign documented in mobile-create-cta-20261127.md and pricing-cards-redesign-20261127.md. Artifacts are in .artifacts/directory-badges-20261127/. Build/security/release evidence pending.

## Release completed

pnpm cf:build passed with 420 static pages and source/built homepage baseline gates. 420-page SEO comparison passed; sitemap bytes unchanged. Security scan: zero HIGH, two existing large audit screenshot MEDIUM warnings; no commit made.

Deployed approved Seedream worker/domain using cf:deploy --prebuilt. Version d1618a8d-111b-408b-bc48-d7d7f6f95e6e. Four live homepages returned 200 and include four directory links with exact new destinations and image source plus current pricing-card markup. Published CSS includes new pricing actions, mobile floating CTA label and badge text styles; public config/sitemap/robots checks passed. Existing default share image retained. No database migration or paid provider action. Live evidence: live-results.json. No external directory verification button was clicked.
