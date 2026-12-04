# Feedback rewards require human review — 2026-11-22

Owner approved replacing immediate feedback rewards with content screening,
manual review, requests for more detail and a one-time grant after approval.

## Behavior

- No new popup triggers or eligibility/frequency/visibility/offer changes.
- New submissions require specific text: 15 CJK characters or 8 words, with
  blank/repetition screening. This is an initial screen, never a usefulness score.
- All accepted new submissions create one ticket and remain `pending`, without
  granting credits. Positive and negative feedback use identical reward rules.
- An administrator with the existing admin gate and `admin.credits.write` can
  approve, request details, or reject with an audit reason. Review state is separate
  from ticket open/replied/closed state.
- Owners can supplement a `needs_changes` submission in My tickets and resubmit
  to pending, including reopening a closed ticket. Other users cannot access it.
- Review panel shows current text, state, amount and last review note. Admin
  requests include the viewed text; stale content cannot be approved silently.
- Rewards preserve the invitation's configured amount (default 10). Validity is
  snapshotted at submission (default 30 days) and starts on approval.
- Previously rewarded records remain rewarded. No backfill, revocation or extra grant.
- Existing unique transaction `feedback:first-generation:<userId>` remains.

## Persistence and security

No schema migration. Existing free-text feedback status and ticket metadata store
review policy, expiry snapshot and audit details. D1's transaction shim is not an
atomic transaction, so production submission/review use atomic D1 batches.
Conditional writes guard current status and content. Credit, audit and rewarded
state commit together; a failure rolls back the entire batch. The original reward
geo guard is preserved. Existing credits, registration/Google rewards, payments,
refunds, moderation and other retention mechanisms are untouched.

Tests: `scripts/tests/feedback-review.test.ts` uses isolated in-memory SQLite with
a D1-compatible atomic batch adapter. Covers screening, positive/negative concrete
feedback, no immediate grant, concurrent submissions, ownership, requests for more
detail, stale content, rejected feedback, batch rollback, eight concurrent approvals,
unique reward/audit, saved validity, and historical rewards with low-quality text.
Evidence: `.artifacts/feedback-review-20261122/`.

## Final validation and deployment

- Production build, typecheck and source homepage guards passed.
- EN/ZH × desktop 1440/mobile 390 × light/dark: all eight browser scenarios passed
  request-details → owner supplement → pending → approve → credits-issued state.
  Buttons reject empty review reasons/short supplements; no JS errors or page overflow.
- All 317 public-page SEO metadata sets, sitemap and robots match the preceding release.
- Security scan: zero high findings; two pre-existing large audit images.
- Final release `0a4a0c4afe3a`, Worker version
  `7009d05e-9c95-4aee-b5fb-dec209ff21be`, Seedream production identity only.
- Live admin GET acceptance verified the historical `No.` feedback still shows its
  original 10-credit reward with no grant controls. The generic rewarded label is
  “Credits issued” / “已发奖”, avoiding a claim that legacy feedback was manually approved.
- No production feedback submissions or grants were performed during verification.
- No schema migration or reward backfill required.
