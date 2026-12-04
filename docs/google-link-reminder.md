# Google account linking reminder — 2026-11-17

Owner clarified that the requested Google verification means linking a Google account. Email/password login should prompt once for that login; skipping leaves a persistent notification until linking succeeds.

## Implementation

- The authenticated login-methods endpoint derives `googleLinkPending` from the current user's account providers and Google enablement. Credential users without a Google account are eligible. Responses are private/no-store. No schema change or migration.
- A successful password login records a short-lived, user-scoped sessionStorage hint solely to trigger the optional dialog after navigation. Reading/skipping does not change server eligibility. Other dialogs finish before this prompt opens.
- Homepage notification badges include the pending task. The notifications page keeps a dedicated actionable card, including across new browser sessions. Successful linking clears it on reload/focus or the regular refresh.
- The action uses the existing authenticated `linkSocial`, not sign-in or new-account creation. Same-email restrictions, explicit linking and existing OAuth error handling remain. The copy explains that password login remains available.
- EN/ZH/JA, semantic theme colors, mobile wrapping, keyboard focus, loading/error/skip states. No payment, credit, generation or existing administrator notice state is changed.

## Verification

- Provider eligibility and user-isolated single-use hint tests: `scripts/tests/google-link-reminder.test.ts`.
- Isolated built Worker: `scripts/tests/google-link-reminder-worker.mjs`; real credential account and actual local account-table link/unlink checks, anonymous endpoint denial.
- Browser acceptance: `scripts/tests/google-link-reminder-browser.py`; real password login, skipping and reload/new-context persistence, responsive translated cards, mocked OAuth failure and completion UI. A real Google consent/account-link operation is not performed on production accounts.
- Build, type check, protected homepage baseline, security scan and live artifact checks are release gates.

## Release result

Production version: `5c978862-e0aa-4f26-b100-942423ff8b42`, deployed to `seedream55ai.com` using `.artifacts/google-link-reminder-output` through `pnpm cf:deploy --prebuilt`.

All listed tests, `pnpm build`, `tsc --noEmit`, auth navigation verification, security scan and protected homepage baseline passed. Visual review covered desktop EN, mobile ZH and light-theme tablet JA, plus mobile popup and homepage badge. Only the root shell baseline hash was refreshed for the owner-authorized prompt mount; homepage composition is unchanged.

Live checks verified the exact built JS hashes served by the homepage, successful EN/ZH/JA and pricing responses, robots/sitemap, reward visibility, and denied unauthenticated access to account login methods and administrator data. No production account was linked or modified during validation.

## Follow-up implementation — 2026-11-17

Implemented successful email/password signup as an additional immediate Google-link prompt trigger, retaining email-verification navigation and the persistent server-derived reminder. Refined notification center heading/unread count, Google linking card/action layout, standard notification rows and empty state with responsive semantic theme styling.

Verified `.artifacts/google-link-notice-refresh-output`: production build, isolated Worker checks, actual signup-to-homepage automatic prompt, password login and skip/reload/new-context persistence, EN/ZH/JA responsive screenshots, local standard-notice creation/read detail and protected homepage baseline. Security scan and design detector clean.

Earlier review gate (resolved below): waiting for owner to clarify whether Google linking should unlock the existing unclaimed 12-credit welcome reward or award an additional one-time 12 credits. Current welcome grant may already have been issued after email verification, expires in eligibility after 7 days and retains anti-abuse/country restrictions; do not advertise an unconditional reward or add duplicate credits until that distinction is resolved. No credit logic or reward copy changed in this pending follow-up.

## Welcome reward clarification and release — 2026-11-17

Owner selected the existing unclaimed welcome reward, not an additional grant. Login-methods now returns a private server-derived welcome state. Eligible unclaimed new accounts see the 12-credit explanation and existing 7-day eligibility/anti-abuse conditions. Previously claimed accounts see a no-repeat message. Disabled, expired or geographically blocked eligibility does not advertise a reward; current blocked-country requests are also suppressed.

The better-auth account create/update hook handles accepted Google provider accounts. Only provider ID tokens from better-auth's server OAuth exchange or provider-verified client token flow reach it; verified-email, matching subject/audience/issuer and expiry claims are checked. Only the matching email on the same user may be marked verified. The existing atomic grantForNewUser path handles the welcome reward, preserving identity/source/daily/geographic limits and idempotent signup transaction numbers. No extra credit scene or migration. Profile callback links to credits/verification status for any further challenge.

Validation passed: production build, TypeScript, security/design checks, homepage baseline; local actual OAuth callback flow with mocked Google token exchange (not a production Google consent), invalid client token denial, 12-credit grant, repeat-link deduplication, blocked-country zero grant; real email/password signup-to-homepage immediate popup, password login/skip/persistence, EN/ZH/JA desktop/mobile, restricted-account no-reward copy. Existing trial abuse and credit geography tests passed; their isolated schema was brought up to date with already-deployed additive tables.

Deployed version: 537ad813-6af3-4b59-ba78-890396d175bd using .artifacts/google-link-notice-refresh-output. Live homepage entry hashes match the artifact; EN/ZH/JA home, pricing, sitemap, robots, protected API denial and previous flag assets passed. No production user account was altered during validation.
