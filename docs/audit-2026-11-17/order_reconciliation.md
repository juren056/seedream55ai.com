# Order reconciliation �� partial

Read-only D1 query on 2026-11-17: candidate ending dd19h1 is USD 2.99, status created, Stripe live Checkout Session present. Internal test ending ghi0d4 is USD 10.99, status created, live Session present; exclude it from customer sales. Raw object mapping retained only in local .artifacts/audit-nov17/order-query.json.
Stripe terminal state remains HOLD: created does not establish paid, failed, or expired. Two November 9 USD10.99 paid orders must also be excluded per owner-supplied audit; current ownership mapping not independently verified.
Mock provider tests passed hosted/embedded payloads, signed delayed payment events and subscription metadata. These are NOT Stripe Sandbox end-to-end evidence. Sandbox, isolated DB and real payment-object reconciliation remain required.
