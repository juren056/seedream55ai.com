# Site breadcrumbs — 2026-11-29

Owner request: complete breadcrumbs across the site, localize English / Simplified Chinese / Japanese / Spanish, verify mobile and desktop, then deploy.

## Implementation

- Added a shared semantic navigation component and locale adapter. Ancestors are real locale-aware links, the current page is an unlinked `aria-current="page"` label, and separators are hidden from assistive technology.
- Public long titles wrap inside the available width. Compact account/admin header trails scroll horizontally without widening the page. Ancestor links have 40px target height and visible keyboard focus.
- Covered article, blog, prompt category, tool, model, comparison/release, legal/static, pricing, checkout, authentication, account/admin shells, shared project and error page families. Homepages intentionally have no redundant breadcrumb; API/document endpoints and redirect-only routes are not page trails.
- Visible public trails generate matching localized BreadcrumbList JSON-LD. Removed the conflicting automatic two-item schema from seoHead. Auth/account/admin/checkout/share/error surfaces do not publish breadcrumb schema.
- Added scripts/check-breadcrumbs.mjs to build/prebuilt deployment gates: coverage, localized landmarks, current-page semantics, ancestor destinations, locale consistency, matching schema names/positions/URLs, and duplicate prevention.

## Scope safeguards

No changes to pricing, checkout logic, authentication, email, payment providers, generation, database, popup triggers, rewards or retention rules. Homepage composition/copy/artwork and related-workflow links are preserved. Reviewed baseline hashes change only for the auth shell and root error states where breadcrumbs were inserted.

## Acceptance

- Full-project TypeScript check and `pnpm cf:build` passed, including approved source/copy/artwork baseline checks.
- Release HTML: 420 URLs / four locales; 416 inner pages each have exactly one complete trail, four homepages have none. Ancestor destinations, locale prefixes, current-page semantics and public JSON-LD match.
- Compared all 420 pages against the previous release: titles, descriptions, canonical, hreflang, H1 and non-breadcrumb JSON-LD unchanged. All four homepages retain their text/images; sitemap and robots unchanged.
- Browser: 320 scenes (20 page families × four locales × 320/390/768/1440px), including auth/checkout/account-status. Keyboard focus, wrapping, real links, target height and overflow checked.
- Additional checks: 24 auth/account-status SSR pages, 32 light/dark/long-label/schema-escaping fixtures, and 32 account-header layouts using the real compiled release CSS, with and without account tabs. Account/admin private payloads were not accessed; shared shell layout was exercised through fixtures.
- Caught and repaired two regressions before release: router ancestor links automatically marked current; account header flex wrapping moved navigation/notification controls to separate lines. Ancestors now use exact matching; compact trails have a constrained flexible basis and horizontal scrolling.
- Startup JavaScript gzip delta is about 1.6–2.2 KiB on the measured pages. Existing larger bundle budgets predate this change.
- Security scan: zero HIGH findings; two existing MEDIUM findings are oversized `.taste-skill/ui-audit-20261120` PNGs outside release assets. No commit was created.

Evidence: `.artifacts/site-breadcrumbs-20261129/release-acceptance.json` and adjacent logs/screenshots.

## Release and live verification

Deployed to https://seedream55ai.com with Worker version `3771922d-5bb6-4638-b583-49d865a64956` on 2026-11-29 (Asia/Shanghai). Existing Worker/domain/D1/R2 identity checks passed; no migrations, secrets or access-rule changes.

All 420 live public URLs returned HTTP 200 and matched expected localized trails/current markers. Another 72 live browser scenes passed (nine route families × four locales × phone/desktop), including actual parent-link navigation. Public configuration API returned HTTP 200 / business code 0 through a real browser same-origin request. A standalone urllib API probe returned 403; this was retained in the probe log and verified separately in the actual browser, without weakening access rules.
