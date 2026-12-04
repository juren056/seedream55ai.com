# Email OTP login — 2026-11-23

## Scope

- Enable the existing email OTP login method by removing two forced-off overrides; retain explicit administrator disable settings and provider-readiness checks.
- Reuse the existing Resend sender/key. No paid plan, DNS changes, migration, or replacement of Google/password authentication.
- Preserve signup/Google reward amounts, expiry, geographic restrictions, anti-duplication, account restrictions, billing and retention.
- Capture mail delivery failures in request-local AsyncLocalStorage because better-auth swallows callback failures. Return a localized 503 rather than a misleading success; concurrent requests remain isolated.

## Verification

- Auth policy/navigation tests and registration reward regression suite pass.
- TypeScript check passes; security scan has no HIGH findings (two preexisting large screenshot warnings).
- Node production build passes.
- Local browser desktop and 390px mobile flows passed: send, numeric/autofill input, incorrect-code message, cooldown, successful login into existing accounts. Google and password options retained.
- Worker regression covers hashed OTP storage, ten-minute expiry, wrong/reused/expired codes, sending cooldown, existing Google identity reuse, no old-user reward, new HK signup100 with30-day expiry, no Google50 from OTP, India exclusion, and banned-user session denial.

Final Cloudflare regression, deployment identifier and real-email result will be appended after production acceptance.

## Production release

- Immutable release: `.artifacts/studio-redesign/release-cefa2ed3ccbf/wrangler.json`.
- Cloudflare version: `f8c04d0d-982e-49c8-9802-165a49ad83c9` on `seedream55ai.com`.
- Final Cloudflare build, homepage baseline and full Worker regression PASS, including provider-quota 503 response.
- Live public configuration confirms OTP=true, Google=true, One Tap=true.
- Real OTP email received in the owner's Gmail INBOX at 2026-11-23 13:03:10 Asia/Shanghai, from `support@seedream55ai.com`; message id `1a206c9650cb0693`.
- Gmail connector masks OTP content. Owner asked to enter the code in the isolated production browser; real production session verification is pending. Do not claim it complete before observing login.
- Original Chrome administrator session was not signed out. Free email plan and existing forwarding unchanged.
- Live SEO regression PASS: 287 public URLs; metadata, headings, languages, links, readable text and robots unchanged.
