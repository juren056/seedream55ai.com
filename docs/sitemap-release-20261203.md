# Sitemap publication — 2026-12-03

Requested scope: update sitemap and deploy, preserving existing SEO and product
behavior.

## Findings and repair

The published sitemap already included the free-tools directory and all 13 tools
in four languages. Official sitemap discovery reported 462 unique URLs, valid
XML, no malformed/cross-host/duplicate entries, and a valid robots.txt declaration.
Comparison against the prior immutable release found no missing indexable HTML
pages and no noindex pages or invalid language alternates in the sitemap.

The Spanish serializer incorrectly forced every lastmod to 2026-11-26, including
tools published on 2026-12-03. Spanish publication now acts as a date floor and
preserves newer editorial dates. `/tools` records its substantive 2026-12-03 free
tool discovery-link update. Untouched page dates are not reset to deployment time.

Updated freshness tests cover newer Spanish edits, older Spanish publication,
other locales, unchanged paths and later timestamp preservation. Existing test
expectations were brought up to the already-recorded historical page revisions.

## Verification

- `pnpm exec tsx scripts/verify-sitemap-freshness.ts`: passed.
- Sitemap discovery and built page coverage: passed.
- Full live URL check: 462/462 returned 200, matching canonical, no noindex.
- Production build, TypeScript, security and homepage/breadcrumb checks passed.
  Security findings are limited to two pre-existing large audit PNG warnings.
- Release XML differs only in 19 lastmod values (14 Spanish free-tool pages,
  Spanish prompt directory and four tool-directory locales). URL list and all
  other XML fields are unchanged; 480 HTML files retain core SEO metadata.
- Published release `1b7354e9819a`, Worker version
  `a1fdaccc-da00-4804-ac4a-c9543b4a989e`; rollback reference is previous version
  `dd2dbcc2-8707-45c1-9d84-9551762a71af`.
- Public sitemap returned 200/application+xml and exactly matched the validated
  build; robots.txt declaration is intact. Post-deploy sitemap discovery passed.
- Existing IndexNow hook submitted zero pages because page content did not change.
  No new GSC submission or indexing outcome is claimed by this sitemap-only task.

Artifacts: `.artifacts/sitemap-release-*`, `.artifacts/sitemap-live-pages-*`.
