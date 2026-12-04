# Purchase conversion reporting — 2026-11-22

Owner approved replacing the primary strict generation-first funnel with the
registration → purchase click → checkout → payment path, retaining the B layout.

- Original `counts` and generation-first funnel remain available in collapsed analysis.
- New `purchaseCounts` requires chronological purchase events within the same
  registration observation window; generation is not a prerequisite.
- Overall payers remain independent of missing earlier events. No events are inferred,
  persisted, or backfilled by this change.
- Paid users are partitioned into generation before payment, no generation recorded,
  and generation after payment. Missing purchase events are a separate overlapping flag.
- Top metrics expose generation users and all-path signup-to-paid rate. Mature cohort
  rate retains its original calculation and shows its denominator and minimum age.
- Stage drilldown supports included/excluded users, search and paginated results;
  filtering stage membership does not alter cohort headline statistics.
- Report and timeline initially refreshed every 60 seconds while visible; the owner
  subsequently disabled this behavior (see manual-refresh amendment below).
- Existing permissions, acquisition filters, UTC cohort dates, Shanghai event dates,
  payments, credits, rewards, moderation, popups and retention remain unchanged.
- No schema change or production migration.

Evidence: `.artifacts/conversion-purchase-20261122/`.
Purchase-specific tests and existing conversion persistence/backfill tests passed.
TypeScript passed. Security scan: zero high findings; two pre-existing oversized images.

## Production acceptance finding

First live acceptance found an additional clock-precision issue: checkout was
recorded at `2026-11-22T07:43:12.298Z`, while Stripe payment time was
`2026-11-22T07:43:12.000Z`. Both belong to the same order. Exact millisecond
comparison excluded the payment despite a valid purchase path. The new purchase
funnel compares chronological order at second precision; it does not alter stored
timestamps or create events. Tests cover both same-second acceptance and genuinely
reversed events in different seconds. The original generation-first calculation
remains unchanged for historical comparison.

## Final release acceptance

- Final production build and TypeScript passed; release `cdd216b9c7b5` deployed
  to `seedream55ai-com`, version `d2d1cd4f-0813-44e4-8611-0034347a77b5`.
- Final browser matrix: EN/ZH × dark/light × 1440/768/390, all 12 passed.
  Includes stage included/excluded filters, timeline selection, detail expansion,
  empty/zero/error recovery, no page overflow, and scoped-style isolation.
- Timer test confirmed 60-second automatic refresh. Purchase-specific same-second
  and different-second order tests, original funnel and persistence regressions passed.
- 317 public HTML metadata sets unchanged; sitemap and robots identical.
- Production administrator acceptance: cohort 96, generated users 27, all-path
  payers 1; purchase funnel 96 → 1 → 1 → 1 and 1.0% displayed. Clicking payment
  stage returns exactly one included user. Missing-purchase-event flag is zero.
- No migrations, credit grants, financial transactions or mechanism changes performed.

## Owner-requested manual refresh amendment — 2026-11-22

- Disable automatic polling, focus/reconnect/mount refetch and automatic retries
  for both conversion reports and user timelines. Keep successful query data fresh
  in the current browser cache until explicitly refreshed.
- Initial page loads and full browser reloads still fetch data. Manual refresh,
  filter changes and pagination remain available; no metric definitions change.
- Update the refresh explanation in English, Chinese, Spanish and Japanese.
- Scope is conversion reporting only; other admin pages, billing, credits,
  acquisition rewards, popup and retention mechanisms are unchanged.
- Browser acceptance uses intercepted fixture APIs and a virtual clock, avoiding
  production database reads for polling tests.
- Validation passed: production build/homepage guards, TypeScript, conversion
  regressions, formatting, and desktop 1440/mobile 390 browser tests. A three-minute
  virtual idle period, focus/visibility events and reconnect produce no conversion
  requests; manual refresh reads once; browser reload fetches again. All 317 public
  metadata sets, sitemap and robots match the preceding release.
- Published release `1243e0a51224`, Worker version
  `33fb1d59-2561-4538-8643-79c516718c26`. Live authenticated acceptance confirms the
  manual-refresh hint and a successful manual timestamp update, preserving counts
  96 registrations, 27 first-generation users and 1 payer.
