# Shared business email templates — 2026-11-28

## Problem and scope

Automatic account/generation restrictions, recovery, payment receipts, subscription
changes and ticket replies used a separate event-only body from the seven examples
in the administrator support-mail composer. The examples could therefore suggest a
format that the automatic sender never used. Japanese and Spanish examples also
contained independently maintained placeholder fields and inconsistent wording.

## Implementation

`src/lib/support-email-templates.ts` is the shared renderer used by the admin
preview/draft and automatic business sender. All seven kinds (restored, restricted,
purchase, subscription, refund, reply, feedback) share localized introductions,
detail headings, guidance, actions, signoff and security note across EN/ZH/JA/ES.
Manual examples retain editable detail placeholders; automatic messages replace
the details with typed event facts and available owned order/subscription records.
Automatic mail never uses the example fields for missing optional records.

Account and generation events explicitly distinguish affected features. Recovery
copy no longer assumes an administrator review or promises that account login was
restored when only generation was restricted. All automatic dates use UTC, stated
before event dates. Account-related actions consistently lead to `/account-status`,
which supports users who cannot access normal settings. Ticket references remain
encoded and all generated action links stay on the configured application origin.

The five existing automatically delivered event types, eligibility, start boundary,
semantic duplicate detection, delivery claim/idempotency, quota backoff and
ambiguous-send protection are unchanged. Refund and feedback templates are shared
but do not newly enable automatic mail for those events. Authentication code/reset
messages are separate security workflows, with no corresponding composer examples;
they were inventoried and left unchanged. No database migration or customer state
change is required. Existing sent history stays immutable and is not replayed.

## Acceptance

- Seven template kinds × four languages: shared subjects/prose, localized links,
  no unresolved automatic placeholders and internal-only destination validation.
- Real automatic renderer: account/generation recovery and restrictions, payments,
  subscriptions and support in all four languages, including missing optional DB
  records, explicit UTC, and the admin-template mapping.
- Existing in-memory delivery regressions: concurrency, semantic deduplication,
  historical boundary, verified recipients, exact payment totals/grant expiry,
  quota backoff, unknown-send safety and changed recipient handling.
- Production artifact and release evidence: `.artifacts/email-template-unification-20261128/`.

Release pending final build, security gate and live verification.

## Released and verified

All acceptance gates passed: TypeScript, four-language template parity, actual business renderer/delivery regressions, manual support-mail regression, and the compiled Worker cron/auth/RBAC/CSRF/idempotency tests. The stale-send test fixture now backdates completedAt as well as createdAt, matching the real timeout clock; runtime sending behavior was unchanged. No real test emails were sent.

The production build generated 420 public pages and passed source/built homepage guards. Comparison with the previous release found unchanged titles, H1s, descriptions, canonical URLs, OG images and sitemap. Security scan: zero HIGH, two pre-existing oversized screenshot MEDIUM findings under .taste-skill/ui-audit-20261120; no commit performed.

Deployed to seedream55ai-com / seedream55ai.com with version 1258b5f2-6cba-46ae-b48c-39930b831d78. Authenticated production Chrome verified all 28 template/language combinations, including localized titles and action URLs. Chinese restriction preview retained for the owner. Preview widths 390/768/1440 showed no horizontal content overflow (337/477/470 CSS pixels respectively), and the temporary viewport override was reset. Existing historical mail rows remain intact; no customer messages were replayed.
