# Welcome trial safeguards

Deployed to seedream55ai.com on 2026-11-15. The previous release identity is
recorded in `PRODUCTION_IDENTITY_AND_ROLLBACK.md`.

- Signing in with a password or Google remains available. Welcome grants
  require a verified address in the database, including when the signup hook
  runs before a session exists or when login retries a delayed grant.
- An eligible recent account can receive a standard Seedream 5.5 request's
  current credit quote once. Gmail/Googlemail aliases share an entitlement.
  The email identity is hashed with a server secret and used only for trial
  eligibility. Sign-in and account linking continue using the original email.
- D1 runs the entitlement check and grant as one SQL statement. Initial limits
  are 20 welcome grants per UTC day and two per known signup network per UTC
  day. After the first grant, the next eligible account goes to Credits to
  complete a Turnstile challenge. The server verifies its host and action, and
  D1 rejects a token replay in the same atomic grant operation. Older sign-up
  source hashes can group differently. These limits apply to trial funds.
- Cost-bearing tasks that require promotional credits reserve one of 30 task
  attempts and their quoted cost from the 360-credit UTC daily budget before
  provider submission. A submitted failed job consumes budget while its user
  credits follow existing refunds. Jobs that can be funded entirely by paid
  credits continue and consume paid credits without using the trial pool.
- Daily check-in rewards also require a verified email. The Generations admin
  page displays daily welcome grants, task attempts and quoted credits without
  exposing identities in the summary. It also shows how many accounts created
  over the last seven UTC calendar dates have verified, received a signup grant,
  generated successfully, or made a positive recorded payment. Groups reflect
  linked login methods, with Google taking priority for linked accounts.

## Production prerequisites

1. Configure and test a real transactional mail sender. In an isolated or
   explicitly approved test flow, verify receipt and return to the user's
   previous draft. Keep password login available during mail outages. Google
   OAuth and One Tap retain their provider-based identity verification.
2. Configure Cloudflare Turnstile's site key for the production hostname and
   verify the matching secret, then enable the existing server-side email
   signup challenge and the challenge in the signed-in Credits page. Complete
   mobile and desktop tests with an authorized widget and verify expired-token
   retry.
3. Deploy a reviewed bundle scoped to this site. The current workspace also
   contains earlier localization, checkout and analytics work. Verify the
   production resource identity and release contents before publishing.
4. Monitor challenge errors, verification and signup completion, rewarded
   accounts, generated outputs, paid conversion and provider billing. Tune the
   network ceiling using observed shared-network false positives. Review
   suspicious cohorts individually before using the existing admin mechanism
   to revoke unused welcome credits. No historical credits were revoked.

The new SQL requires no schema or manual credit migration. Current controls
count attempt and quote units. Actual provider invoices still need a separate
reconciliation. The distributed limits are implemented and tested for the
site's D1 deployment. Non-D1 paths retain per-account grant semantics plus the
verified-address requirement.

## Production release

- Cloudflare Worker `seedream55ai-com` serves 100% of production traffic on
  version `b7fee161-f8d8-467f-a26c-9c1d325a90d4` (deployment
  `575e1a64-0a71-40e4-b85d-6855fd0e33bd`). The prebuilt package is
  `.artifacts/trial-challenge-worker-output`.
- Production smoke checks covered sign-in and sign-up pages, rejection of
  anonymous trial and administrator requests, the 12-credit welcome quote,
  the product catalog, and the 279-URL sitemap. The release also contains the
  earlier pricing and localization updates from the same workspace.
- Production email verification and Turnstile are disabled as reported by the
  public configuration endpoint. Real email delivery and a live Turnstile
  challenge still need provider configuration and verification.
- The rollback target is `04fa79cf-32db-4f04-862e-dd4ca9b57261`.
