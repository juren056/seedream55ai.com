# Unified generation refunds and history

Owner request: unify ordinary and multi-image failure refunds, display one total
per failed debit and aggregate historical fragments while retaining the current
table, funding sources, expiration rules and duplicate protection. Deploy after
tests. No permission to change tariffs, rewards, offers or popup/retention rules.

## Settlement

`src/core/credits/refunds.ts` is shared by ordinary failed-task settlement,
`credits.revoke` and Seedream batch settlement. D1 uses one transactional batch:
insert all restoration lots, assert allocation completeness, mark the original
debit and commit the guarded terminal task update. A missing source or failed
terminal write rolls everything back. State guards and unique restoration keys
prevent racing or repeated callbacks from granting credits again.

The original debit amount and its balance snapshots stay immutable. A partial
48-credit request charged for 24 credits retains the original -48 debit and
adds +24 in refunds; task cost stays 24 as before. Debit status distinguishes
`partially_refunded` from a complete `reversed` debit. Spendable restoration lots
preserve source scene, order, subscription and expiry. The display projection
does not create another spendable grant.

Existing expiry policies are retained: ordinary/revoke refunds keep their existing
seven-day recovery window when the source already expired; batch refunds keep
the source deadline even if it has elapsed. An expired batch lot therefore does
not increase the spendable balance. Balance snapshots reflect that fact.
Ordinary cancellation policy is unchanged; batch cancellation refunds remain.
Image packs and Layerize keep their existing settlement paths.

## History and presentation

`src/core/credits/history.ts` groups restoration lots by user and original debit
before search, filtering, counts and pagination. All three history surfaces use
it: admin credits, user paginated credits and the wallet history response.
Metadata identifies old lots; `restore:<transaction>:<source>` is a fallback.
Searching any constituent transaction returns the complete grouped event.

The admin table retains its columns, tabs, layout and styling. Mixed deadlines
appear as “Multiple expiry dates” in the existing expiry column. Internal lot
deadlines are not edited. Historical records are not migrated or rewritten.
Legacy balance snapshots are shown only if a consistent before/after pair can
be established; otherwise they remain unknown rather than fabricated.

Old batch settlements that already rewrote their debit and have no restoration
lots are not reconstructed into invented refund records. New settlements retain
the complete debit/refund trail.

## Verification

Evidence: `.artifacts/refund-unification-20261121/`.

- Real D1-adapter/SQLite tests cover ordinary and partial batch refunds, eight
  concurrent callbacks, full rollback/retry, immutable debit amounts, source and
  expiry preservation, exact balance snapshots, legacy grouping, search, page
  boundaries, user isolation and old expiry behavior.
- The native SQLite transaction/fallback history implementation is tested too.
- `pnpm test:credits` retains consumption/grant/expiry checks and now uses the
  actual SQL refund suite instead of a query-order mock.
- Batch, intent/provider-error, signup/Google reward and daily-budget regressions.
- Production read-only legacy summary confirms the fragmented records; no
  production balance adjustment or historical data migration is required.

## Released verification

- Released to https://seedream55ai.com with immutable release `ec753be21ce6`.
- Cloudflare Worker version: `44433399-6cc6-4da5-8a41-a0120d4dcdc4`.
- `pnpm build`, `pnpm cf:build`, TypeScript and homepage source/built baseline checks passed.
- 309 public HTML pages retain metadata, headings, language links and JSON-LD; robots.txt and sitemap.xml are byte-identical to the preceding release. IndexNow submitted zero unchanged pages.
- Desktop 1440px and mobile 390px UI checks passed locally and against deployed assets using mocked authenticated API fixtures (no production account mutations).
- Production D1 read-only history projection before/after deployment is unchanged: the screenshot debit groups into +12, balance 57 to 69. No legacy ledger rows were rewritten or rewards granted.
- Live public configuration retains 100/50 credits and 30 days; seven anonymous image GET/HEAD checks and an anonymous download passed with original content hashes.
- No real provider generation or paid production test was performed; settlement and callback paths were exercised through isolated D1-adapter/SQLite integration tests.
- Security scan: zero high findings; two existing large audit image warnings unrelated to this change.
