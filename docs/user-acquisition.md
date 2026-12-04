# Registration acquisition tracking — 2026-11-17

Owner approved implementation of registration source capture and administrator visibility. Source capture records the first visit and latest identifiable external visit within 30 days, then binds an immutable snapshot when a new account is created. Direct/internal navigation does not overwrite the last external source. Signup provider is recorded separately.

## Scope and homepage boundary

The root shell adds only the null-rendering `AcquisitionCapture` import and mount. Removing these two additions reproduces the prior protected root hash exactly. Only this root entry in `homepage-baseline.json` is refreshed for this authorized functionality. Homepage layout, imagery, typography, offers, generation, payments and credits are unchanged.

## Data and limits

- First-party HttpOnly, SameSite=Lax signed cookie, Secure on HTTPS; fixed 30-day expiry.
- Only landing path, referrer hostname and five bounded UTM fields are retained. Other URL query fields, raw IP addresses and device fingerprints are not collected by this feature.
- Marketing inputs remain browser-reported signals, not identity or abuse evidence. Missing referrers, blocked cookies, other browsers/devices and expired cookies can leave source unavailable.
- Signing protects stored cookie integrity, not the truth of user-supplied UTM/referrer values. Visitor IDs can bind to only one account; replay falls back to unavailable attribution.
- Signup continues if capture or persistence fails. Existing accounts are not backfilled with invented sources.
- Admin user list adds source, details, channel/source/campaign filters and matching CSV columns. CSV guards spreadsheet formula prefixes. Access uses existing administrator permissions.
- English, Chinese and Japanese labels are included.

## Production migration

Generated migration: `drizzle/acquisition/0000_user_acquisition.sql`. Adds one independent table, one unique visitor index and three filter indexes. No existing rows or columns are removed. The source row cascades only when its owning account is deleted, preserving existing cleanup behavior. SQLite, PostgreSQL and MySQL schema templates include the table; the production migration targets the existing Seedream D1 database.

Apply only after owner review required by AGENTS.md. Migration must precede code deployment because administrator list/export joins the new table. Rollback code can leave the additive table in place.

## Validation completed

- `pnpm test:acquisition`: isolated SQLite classification, first/last persistence, signed-cookie tampering/expiry, immutable registration binding, visitor replay, combined filters and account-deletion cascade. Client tests cover sensitive-query exclusion, repeated identity boundaries, private paths and bounded 2.5-second failure handling.
- `pnpm typecheck`: passed after route generation.
- Production `pnpm build` with isolated `.artifacts/acquisition-nitro` and `.artifacts/acquisition-output`: passed; 307 public pages prerendered and homepage source/copy/image baseline passed.
- `scripts/tests/acquisition-worker.mjs` against isolated Miniflare: actual email signup; Google OAuth initiation/callback with mocked Google token exchange; original ChatGPT source preserved separately from Google signup method; cookie consumption/replay; no sensitive referrer queries; legacy users; compound filters and matching CSV; spreadsheet formula escaping; ordinary-user RBAC and cross-origin rejection.
- `scripts/tests/acquisition-browser.py`: EN/ZH/JA administrator filters and details at 1440/768/390px; no dialog horizontal overflow; actual public-page capture and HttpOnly cookie. Screenshots saved under `.artifacts/acquisition-{locale}-{width}.png`; desktop EN and mobile ZH visually inspected.
- `scripts/tests/acquisition-signup-browser.py`: actual signup form and better-auth client hooks save source and consume cookie. Existing signup limits retained; fixtures retry after the normal rate-limit window.
- Deterministic worktree security scan passed. Manual review covers parameterized filters, admin access, same-origin capture, bounded inputs, cookie integrity, optional-failure handling and CSV escaping.

All test accounts and OAuth tokens were local fixtures; no production accounts, notifications, payment or generation operations were used. Google external consent/sign-in was simulated, not tested with a real Google account.

## Production release

Owner explicitly approved the migration and deployment on 2026-11-17. Applied `0000_user_acquisition.sql` successfully to the existing Seedream D1 database; deployed the verified prebuilt artifact through `pnpm cf:deploy`.

- Worker version: `afc9e86a-ceab-4d1e-a930-4fd61cafad9b`.
- Domain: `https://seedream55ai.com`; Worker `seedream55ai-com`.
- Production HTTP checks passed for homepage, Chinese/Japanese pricing and signup page.
- Production acquisition POST passed; first Google source survived internal navigation; current signup path updated; Secure/HttpOnly/SameSite=Lax cookie verified. Cross-origin capture rejected with 403. Anonymous admin list/export access denied.
- Read-only D1 check confirmed migration journal entry, new table and expected indexes. At verification time, acquisition row count was zero; no real signup was created for this release and old accounts remain unrecorded.
- Authenticated production admin UI click-through could not be completed: Chrome extension CDP commands repeatedly timed out, and the native UI fallback reported unavailable input geometry. This is a verification limitation, not evidence of an application failure. Authenticated list/filter/export and three-language responsive UI passed in the pre-release isolated Worker.
- Evidence: `.artifacts/acquisition-migrate-production.log`, `acquisition-deploy.log`, `acquisition-production-smoke.json`, `acquisition-production-db.json`.
