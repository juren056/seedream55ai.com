# Breadcrumb placement policy — 2026-11-29

Owner approved the page-type audit and its removal plan. Breadcrumbs describe content hierarchy, not checkout/authentication progress or application history.

## Scope

- Hide home, checkout, sign-in/up, password recovery/reset, email verification, invite redemption, standalone account status, pricing, about, contact and the three standalone policy pages.
- Hide admin/account/workspace routes and shared Studio projects. Remove breadcrumbs from root 404/error states regardless of the failed URL. Keep existing return/login/retry/home actions. Shared snapshots use a simple locale-aware brand/home link instead.
- Retain content hierarchy for tool/model introductions, blog/article pages, prompt directories/categories and guides. Public tool landing pages remain distinct from authenticated workspaces. The public `/api` documentation page retains its breadcrumb.
- Shared `breadcrumb-policy.json` drives rendering and the production HTML gate. A page that opts out must have neither a visible trail nor BreadcrumbList JSON-LD. Retained trails keep existing locale-aware ancestors, current-page semantics, keyboard targets and matching structured data.
- No payment, authentication, model/generation, pricing, retention or popup behavior changes. English/Chinese/Japanese/Spanish reuse existing alternative navigation; no new translated UI strings are necessary.

## Verification

Evidence is recorded in `.artifacts/breadcrumb-policy-20261129/`. Protected baseline source updates are limited to removal of breadcrumbs from the auth shell and root errors, as explicitly approved. Homepage composition, images and copy remain unchanged.

- Full TypeScript check and scoped security-scan passed (12 files, zero findings). The updated gate correctly rejects the old over-broad implementation.
- Production build passed: 388 public content pages retain complete trails; 32 home/transaction/flat pages have no visible breadcrumb or BreadcrumbList. All four locales retain correct links/current markers. All 420 pages match the prior release for non-breadcrumb body text, images, metadata, other schemas, analytics and sitemap/robots.
- Thirty-six additional four-language server-rendered auth/status/share/404 pages passed with no breadcrumb or corresponding schema.
- Compiled-browser acceptance passed 336 scenarios (21 page types × four locales × 320/390/768/1440px), return-to-pricing navigation and retained breadcrumb keyboard focus. Sixteen additional settled checkout/login captures passed with real public catalog/config fixtures, zero page errors and zero new checkouts.
- Bounded desktop/mobile visual inspection completed. Only read-only public state and controlled auth/share fixtures were used; no login submission, real order or payment.
- Deployed the verified prebuilt assets to the existing Seedream Worker/domain/D1/R2 identity. Version `7b07ac19-1d4d-49af-aac1-b499ac18de43`.
- Published-site acceptance passed 80 four-language phone/desktop scenes, including checkout return links and retained breadcrumb keyboard navigation. Zero page errors or new checkout requests. Live checkout/sign-in/tool screenshots are retained with the release evidence.
