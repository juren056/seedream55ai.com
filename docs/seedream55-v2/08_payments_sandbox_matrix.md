> UTC: 2026-11-18T01:30:35.307818+00:00
> HEAD: `81f3316f1fade2a52989432d259f8d1b9230b3d0` **plus dirty working tree; not a production source SHA**
> Environment: Windows local source, in-memory SQLite/D1 adapter, fixture browser; production public reads only.
> Scope: seedream55ai.com only. Evidence: code + local tests; no paid inference, live payment, migration or deployment.

# Payments matrix

Existing test:generation-purchase, test:credits and test:fal-webhook passed locally. Their evidence is mock/fixture, not Stripe Sandbox invoice evidence. User previously reported Sandbox configured; no independently verified isolated test project/DB was found in this execution. No real checkout, charge, renewal, refund, dispute or production order creation was attempted.

| Scenario                                   | Execution                    | Evidence / gap                                                       |
| ------------------------------------------ | ---------------------------- | -------------------------------------------------------------------- |
| No explicit product checkout               | Existing regression PASS     | Current code returns no selected-product intent; no production probe |
| Repeat generation debit/refund             | SQLite/D1 fixture PASS       | Actual ledger services, one debit / one refund                       |
| Mini/Flex/Power, memberships               | Read-only price snapshot     | No product ID/price changes                                          |
| $0.99 eligibility/3x cap                   | Code review / existing tests | No new Sandbox paid session                                          |
| Half-price first invoice then full renewal | SKIP                         | Isolated Stripe invoice evidence needed                              |
| Failed payment, refund, dispute            | SKIP                         | Isolated order+credit+entitlement reconciliation needed              |
| Duplicate/late payment webhook             | Existing mock coverage       | Full Stripe delivery replay still required                           |

Do not label BILL-03/04/05 VERIFIED on these fixtures alone.
