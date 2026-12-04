# Permanent network reward denial — 2026-12-01

> Follow-up: general signup/check-in rules were tightened by the owner later on 2026-12-01. See [strict network limits](reward-network-limits-20261201.md). The permanent deny network remains unchanged.

Owner explicitly requested permanent promotional-credit denial for the audited shared registration network, plus the proposed long-term network caps.

## Policy

- `2800:860:703a:7fff::/64` is permanently ineligible for promotional credits. IPv6 textual variants and privacy-address tail rotation normalize to the same key.
- Existing accounts and future registrations use immutable server-recorded registration IPs, falling back to legacy raw `user.ip` where available. Changing the login IP does not restore eligibility.
- Central `freeCreditsBlocked` covers signup, check-in, referral, manual gifts and other promotional scenes. The atomic D1 signup/check-in insertion gate independently enforces the permanent denial.
- Already-issued balances remain untouched. Paid credit packs, image packs, subscription fulfillment, renewals and refunds keep their existing paths. No account ban or payment restriction is introduced.
- General signup caps remain two awards per network per rolling 24 hours, plus four per seven days and six per thirty days. Historical grants count; the conditional INSERT enforces all windows atomically, including concurrent accounts. Existing normalized-email lifetime protection and global UTC-day cap are retained. Check-in daily caps are unchanged outside the denied network.
- Withheld claims use existing errors and server audit logs; administrators can inspect eligibility. No new review queue or automatic approval workflow is added.

## Data and deployment

No schema migration, production credit adjustment, backfill, account mutation or credential change. The deny policy is server-only source and remains active across days and releases until an explicit owner-directed code change.

Tests: isolated D1 adapter verifies old/new accounts, all promotional scenes, IP changes, neighboring subnet, historical balances and paid/refund paths. Miniflare verifies IPv6 grouping, permanent denial, 7/30-day limits, expired general windows, historical metadata, concurrency, Gmail identities and original daily/global caps. Registration-reward regression and TypeScript/build checks are recorded under `.artifacts/reward-denial-20261201/`.

## Release acceptance

Deployed to `seedream55ai-com` / `seedream55ai.com`, version `c42de34e-0078-49ec-bdb9-6a2791b89a00`, 100% traffic, 2026-12-01 07:50 Asia/Shanghai. All seven production registration snapshots match the permanent rule. Both builds, TypeScript, isolated reward/credit tests, protected homepage/breadcrumb checks and scoped security review passed. Twelve live EN/ZH/JA/ES homepage/pricing/checkout pages match the released assets and metadata; anonymous write guards reject requests. No real account, reward claim, credit change, model request or payment was created for acceptance.
