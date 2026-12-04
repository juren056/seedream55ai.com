# Failed-refund ledger presentation — 2026-11-21

Owner requested cleaning up the fragmented failed-generation refunds shown in Admin → Credits.

## Scope

Read-only presentation: original debit records, per-source replacement grants, expirations, balances, refund idempotency, pricing, rewards and retention mechanisms are unchanged. No schema migration or credit writes.

- A same-owner original debit plus its `restore:<original-transaction>:<source>` grants maps to one refund row.
- Grouping and total counts happen before pagination. Searching a specific source returns its complete refund group.
- Default row shows refund total, original transaction number, corresponding task, before/after balances and refunded status. Source amounts/expirations remain expandable.
- Refunds have a separate tab; ordinary grants are separate from refunds. Original reversed debits remain visible.
- Desktop table reduced to the key columns. Mobile records stack the key information instead of squeezing the email and amounts into narrow columns.
- Missing or noncontiguous balance snapshots are not fabricated; detailed original entries remain available.

## Evidence

Isolated SQLite test exercises six lots → +12, distinct similar debit numbers, group pagination, member search, filters, task metadata and preserved source expirations; every stored row is byte-for-byte unchanged after reading. Existing multi-output billing/refund/idempotency regression passed.

Read-only production D1 checks found 125 source entries, 47 original debits and 568 refunded credits. The production grouping join matched all 125 entries (zero unmatched) in approximately 1.79 ms, with zero writes.

Artifacts: `.artifacts/refund-history-20261121/`. Final build, browser and production release results are recorded below after acceptance.

## Acceptance

- Node production build and final Cloudflare build passed, as did TypeScript, en/zh/ja 4,316-key validation and the existing approved homepage guard. No homepage baseline changes were needed.
- Final local Worker browser checks passed at 1440 px English, 390 px English/Chinese and 320 px Chinese light theme. Verified grouped +12, 57 → 69, expansion into six sources, refund filtering, no page overflow or browser errors. API fixtures were used for UI checks; SQLite and read-only production checks validated grouping independently.
- 309 public pages have identical SEO metadata and JSON-LD; robots/sitemap are byte-identical. Startup JS budgets passed.
- Credit service, rewards, popup and retention source hashes unchanged. Security scan: 0 HIGH; two existing MEDIUM large local audit screenshots, not deployed. No commit or database migration.

## Published

- Prepared release `bcc53bb85c8d`; Cloudflare version `27bdd93b-ea51-49ec-9ebb-a30a6dc86ac1` on `seedream55ai-com` / `seedream55ai.com`.
- Final production browser checks passed all four desktop/mobile/locale/theme cases using real release assets with mocked ledger responses. Production grouping was checked separately against actual D1 data read-only.
- Real HTTP checks passed for homepage, English/Chinese admin shells, sitemap and robots. Anonymous `/api/admin/credits` access is rejected.
- No balance adjustment, backfill, real generation, payment or database migration was performed.

## Owner-requested rollback

The owner rejected the appearance and explicitly requested the previous state. The refund projection, admin redesign and its eight locale keys were removed; original admin UI and raw paginated API source restored exactly. Previously verified release `c8869c925b16` was redeployed as version `3a3ca648-4294-4ae4-99f5-be2af9a04489`. Previous generator improvements are retained. No balances or ledger records were rolled back or changed. Evidence: `.artifacts/refund-rollback-20261121/`.
Rollback verification: restored source `pnpm build` passed; homepage baseline and 4,308-key locales passed; live desktop/mobile confirmed the original 11 columns, individual refund rows and Grant/Consume filters. No database writes.
