# Important business email — 2026-11-23

## Authorized scope

Automatic account restriction/recovery, successful purchase, subscription change and administrator ticket-reply emails. Reuses the existing Resend sender/key, free plan and support forwarding. No schema migration, paid service, marketing subscription, credit/price/reward/risk/retention changes.

## Delivery

- `notification_event` is the durable event source; `support_email` is the durable email claim and audit record. IDs are identical for system events, so the primary key prevents concurrent duplicate sends. Manual mail UUIDs remain independent.
- `business_email_enabled_at` is initialized once before new events are queued. Earlier business events are not mailed retroactively.
- Consecutive equivalent account states from audit and observation sources are skipped; a genuine later restoration/restriction remains a new event.
- Server-generated user-visible facts only. Never include administrator notes, raw provider errors, prompts, task images or ticket attachments. Support replies link to the authenticated conversation.
- User locale selects EN/ZH/JA/ES; unknown locale falls back to EN. Dates explicitly use UTC. The account-status link supports restricted sessions.
- Purchase mail uses actual settled amount/currency, original/discount breakdown and actual credit grants/expiry. Subscription messages show status, period end, plan and price, and link to billing management.
- Only verified account email recipients. Queued messages are skipped if the recipient email changes before sending.
- Queued -> atomic sending claim -> accepted/failed/unknown. HTTP429 remains queued with a one-hour retry delay. Timeouts/ambiguous responses are not automatically retried. `accepted` means the mail service accepted the request, not delivered/read.
- Existing immediate notification hooks and hourly cron dispatch new mail. The cron also checks expired restrictions against server permission rules before issuing recovery notifications; no browser countdown can authorize recovery.
- Existing manual support mail UI shows automatic/manual source, status and details. No polling added.

## Checks

Typecheck; eight-way concurrent idempotency; four locales; historical boundary; semantic duplicate account states; purchase totals/grants; subscription/case links; unverified recipient; quota retry; unknown-send no retry; offline recovery; unchanged credit ledger; registration/Google reward regression. All currently pass. Security scan: zero HIGH, two preexisting large screenshot warnings.

Production build, Worker tests, responsive admin checks, release version and live support-reply email acceptance will be recorded after completion.

- Existing in-app notification regression PASS: read receipts, filters, ownership, concurrent retry dedup, state transitions and historical boundary.
- Node production build PASS. TypeScript check PASS after localized presenter compatibility fix.
- Owner-only live acceptance ticket created: 业务邮件自动通知验收 · 2026-11-23 (13:20 Asia/Shanghai); pending reply after deployment. No customer restriction or financial event fabricated.

## Production acceptance

- Cloudflare release: `3e7287d8d517`; Worker version: `da404fa3-992a-40d3-a687-9ec5fa36afd0`, deployed to the existing Seedream Worker/domain/D1 identity. No migration, paid upgrade, new key, DNS change, or cron-frequency change.
- Cloudflare production build and approved homepage baseline PASS. Built Worker auth/RBAC/CSRF and automatic dispatch/replay tests PASS.
- Desktop admin list/details verified. Mobile viewport override 390x844 (browser zoom made CSS viewport 434px): list/detail controls usable and document width 417px, no page overflow. Screenshot capture under the viewport override repeatedly timed out; mobile verification used DOM/layout inspection rather than a saved visual screenshot. Override reset afterward.
- Production SEO preservation: all 287 baseline public URLs passed metadata, headings, languages, links, readable text and robots comparison.
- Initial first-event boundary used millisecond activation after a second-resolution ticket timestamp. Production activation was explicitly set to 2026-11-23T05:39:43.000Z, immediately before the owner-only acceptance event. No earlier historical events included. Future fresh installations should initialize this config before enabling event producers.
- Owner-only ticket 6731e6d6-430f-4ca6-86e4-940887c99250 received two distinct test replies (13:39 and 13:42 Asia/Shanghai), one message per reply. Both accepted by Resend and received in the owner's Gmail INBOX at 13:42:33; no real customer was contacted for this acceptance test. Ticket closed after acceptance.
- Resend IDs: 01a206ed-6d31-7eac-8e54-67f4242164a7 and 01a206ed-6e2a-777d-9c9e-c06151bf068e. Gmail IDs: 1a206ed7298880e8 and 1a206ed7202564ac. SPF and DKIM pass; From and Reply-To support@seedream55ai.com. Account locale is English, so the automatic mail is English despite the admin UI being Chinese.
- Refresh retained exactly two automatic records plus the existing manual support mail. Owner balance stayed 1,786. No payment, punishment or reward event fabricated in production; those cases verified with isolated fixtures.
- Screenshot: `.artifacts/business-email-20261123/live-email-proof.jpg`. All logs in the same artifact directory.
- Acceptance does not assert inbox delivery for every future message. Admin `accepted` explicitly remains provider acceptance; actual receipt was checked for the two owner test messages.
