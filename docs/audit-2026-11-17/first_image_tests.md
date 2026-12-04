# First image tests

HOLD: no new production accounts, credits or provider spend initiated. Supplied current configuration is 12 credits/30 days; no reward change made. Real first-image output, account eligibility, failure refunds and cohort evidence require isolated account/provider setup. No successful image claim is made.

Ledger unit suite initially failed because its fake query did not implement the added country-block lookup. Updated only the isolated test fixture to return no restriction for its test user; pnpm test:credits now passes. This verifies balance snapshots/ledger behavior under mocks, not real provider completion.
