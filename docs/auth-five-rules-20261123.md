# Five-rule authentication policy — 2026-11-23

Owner authorized implementation and deployment only after all checks pass.

| Entry                                      | Registration / verification                                                           | Returning access                                                       |
| ------------------------------------------ | ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Email and password                         | New account must complete email OTP; no session or signup reward before verification  | Correct password, no extra OTP                                         |
| Email OTP                                  | Valid one-use code creates/verifies an account or signs into the existing email       | A fresh code for each OTP login                                        |
| Google / One Tap                           | Google identity proof; first-time identity creates one account                        | Existing Google identity reuses that account                           |
| Verified email followed by matching Google | Both local and provider email must be verified; implicit same-email linking enabled   | Original user ID and password retained; no second user or Google bonus |
| Historical password account                | Created before `2026-11-23T12:27:16.701Z` and not enrolled in new signup verification | Original password login; no invented email verification                |

Only the account-linking policy needs a runtime change: `disableImplicitLinking: false`, `requireLocalEmailVerified: true`, no trusted-provider bypass, different-email linking disabled and profile overwrite disabled. Google OAuth and One Tap use the same Better Auth account-linking handler. No changes to Google token verification.

Unverified local users still receive the existing account-not-linked recovery flow. Original password confirmation is followed by explicit Google linking from the login page, without reviving the retired promotion. Ordinary profile visits do not initiate OAuth. Conflicting provider identities must not be moved between accounts. Ban checks remain active for every session creation.

No migration, credit mutation, reward-policy change, region-policy change or popup/retention change. Existing signup rewards remain idempotent; the retired Google reward remains disabled. Existing password setting/reset flows stay available.

Validation: memory-adapter Google and signed-JWT One Tap integration; production-bundle isolated D1 Worker tests covering the five rules, original user ID/credit ledger preservation, forbidden linking, invalid tokens and bans; desktop/mobile browser signup and returning login; typecheck, production build, homepage baseline and SEO preservation. Providers/emails in tests are mocked, not live customer identities.

Evidence directory: `.artifacts/auth-five-rules-20261123/`.

## Release verification

- Production build, typecheck, auth-navigation tests and homepage baseline passed.
- OAuth and signed-JWT One Tap tests passed against the actual Worker bundle and isolated D1 database. Existing user IDs, password access and credit ledgers preserved; retired Google reward stayed off.
- 390px/1440px browser tests passed for password signup with OTP, subsequent password login, OTP-only signup/login, legacy unverified password access and automatic continuation of explicit linking recovery. Browser tests respect the unchanged OTP rate limit; early rapid consecutive test requests were correctly rejected.
- Password set/reset, country restrictions, bans, invalid/reused codes and invalid provider tokens passed in the Worker regression. Emails and Google provider responses were mocked; no live customer identity or balance was used.
- Security scan: no HIGH findings; two unrelated pre-existing large audit PNG warnings.
- Release `d0d97335a1f3`, production Worker version `2f4178b3-82d3-4f06-b830-39e1928932b0` on `seedream55ai.com`.
- Live public config confirms Google, One Tap and email OTP enabled, registration reward 100/30 days, Google reward 0; Chinese sign-in responds HTTP 200.
