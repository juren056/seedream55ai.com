# Historical password account compatibility — 2026-11-23

Owner request: accounts registered before mandatory email verification must retain password login without a verification gate. New registrations still require verification.

The first mandatory-verification production version is `66d43581-6bb4-4cf6-ba78-08e3290c71a8`; Cloudflare reports 100% deployment time `2026-11-23T12:27:16.701439Z`. The policy uses this fixed cutoff and rejects exemption for any server-created `signup-pending:<userId>` enrollment marker. This also handles rollout overlap conservatively. Current accounts without an enrollment marker cannot qualify merely by its absence.

Better Auth verifies the password before the existing session-creation hook. The hook retains the account-access check, then requires verified email unless the account qualifies for the historical exemption. Password signup auto-sign-in is disabled, while auto-sign-in after successful email verification is preserved. Neither emailVerified nor reward data is changed to grant an exemption. No migration or production user rewrite.

Validation: actual built Worker with isolated D1 and mocked mail; old unverified password login, wrong passwords, banned accounts, newly created unverified accounts without markers, older timestamps with new-policy markers, no reward backfill/email mutation, and the existing registration/OTP/reset suite. Browser acceptance at 390/1440 pixels checks old-user direct login and new-user verification redirect. Artifacts: `.artifacts/legacy-password-20261123/`.

## Acceptance and release

Production build (315 static pages and homepage baseline), typecheck, isolated Worker regression, auth navigation and desktop/mobile browser tests passed. Mail was mocked and no real customer account/password was used. Security scan: 0 high, two preexisting oversized audit screenshot medium findings.

Release 2fda6c2ec0f4 deployed to seedream55ai-com / seedream55ai.com, Cloudflare version 1b8a874f-f831-4fc8-9c16-6d803529727e. No migration or bulk user update.
