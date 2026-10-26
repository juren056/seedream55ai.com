# Production availability audit — 2026-10-26

Owner request: inspect all website availability states and open all features. This audit opens implemented, configured, priced features; it does not fabricate credentials/endpoints, remove authentication or override account safety restrictions.

## Changes applied directly to production config

- Added `gpt-image-2.5-flare` and `gpt-image-2.5-sunburst` to the existing model allowlist. Both already have real endpoints, server tariffs and production eligibility.
- Added `utility-remove-background`, `utility-upscale`, and `utility-vectorize` to that allowlist. Existing tariffs are unchanged: background removal 3 credits, upscale 2x 5 / 4x 8 credits, vectorization 5 credits.
- Explicitly enabled the Creative Studio UI and existing generation feedback feature. The latter already defaults to enabled; reward eligibility and abuse protections are unchanged.
- Preserved every existing allowed ID using an update conditioned on the previously read value. No provider key, package, balance, schema or user role was modified.

The production APIs now report fourteen implemented image models configured and enabled, plus all three studio utilities enabled. Seedream 5.5 retains its approved Pro routing and 8/10 credits. Stripe remains enabled and its readiness check returns true. Password login, Google OAuth, One Tap, existing check-in/referral endpoints and workspace routes retain their existing access rules. Media-tool routes have no additional production kill switch; they require authentication, credits, valid input and the configured provider. No paid image/video generation, email sending, actual purchase, credit grant or user data mutation was performed by this audit.

## Items that cannot be made operational by a switch

| Item                                             | Current dependency or restriction                                                                                                                          |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nano Banana 2.5                                  | Registry has no provider endpoint or tariff; remains disabled. No unrequested model substitution was introduced.                                           |
| Email OTP, verification, password recovery       | No mail provider credentials/sender configured. Existing site auth policy also restricts these methods; integration and policy review are needed together. |
| GitHub login                                     | OAuth credentials absent and existing site auth policy restricts the method.                                                                               |
| PayPal, Creem, direct Alipay/WeChat integrations | Required provider credentials are absent. Stripe is the configured active payment provider; no additional merchant account was created.                    |
| Annual checkout                                  | Deliberately blocked until monthly credit-tranche scheduling exists. Enabling the catalog entry alone would grant annual credits incorrectly.              |
| Anonymous generation                             | Product policy requires login; it is not a broken availability flag.                                                                                       |
| Optional Crisp/Tawk support widgets              | No widget configuration; no external support service was invented or enabled with placeholder IDs.                                                         |

Authentication, RBAC, moderation, account bans, payment dispute restrictions, rate limits, insufficient-credit checks, missing-input controls and duplicate-reward protections remain enforced. “Open all features” does not mean every button must be enabled without its required input or account permissions.

## Evidence and release identity

Evidence is stored under `.artifacts/seedream-all-open/`: redacted configuration inventory, before/after model and utility API snapshots, conditional SQL update, public URL checks, browser screenshots and reports. The public sitemap contains 120 unique page URLs and all returned HTTP 200. Anonymous reads of check-in, referrals and private projects correctly return an unauthorized envelope. Creative registry, credit-ledger and output-moderation regressions passed without paid network calls.

These are runtime database configuration changes: they are already live on the existing Seedream Worker `seedream55ai-com`, deployed application revision `ab2c95f23539`, Worker version `597b1fa0-34db-4b0f-a396-8986e39afe48`. No runtime source or release assets changed, so no duplicate deployment was performed. The original Nano Banana production resources and concurrent ownership-verification files were untouched. Readiness/configuration checks are not proof that every provider credential, balance or paid output has succeeded end to end.
