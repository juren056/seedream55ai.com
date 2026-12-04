# Collapsed refund details — 2026-11-22

Owner requested underlying refund fragments remain collapsed by default and viewable on click. The existing grouped amount and 11-column admin table remain. A native details/summary inside the transaction cell loads source lots only after opening; Enter/Space keyboard interaction, loading, retry and empty states are supported. Each lot shows returned credits, funding scene, source batch and expiry.

The existing administrator credits endpoint checks authentication and admin.credits.read before accepting refundId. A parameter-bound, owner-constrained, read-only query returns only lots belonging to that debit; no refund or ledger write path is changed. Existing history pagination, search and counts continue to operate on grouped rows.

Evidence: .artifacts/refund-details-20261122/. Isolated SQL tests verify original legacy fragments, total, source identity, nonexistent/non-consume IDs and no database mutation, alongside the prior settlement regression suite.

## Release and acceptance

Released to seedream55ai.com: immutable release a327eb19287a, Worker version 23fec421-5ad0-4228-ada1-2e28fd9da7d3.

Node and Cloudflare production builds, explicit TypeScript check and homepage baseline passed. 309 public pages retain metadata and structured data; robots and sitemap are identical. Security scan has no high findings (two existing audit-image size warnings).

Desktop 1440px and mobile 390px browser tests passed locally and on deployed assets with authenticated API fixtures: default collapsed, no detail request before opening, all six source lots visible after click, Enter closes the disclosure, original columns/tabs/search/pagination retained, no page overflow or JavaScript errors. Live anonymous detail endpoint access is rejected by application authentication. SQL integration tests confirm read-only details and unchanged refund behavior. No real paid generation, balance mutation or migration was performed.
