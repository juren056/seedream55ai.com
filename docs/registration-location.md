# Registration network snapshot

Owner request (2026-11-17): save signup IP and country; show both in admin users and country beside the user name in generation records.

`user_registration_location` is an immutable account-creation snapshot keyed to user ID. It contains validated IPv4/IPv6, a two-letter country code when known, and capture time. Account deletion cascades to this row. Existing accounts are not backfilled from current location, email, language or hashed IPs; absent information is shown as Not recorded. A country derived from an IP is approximate network geography, not nationality or necessarily current location.

Only the Cloudflare Worker entry supplies the request-local metadata: country from Request.cf or edge country header, IP from CF-Connecting-IPv6 (for pseudo-IPv4 mode) or CF-Connecting-IP. Non-Worker headers and signup form fields are not trusted. AsyncLocalStorage isolates concurrent requests. The common new-user auth hook covers email, OAuth and One Tap creation; subsequent logins and duplicate callbacks do not overwrite the snapshot. Optional snapshot failure logs a generic warning without raw IP and does not prevent signup.

Admin users requires admin.users.read and returns country/IP with private,no-store caching. Admin generations requires admin.ai-tasks.read and returns country only; the shared user link renders display name, localized country badge, then email. Details also show registration country. Public auth/session data is not extended. English/Chinese/Japanese UI labels and privacy data descriptions are updated.

Production migration: review `drizzle/registration-location/0000_user_registration_location.sql`, then `node scripts/migrate-registration-location.mjs --approved`. It creates only this new table; no balance or existing-column changes. Prior pending free-credit eligibility migration `drizzle/credit-geo/0000_credit_geo_block.sql` is also required by the combined release. Neither migration has been applied to production.

Tests: `scripts/tests/registration-location.test.ts` (isolated SQLite): IPv4/IPv6, concurrent request isolation, first-write preservation, unknown/legacy records, country formatting, deletion cascade. Built Worker/API/browser tests are being completed with local fixtures only.

## Completed verification

Production build passed with 307 prerendered pages; source and built homepage baseline unchanged. TypeScript passed after annotating the isolated test row type. Unit tests passed. Real local Miniflare Worker fixtures passed for IN and US: the signup hook records trusted country and IPv4 despite forged form values, subsequent login preserves the snapshot, admin users returns IP/country, generation records return country only, anonymous and authenticated non-admin access are denied, and the public session does not contain the new signup-IP field. The built auth module was inspected to verify capture occurs only in finishNewUser, not the existing-user email-verification hook.

Python Playwright passed EN/ZH/JA admin users and generation cards for both countries; desktop/mobile generation badge screenshots were reviewed, and a legacy fixture displays Not recorded. Prior geo-reward behavior remains passing in the same Worker fixtures. Security worktree scan clean (299 changed files, including previous work).

Evidence: `.artifacts/registration-location-{unit,build,types,worker-in,worker-us,browser-in,browser-us,security}.log`; preview images `.artifacts/registration-users-*` and `registration-generations-*`. Prepared combined release: `.artifacts/registration-location-output`. All fixtures ran locally. No production migration, account mutation or deployment has occurred. Await owner review of both this table's SQL and the pending credit_geo_block SQL before production deployment.

## Production release — 2026-11-17

Owner authorized deployment after reviewing both pending SQL links. Applied `0000_credit_geo_block.sql` and `0000_user_registration_location.sql` successfully to the existing Seedream D1 database. Deployed the tested artifact through `pnpm cf:deploy --prebuilt --release-config .artifacts/registration-location-output/server/wrangler.json`.

Cloudflare version: `db7cdaf0-915c-438e-a6df-11af52afe655`. Production HTTP checks passed for EN/ZH/JA home, pricing, robots and sitemap. Live homepage entry asset hashes match the tested local build. Reward visibility returns the expected boolean-only response with no-store. Anonymous admin users/generations requests are denied. Remote read-only schema checks confirm both new tables and all registration columns. No production test registration, payment or generation was submitted.

Chrome's CDP connection timed out on both accessibility and screenshot retrieval, so authenticated production administrator UI verification could not be completed in this session. Local built-Worker authenticated API/browser checks passed before deployment. New registrations will populate location records; existing accounts remain unrecorded by design.

Evidence: `.artifacts/credit-geo-production-migration.log`, `.artifacts/registration-location-production-migration.log`, `.artifacts/registration-location-deploy.log`, `.artifacts/registration-location-live-checks.json`, `.artifacts/registration-location-production-schema.json`.

## Country flags — 2026-11-17

Added locally hosted flag-icons 7.6.0 SVGs (MIT license retained under public/images/flags) beside registration country labels in the admin users table, generation cards/table user labels and generation details. Shared CountryLocation receives translated labels through props; unknown codes do not request a flag. Existing registration IP data, access controls and CSV data are unchanged. Images reserve 20 x 15 pixels, load lazily and use empty alt text because the adjacent country name supplies the accessible label.

Validation: production build and protected homepage baseline passed; all 257 SVGs parsed with no scripts/external references; design detector and security scan clean; isolated Worker authorization/location checks and EN/ZH/JA admin browser checks passed, including 390px generation cards and unknown-country fallback. Production homepage JS and US/IN/CN/JP flag asset hashes match the release. Deployment version: 1bf7a4bb-cfe1-4234-9310-fa0dd5a632e1.
