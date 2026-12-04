# Seedream generation failure audit

Read-only production D1 audit, 2026-11-09 to 2026-11-15 inclusive, Asia/Shanghai. The table covers persisted image-task requests created during this window. Counts use distinct internal account IDs per category and contain no customer identifiers. Accounts can appear in several categories.

| Category        | Requests | Accounts | Debited credits | Restored credits |
| --------------- | -------: | -------: | --------------: | ---------------: |
| Success         |       11 |       11 |             141 |                0 |
| `invalid_input` |       14 |        5 |             178 |              178 |
| `safety_block`  |       14 |        9 |               0 |                0 |
| `upload_error`  |        0 |        0 |               0 |                0 |
| `provider_4xx`  |        0 |        0 |               0 |                0 |
| `provider_5xx`  |        0 |        0 |               0 |                0 |
| `timeout`       |        0 |        0 |               0 |                0 |
| `quota`         |        0 |        0 |               0 |                0 |
| `billing_error` |        0 |        0 |               0 |                0 |
| `unknown`       |        0 |        0 |               0 |                0 |
| **Total**       |   **39** |   **20** |         **319** |          **178** |

Refund reconciliation joins debit metadata `taskId` or the direct task credit reference, requires a reversed debit, and checks the sum of linked immutable replacement grants. All 14 failed debits matched exactly. The safety-rejected requests had no debit. Retained invalid-input summaries do not identify the rejected parameter. Zero stored failures in a category does not quantify client-side or preflight errors without a persisted task. Of 25 persisted requests outside the safety-block category, 11 completed and 14 failed input validation. This is a small sample and includes internal traffic.

## Model and user interface

Production `/api/studio/models` reports Seedream 5.5, Seedream 5.0 Pro and Nano Banana 2.1 enabled and configured. The current source has separate native 5.5 generation and edit endpoints. A model-directory status only verifies configuration.

The candidate displays a distinct availability state in the quote, gives a localized retry on a model-list failure, and converts the current request estimate at the Mini Pack rate. The billing API still computes the charge. Standard generation is 12 credits, standard edit with one reference is 14. Production reports a 12-credit welcome rule and email verification delivery disabled. Eligibility also depends on email verification and anti-abuse limits.

The isolated queue test exercises native endpoint selection, safe request parameters, provider completion and transparent PNG request options. The isolated debit and credit tests use no external inference. A real isolated Fal account is required to measure provider latency, actual charges and decoded output alpha. See [P1_CASE_EVIDENCE.md](P1_CASE_EVIDENCE.md).

## Native endpoint breakdown

In the same window, native 5.5 text-to-image recorded 3 successes and 12 failures; native 5.5 edit recorded 10 failures and no successes. These failure figures combine validation and safety outcomes until the per-endpoint breakdown is rerun. The remaining 8 successes used other endpoints. The native edit input rejection still requires a controlled real upstream response.
