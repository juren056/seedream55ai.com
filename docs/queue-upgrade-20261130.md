# Queue acceleration purchase prompt — 2026-11-30

Owner explicitly requested execution of the reviewed plan: offer purchased credits or membership as a way to skip the site's existing unpaid waiting stage. The request authorizes the inline CTA and a user-initiated queue-purpose variant of the existing purchase dialog. It does not authorize new discounts, automatic popups, changed eligibility/delays or provider priority guarantees.

## Behavior

- Show a compact benefit and “Start sooner” button only for authenticated tasks with a server-reported local waiting snapshot. Provider-stage waits, processing and completed tasks have no acceleration claim.
- Reuse GenerationPurchaseDialog with its existing credit-pack/monthly products and prices. Queue-purpose mode removes the insufficient-credit summary and per-generation request estimates, because the existing task has already been admitted/debited. Default generation-purpose behavior remains unchanged. No additional offer or discount is created.
- Before checkout, refetch the task. If it has already left local waiting, close the stale chooser instead of selling acceleration on obsolete state. A pending checkout guard prevents overlapping confirmation clicks.
- Save the existing task and current workbench settings into the existing per-user active-task storage. Return to the same internal route with a validated queue_task marker; consume this marker when restoring that exact stored task. Remove the old generation=resume marker and stale generation-purchase intent to avoid automatic resubmission.
- Both direct checkout and “view all plans” preserve this existing-task return path. Payment cancellation or delayed settlement keeps the current waiting task and deadline. Confirmed purchased credits or active membership are checked by the existing server dispatcher; the same task can then leave waiting early through its original conditional lease. The client never grants rights or starts another task on return.
- If the task starts while the chooser is open, close the queue-purpose chooser. Explicit-close handling and generation-purpose initialization clear queue-purpose state; existing generation-purchase behavior is preserved.

## Scope and implementation

New safe return-path helper: src/lib/queue-purchase-return.ts. Existing generator wires localized content into the props-only GenerationQueueProgress. GenerationPurchaseDialog gains an optional purpose with generation as its default. New copy is in all four flat locale message files. Existing prices, credit consumption/refund, queue counting/dispatch rules and other popup triggers are unchanged.

Only authorized generator, generator CSS and generation-purchase-dialog hashes are refreshed in the homepage baseline. This scoped manual-purchase addition does not change public homepage composition, imagery, SEO, protected pricing or unrelated popups. The separate B retention-artwork prototypes are not mounted by this task. No database migration.

## Validation evidence

.artifacts/queue-upgrade-20261130 contains isolated D1 scheduler tests, safe return-path tests, four-language mobile/desktop purchase and return simulations, original generation-paywall regression, type checks, security review and complete build logs. D1 tests verify both a new purchased-credit grant and a newly active membership release an existing task before its deadline, with eight concurrent return polls producing one provider call per task. No real orders, model calls, emails or production grants are created.

Deployment has not been run. Final test/build outcomes are appended after completion.

## Completed checks

- Safe existing-task return helper tests passed, including four locale prefixes, removal of generation=resume, mismatched task IDs and unsafe URL rejection.
- Isolated D1 tests passed for new paid-credit and membership rights, before-deadline release and eight concurrent polls producing one submit; existing admission/refund/exemption regression also passed.
- Eight queue-upgrade browser cases passed (four languages × mobile/desktop), including manual opening/closing, accurate purpose-specific chooser, direct and all-plans return, canceled/unsettled return, funded return without new creation calls, provider-stage suppression, stale chooser auto-close and a task starting immediately before product confirmation.
- Eight original generation-paywall browser cases passed: cost summary, both purchase modes, exact chosen SKU and preserved draft/generation-resume behavior.
- TypeScript passed after regeneration with the project's normal no-declaration Paraglide output.
- Full-worktree security scan: no HIGH findings; two MEDIUM large-PNG warnings are pre-existing .taste-skill/ui-audit-20261120 files outside this request. Manual scope review confirms existing server ownership/entitlement checks remain authoritative, redirect paths stay internal, and return never invokes task creation.
- Browser fixtures have HMR disabled to isolate acceptance from generated-file rewrites during production compilation. No live customer state, order, provider request or credit grant was changed.

The full Cloudflare build result is recorded separately in build.exit/build.log; no deployment has been executed.
