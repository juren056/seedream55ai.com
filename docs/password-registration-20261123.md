# Password registration and login — 2026-11-23

## Scope

Restore email/password signup with mandatory first email verification. Verified users sign in with password without email OTP. Keep Google OAuth/One Tap and email-OTP login. Expose password setup/change in account profile and restore forgot/reset routes. No provider keys, pricing, reward amounts, geographic rules, popups or retention logic changed. No schema migration.

## Implementation

- Require verified email for password sessions on the server. Signup creates a pending identity with no normal session or reward until verified. UI sends a six-digit verification code and navigates to verification.
- Only newly created pending identities receive a server-owned enrollment marker in the existing verification store. Verified hooks consume eligibility through the existing unique signup ledger; historical users have no enrollment marker. The marker contains no secret, uses an isolated identifier prefix, and is retained for idempotent retries; expiry 2100 prevents token cleanup from changing eligibility.
- Verification auto-signs in, subject to the existing account-access check. Google verified signup still grants through existing policy. Country observations remain before grants.
- Password/code switches are visible. Password fields preserve browser autocomplete. Profile offers Set password or Change password based on credential presence; both require an emailed one-use reset link. No unauthenticated direct set-password endpoint added.
- Removed public-config hardcoded password-reset disable. Mail failures now propagate a failure response, not a success. Reset requests use an email/IP cooldown using the existing limiter. Reset mail uses plain text to avoid injecting names into raw HTML.
- New UI text in EN/ZH/JA/ES. Verification success wording matches automatic login.

## Verification

- First built Worker tested with Miniflare + isolated D1 and mocked Resend: password signup cannot spoof verification; no session/reward before verification; password sign-in blocked before verification; verification gives session; repeated password login sends no OTP; wrong password/reused code denied; HK 100/India 0; Google bonus not granted by OTP; existing Google identity sets first password without signup backfill; reset invalidates old password and token cannot be reused; banned account cannot use password or OTP; failed email send returns failure. Tests use synthetic example.test accounts only.
- Existing reward regression passed: configurable 100/50/30, regional/history eligibility, no old-user grants, eight concurrent attempts per reward produce exactly two grants.
- Auth destination regression passed.
- Browser first-build checks: mobile 390 CSS px password login reaches workspace, existing Google-binding reminder still appears; desktop OTP login reaches workspace; profile shows Change password for credential account and Set password for OTP-only account; forgot-password mock delivery succeeds; mobile pages show no horizontal overflow.
- Initial concurrent tests hit local memory exhaustion; discarded those runs and switched to serial execution.

## Release

Final build, final test results, production deployment and acceptance recorded below when complete.

## Additional acceptance

- Final server build regression passed all password/OTP cases again; mailbox delivery is mocked, never redirected to real customers.
- Mobile browser verified a pending password account by entering its fixture OTP, then automatically reached profile with exactly 100 credits and a Change password entry. An existing OTP-only account displayed Set password and retained zero signup credits.
- 390 CSS-pixel registration screenshot: `.artifacts/password-auth-20261123/mobile-signup.jpg`. 390 CSS-pixel profile screenshot: `.artifacts/password-auth-20261123/mobile-password-settings.jpg`.
- Source translations and Spanish registration rendered correctly. Chrome's installed translation modified Japanese DOM after initial Japanese render; this is recorded separately from app locale rendering.
- Typecheck passed after translation compilation. Initial missing generated-message errors were resolved by rebuilding translations.
- Regional-credit regression passed. Security scanner reports zero HIGH and only two preexisting oversized audit-image warnings. No secrets or production credentials introduced.
- A final visual follow-up uses the existing `data-auth-variant` contract to distinguish selected password/code buttons; removes the redundant password separator and corrects spacing. Rebuilt release will be visually checked before production.
- Pre-deploy live SEO baseline captured 287 public URLs, covering metadata, headings, locales, links, readable text and robots.

## Production release

- Deployed release `b9fe6d986882` through `pnpm cf:deploy --prebuilt --release-config` to `seedream55ai-com` / `seedream55ai.com`, version `66d43581-6bb4-4cf6-ba78-08e3290c71a8`.
- Final release build: 315 static pages and approved homepage source/copy/image baseline PASS. Final typecheck PASS. Built-Worker password/OTP regression PASS.
- Live public config confirms password_reset/email_verification/email_otp/Google/One Tap enabled; rewards 100/50, validity 30 days.
- Live signup, signin, forgot-password, reset-password and verify-email routes return 200. Their five deployed JavaScript chunks match the tested local release byte-for-byte.
- No production migration, real-user password change, real purchase or paid service activation. Complete auth tests used isolated D1 and synthetic accounts with mocked mail delivery; desktop and mobile browser checks used the same Worker build.
- Browser control became unavailable after the final local login-page check. Production acceptance uses HTTP/config and exact deployed-asset comparison, not a claim of post-deploy real-user login. Physical mobile devices and a new real-email registration were not tested in this task.
- Post-deploy SEO comparison PASS for all 287 baseline public URLs: metadata, headings, languages, links, readable text and robots unchanged.
