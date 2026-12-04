# Strict network promotional reward limits — 2026-12-01

Owner approved seven days / one signup-reward recipient, thirty days / two recipients, and lifetime / two recipients. The owner also approved the remaining proposal: one daily check-in recipient per network, normalized-email lifetime uniqueness, no alternate automatic free-reward path for unwelcomed duplicate accounts, and manual review rather than automatic account bans.

## Behavior

- Exact IPv4 and IPv6 /64 groupings retain their existing normalization and immutable registration snapshots.
- Automatic signup INSERT enforces rolling 7-day/1-recipient, rolling 30-day/2-recipient and lifetime/2-recipient caps atomically. Historical data and concurrent grants count. Multiple historical grants to the same user count as one recipient for network limits.
- Existing normalized email identity lifetime protection and the global UTC-day signup grant cap remain.
- Daily check-in permits one account per network per UTC day, retaining each-account idempotency and identity deduplication.
- An account without a welcome grant that shares its registration network with an already rewarded account cannot obtain promotional credits through alternate free-reward scenes. Initial signup processing still reaches its own atomic eligibility gate, so a legitimate second account after the seven-day window may receive the second lifetime slot.
- The check-in INSERT independently verifies enrollment/shared-network restrictions to close concurrent signup/check-in races.
- The permanent deny network `2800:860:703a:7fff::/64` stays denied regardless of any window or paid history.
- Existing balances, purchases, subscriptions, renewals and refunds are preserved. No production rows are adjusted and no accounts are automatically banned. Withheld automatic grants continue to emit the existing server audit log, with existing admin account and credit records available for manual review; no new review dashboard or automatic approval is claimed.

## Validation

Miniflare tests cover rotating IPv6 addresses, concurrent weekly capacity, normalized Gmail aliases, historical duplicate ledger rows, expired weekly windows, lifetime caps after one year, daily check-in caps, alternate-path denial, permanent deny and global daily limits. Isolated real-ledger tests cover central promotional eligibility, unchanged existing balances, purchases, memberships and refunds. Builds, types and live release evidence are in `.artifacts/reward-limits-20261201/`. No migration or credential change is required.

## Internal-only owner boundary

The owner explicitly requires these mechanisms to remain internal. No user-facing content, translations, pricing/help text or popups explain the thresholds, network grouping or abuse decision. Existing generic unavailable/eligibility messages remain. Acceptance scans generated public HTML/JS for policy identifiers, the denied network and reward metadata keys; enforcement stays server-side.

## Release acceptance

Version `64274bfd-3d3c-4b4c-a385-a442a6b8062d` is active on 100% of `seedream55ai-com` / `seedream55ai.com` traffic. Business tests, TypeScript, node and Cloudflare builds, protected homepage/breadcrumb checks and scoped security review passed. Twelve live EN/ZH/JA/ES homepage/pricing/checkout pages match the released scripts and metadata, and anonymous write guards reject requests. All 731 generated public text/script files were scanned with no internal policy identifiers or denied-network strings found. No real test registration, credit grant, order or generation was performed.

The first concurrent build/typecheck attempt hit native allocation failure and Paraglide generation races; preserved failure logs are retained. Final builds and typecheck were repeated serially and passed.
