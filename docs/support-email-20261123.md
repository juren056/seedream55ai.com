# Administrator support email — 2026-11-23

## Scope

Add `/admin/support-emails` and its locale-aware navigation entry. Administrators with both `admin.access` and `admin.settings.write` can compose a single-recipient plain-text email, review it, send it through the existing encrypted Resend configuration, and inspect a persistent sending history. Reply-To uses the configured support sender. Existing inbound forwarding and all other business mechanisms are unchanged.

No new provider account, credential, plan upgrade, paid add-on, HTML template, attachment, bulk mailing, or automatic resend is introduced. Provider quota rejection is recorded as failure. The site cannot independently confirm delivery with a sending-only key: accepted means provider acceptance, not inbox delivery.

## Storage and release gate

`drizzle/support-email/0000_support_email_history.sql` was generated with Drizzle. It creates only `support_email` and two indexes. No existing table or row is changed. Owner review is required by AGENTS.md before production application.

The table records request ID, administrator identity, recipient, configured sender, subject, plain-text body, created/completed times, status, provider ID and a bounded error code. Arbitrary provider payloads, credentials, headers and exception details are not stored. Only authorized administrators can read history or details.

`scripts/migrate-support-email.mjs --approved` validates the exact Seedream Worker/account/database identity and applies only this migration directory. It must not be invoked before owner review.

## Safety and behavior

- Same-origin POST and server-side authentication/RBAC checks.
- Validated single recipient, subject/control-character restrictions, and 20,000-character body limit.
- Durable database claim before provider invocation, using a UUID primary key and matching Resend idempotency key.
- Concurrent/repeated requests with the same ID do not resend. Changed content or actor on the same ID is rejected.
- Provider timeout, malformed response or server failure remains unconfirmed; no automatic retry. Stale in-progress records display unconfirmed after 60 seconds.
- Plain React text for all previews/details; no HTML injection.
- Manual history refresh, pagination and no interval/focus/reconnect refresh. Existing unrelated sidebar behavior is unchanged.
- English, Simplified Chinese, Japanese and Spanish strings; localized dates.

## Validation

- Service tests: eight-way concurrent send, repeated requests, conflicting content/actor, validation, missing configuration, quota rejection, timeout/5xx/malformed responses, secret exclusion, stale claims, pagination and additive migration.
- Built Worker tests: unauthenticated 401, non-admin 403, cross-origin 403, malformed input 400, concurrent idempotency, protected detail, no-store response, configuration secrecy, failed-send persistence.
- Browser fixture: desktop and mobile compose/review/send/history/detail, form-required validation, literal script text, new-email reset, narrow layout, tablet layout, light/dark themes and four languages. All outgoing test traffic is mocked; no real email is sent by tests.
- Production and Node builds, TypeScript, homepage baseline, and security scan are release gates. Final output and release results will be appended after completion.

## Intended customer notification

After production deployment and verification, recheck that the previously identified customer's account and generation status are active before sending the owner-authorized restoration notice. Send once from the website support address using the new UI; preserve the provider ID and inspect actual delivery in Resend. Do not claim an email was read or delivered based only on provider acceptance.

## Completed release

- Owner explicitly reviewed and approved the production migration in this chat on 2026-11-23; migration applied successfully.
- Final `pnpm build`, `pnpm cf:build`, TypeScript and built-Worker integration checks passed. Concurrent rebuilds exhausted local memory; successful final builds ran serially with bounded worker threads. No failed artifact was deployed.
- Final failed-email detail was browser-verified to show the correct rejection explanation and HTTP 429 error code.
- Security scan: zero high findings; two existing oversized UI-audit screenshot warnings, unrelated to this feature.
- Immutable release: `.artifacts/studio-redesign/release-f2b0ba6f1f9e/wrangler.json`.
- Cloudflare version: `0e36aefe-d43a-4b65-95a6-cc7897ea4c05`, deployed to `seedream55ai.com`.
- Online checks: homepage and localized admin page 200; unauthenticated email API 401; signed-in administrator sees saved website sender and sending history.
- SEO preservation comparison passed for all 287 baseline public URLs (metadata, headings, languages, links, readable text and robots). Homepage source and built baseline passed; 315 static pages generated.
- Account-restoration email sent once through the production UI at approximately 12:23 Asia/Shanghai. Provider ID: `01a206a5-30ec-7106-a69d-8f5a3210e6f4`. Resend showed both Sent and Delivered. Delivery does not prove the recipient read the message.
- Proof: `.artifacts/email-setup/restoration-delivered.jpg`. Existing sender key, inbound forwarding, free plan and unrelated business mechanisms retained.
