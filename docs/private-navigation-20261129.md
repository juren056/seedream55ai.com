# Private workspace navigation — 2026-11-29

Owner request: remove administrative breadcrumbs and reconsider the appearance/placement of account breadcrumbs against strong product examples.

## Decision

The account workspace has flat destinations and an already selected sidebar item, content heading and (where appropriate) account tabs. Repeating Home → Account → Assets adds no useful parent action. Replace the chain with a restrained, single current-module label beside the sidebar toggle. Keep account tabs and notifications, and the existing sidebar Home link. On phones, retain the existing second row for account tabs. Long module names truncate without pushing notifications out of view; the full title remains available as text and a native title attribute.

Admin: remove the breadcrumb mount from its shared AppLayout while preserving the sidebar toggle, page headings, permissions and navigation.

References:

- Shopify, [Migrate Breadcrumbs from Polaris React](https://shopify.dev/docs/apps/build/app-home/migrate-from-polaris-react/breadcrumbs): a parent/back action belongs to the destination page's page header.
- Atlassian, [Page header usage](https://atlassian.design/components/page-header/usage): breadcrumbs are optional; page titles identify the page purpose.

This is an application-shell refinement. Public-site breadcrumbs and their SEO schema remain unchanged. No changes to authentication, membership, permissions, data, payments, popup triggers or retention.

## Validation

Evidence directory: `.artifacts/private-navigation-20261129/`.

- Actual AppLayout and BananaAccountShell fixtures passed 96 layouts: four languages × admin/assets/account-tabs × 320/390/768/1440px × light/dark. No breadcrumbs, document overflow, obscured notification or excessive header rows. Authentication/query providers were fixture-only mocks; production auth guards were not altered.
- Separate real-component interaction test passed mobile drawer opening/Escape closing and desktop sidebar collapse/expand. Interaction assertions wait for React state and the drawer transition to settle.
- Initial combined fixture attempts were interrupted or raced component transitions; bounded layout and dedicated interaction checks passed. No UI changes were needed after the initial implementation.
- Full `tsc --noEmit` passed. Worktree security scan: zero HIGH, two pre-existing MEDIUM oversized audit images outside this change.
- A fresh unauthenticated browser with API-only fixtures could not enter the full production workspace. This attempt is not counted as a passing production test. A real existing logged-in Chrome session successfully opened the assets workspace; post-release checks use that session through supported browser controls, scoped to navigation DOM.
- `pnpm cf:build` passed, including 420 public prerendered pages and the 416-inner-page breadcrumb gate. Compared with the previous release, all 420 pages have identical body content, images, metadata, JSON-LD, analytics project/initializers and partner-widget counts. Robots and sitemap are byte-identical. All protected homepage source hashes still match without refreshing the baseline.
- Prebuilt deployment passed (exit 0), version `2e0fbd33-3ebf-4924-8c03-8d2ba5e54dd3`, Worker `seedream55ai-com`, 2026-11-29 Asia/Shanghai. Existing production account/domain/D1/R2 identities verified; no migrations or credentials changed.
- Passed 24 authenticated production navigation scenes through the user's existing Chrome login: four languages × 390/1440px × administrator overview/assets/account profile. Every scene has zero breadcrumb mounts and no document horizontal overflow. Account pages show the correctly translated single module label. Admin toolbar is 56px; desktop account toolbar is 48px; mobile account tabs retain their second row. Browser viewport override was reset after each batch.
- Confirmed the published Chinese mobile assets header visually: menu toggle, `资产` module label and notification bell on one clean row. Reads were scoped to navigation DOM and a cropped toolbar screenshot; no account data was changed.
