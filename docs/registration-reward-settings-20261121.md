# Registration reward settings — 2026-11-21

Owner request: make per-user registration reward, same-email Google verification
reward and validity editable in the administrator settings, retaining defaults
100 / 50 credits and 30 days. Retire the misleading welcome-trial eligibility
setting. Preserve other business mechanisms and deploy after verification.

## Configuration

Admin → Settings → General → Credits:

| Setting                              | Default | Meaning                                                |
| ------------------------------------ | ------- | ------------------------------------------------------ |
| `registration_reward_credits`        | 100     | Credits issued once on new registration                |
| `google_verification_reward_credits` | 50      | Additional credits once Google verifies the same email |
| `registration_reward_valid_days`     | 30      | Days from each reward's own issue time                 |

Amounts must be positive whole numbers, at most 1,000,000; days must be a positive
whole number, at most 36,500. These are individual rewards, separate from the
existing daily site-wide generation budget (`-1` / `1000` defaults).

Award functions read these three non-secret database keys without worker caches.
Missing keys use the defaults above; legacy `initial_credits_*` database values
are ignored. Old settings are hidden in both standard and custom admin settings,
cannot be saved again, and are reserved against recreation as custom settings.
Old database rows need not be destructively deleted. Public API compatibility
aliases are computed from the new policy, not from these old rows.

Public reward copy and expiry use the new policy. The public config retains its
existing short cache (15 seconds browser / 60 seconds CDN). Google linking reads
a fresh policy and shows the actual registration grant plus the available bonus;
already claimed bonus amounts remain historical. Administrative statistics sum
actual ledger amounts rather than multiplying counts by the current policy.

## Preserved boundaries

- Unique transactions `signup-v2:<user>` and `google-verification-v2:<user>`.
- Registration hook enrollment only; no old-account backfill.
- Google identity and same-email checks are unchanged.
- Existing grant balances and expiration timestamps are never rewritten.
- Popup timing, frequency, guards and mounts unchanged; only reward copy data
  changes. Source review of CreatorRewards is limited to translation parameters.
- Generation tariffs, refund logic, violation cooldown, public image reads,
  daily budgets and other retention offers unchanged.
- No schema changes, production balance writes or paid inference are required.

## Verification evidence

Artifacts: `.artifacts/reward-config-20261121/`.

The expanded `scripts/tests/signup-reward-v2.test.ts` exercises actual isolated
SQLite services: default awards, country override, old/unverified accounts,
invalid settings, custom 240/75/14 awards, expiry, public aliases, retired settings,
idempotency after changing settings again and unchanged historical ledger rows.
Existing budget, batch/refund, intent ledger and violation cooldown suites are
also run. Browser fixtures verify desktop/mobile save/reload, custom reward copy,
Google expiry, popup suppression and browser cooldown without production writes.

Production build, TypeScript, locale checks, scoped baseline review, SEO comparison,
security scan and deployment evidence are recorded alongside the release logs.

## Published release

- Worker version: `6ae18918-0b2a-413b-9103-c8c416d1c51b`.
- Immutable release: `598335385690`; domain `https://seedream55ai.com`.
- Node production build and Cloudflare build passed; TypeScript and all three
  locale catalogs passed. Security scan: zero high findings; two existing
  oversized audit screenshots remain medium findings.
- Desktop 1440px / mobile 390px: settings defaults, save/reload and Google reward
  amount/expiry passed against the final Worker build.
- 309 pages: title, description, canonical, hreflang, H1 and JSON-LD unchanged;
  robots and sitemap byte-identical to the previous release.
- Live public configuration verified as 100 / 50 / 30, ignoring obsolete value 10.
- Seven existing images passed anonymous HEAD and GET with matching file hashes;
  anonymous image download also passed.
- Production credit transaction unique index confirmed by read-only query.
  Eight concurrent attempts per reward in the production D1 adapter fixture
  (including its column uniqueness constraints) produced exactly two grants.

Only the reviewed `product-facts.ts` and CreatorRewards source hashes were updated
in the homepage baseline for the authorized dynamic reward data. Other protected
homepage files and copy are unchanged.
