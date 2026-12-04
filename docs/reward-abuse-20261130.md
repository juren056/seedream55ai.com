# Automatic reward abuse protection — 2026-11-30

Owner requested closing the three gaps identified in the account audit: cross-account claims, disconnected identity/network signals, and reliance on a global generation budget alone.

The production D1 automatic signup/check-in grant path now uses one atomic conditional credit insert. HMAC-protected normalized email and network keys accompany new grant metadata. Existing users and historical credit rows are included without modifying their records. Invalid/legacy metadata is handled safely.

- Signup: one lifetime grant per normalized email identity (Gmail dots, plus aliases and googlemail domain normalize together); two accounts per exact IPv4 or IPv6 /64 per rolling 24 hours; twenty signup grants per UTC day globally.
- Daily check-in: one grant per normalized identity per UTC day; two accounts per network per UTC day. Existing per-account daily idempotency remains.
- Unknown network metadata does not combine unrelated users into one bucket. Existing hashed signup-network values can still group historical accounts when available.
- Signup/check-in limits are enforced within the credit INSERT statement, including metadata matches for concurrent new accounts. A read-only precheck alone would race.
- Paid grants, subscriptions, refunds and explicitly reviewed/manual rewards keep their existing paths. No retroactive revocation, account ban or payment restriction is introduced.
- Existing global promotional generation budget and per-account in-flight-task guard remain additional cost controls. No browser fingerprint is invented or treated as trusted identity.

Shared networks may reach the allowance; withheld automatic grants emit a server audit log and use the existing localized free-credit-unavailable error. Registration itself remains available. These rules identify reward eligibility, not proof of a real person's identity. Administrators can review cases and manually grant approved rewards.

No schema migration required. Isolated Miniflare tests cover concurrent requests, IPv6 privacy addresses, Gmail aliases, signup/check-in rules, old malformed metadata and the global signup allowance. Artifacts: `.artifacts/reward-abuse-20261130/`.

Validation completed: TypeScript, isolated D1 tests, scoped secret/ignore scan and full Cloudflare production build passed. All 420 public pages generated; approved homepage baseline and four-language breadcrumb checks passed. This change is built locally and has not been deployed. Signup initialization keeps its existing error handling (logs a withheld/failed automatic grant while permitting signup); check-in returns the existing free-credit error to the client.

Owner-authorized deployment completed on 2026-11-30: Worker `seedream55ai-com`, version `dd9e1f7a-acaf-417b-9f87-c760cc84f0d9`. The verified prebuilt release was deployed without schema changes. Eight live pricing/checkout pages across four locales match released assets and metadata. Unauthenticated check-in and offer requests are rejected. No production signup, reward claim, credit adjustment or order was created during acceptance; reward eligibility and concurrency were tested in the isolated D1 fixture described above.
