# Queue progress and counts — 2026-11-30

Owner request: add a progress bar and the number of users ahead to the queued image preview. This is a status-display change; current entitlements, scheduling delays, dispatch leases, credits and provider submission rules remain unchanged.

## Data and semantics

- For persisted local pending image tasks, count distinct other users with earlier still-pending local queue requests, excluding deleted tasks and tasks already submitted to a provider. Timestamp ties use task ID for deterministic ordering. This is a snapshot of earlier waiting requests, not a serial FIFO completion promise; the visible caption explains the basis.
- Waiting progress is elapsed time in the existing persisted waiting window, clamped to 0–100. It is explicitly labeled waiting-stage progress and is not invented image-generation progress. Reload does not create a new deadline.
- When a provider reports IN_QUEUE, use its reported queue position as tasks, never relabel tasks as people. Missing/invalid positions remain unknown; show an indeterminate bar and checking text. Never fabricate queue numbers.
- Once processing begins, remove queue metrics and show the existing generation state. The preview header now agrees with the queued state.
- Only aggregate count/progress is public. Other account IDs, prompts, queue provider parameters and internal scheduling policy remain private. Existing authenticated task-ownership checks precede the count lookup.

## Implementation

Core queue snapshot query: src/core/ai/image-queue-status.ts. Shared view types and progress calculation: src/lib/image-queue.ts. Props-only UI: src/components/generation-queue-progress.tsx. Generator wires compiled translations for English, Simplified Chinese, Japanese and Spanish. Reduced-motion preferences disable animated indeterminate travel.

The owner's scoped request authorizes refreshing only generator, generator CSS and image-service hashes in the homepage baseline. Public composition, assets, existing copy, popup mechanisms, payments and scheduling rules are preserved.

## Validation

Isolated D1 tests verify distinct-user counting, timestamp ties, count updates, deleted/completed/processing/provider-task exclusions, malformed payloads, privacy and bounded progress; zero real model calls or orders. Browser fixture checks all four locales on mobile and desktop, refresh retention, changing counts, provider/unknown states and processing transition. Evidence is in .artifacts/queue-progress-20261130. Full build and type checks are recorded there separately.

This change has not been deployed. Earlier prepared purchase-dialog and concise-cost changes remain in the working tree and are included in a full source build; no deployment is performed by this task.

## Recorded results

- Queue snapshot tests: passed.
- Existing scheduling/admission regression: passed; eight concurrent dispatch attempts still produce one provider call.
- TypeScript: passed.
- Browser checks: eight cases, four locales × 390/1440; no page errors.
- Security scanner: no HIGH findings; two MEDIUM large-image warnings concern pre-existing .taste-skill/ui-audit-20261120 PNG files outside this change. Manual scope review confirms bound SQL, existing ownership checks and aggregate-only disclosure.
- Initial complete Cloudflare build: passed with 420 pages, homepage and breadcrumb checks. Final English/Spanish label wording also passed a complete rebuild: 420 pages, approved homepage source/copy/image checks and all breadcrumb checks. The deployable artifact is .artifacts/queue-progress-20261130/output; not deployed.
