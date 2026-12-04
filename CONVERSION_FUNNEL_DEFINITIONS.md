# Seedream conversion funnel definitions

Account, browser user, visit, checkout session, order and credit grant are distinct units. GA4 measures observed browser activity. Payment and credit records use production D1 order and ledger data. No exact cross-system conversion rate is calculated without an event-level join and internal traffic filters.

| Event                                                                | Source and trigger                                                 | Deduplication or gap                                                                                          |
| -------------------------------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| `landing_view`                                                       | Client, first home mount                                           | One per mount                                                                                                 |
| `generator_ready`                                                    | Client, configured model and computable quote                      | One per model and operation per mount                                                                         |
| `prompt_started`                                                     | Client, first editor input                                         | Content omitted                                                                                               |
| `generate_clicked`                                                   | Deliberate submit intent                                           | Repeated user actions are distinct                                                                            |
| `generate_success`, `generation_failed`, `generation_safety_blocked` | Client observing task result or terminal preflight outcome         | Terminal path de-duplicates task observation in session. Use D1 for persisted failures and refunds.           |
| `pricing_exposed`                                                    | Pricing cards entering viewport                                    | One per visible product family per mount                                                                      |
| `mini_pack_exposed`                                                  | At least half the pricing or first-result Mini card is in viewport | Once per mounted card; tagged by placement                                                                    |
| `credit_pack_clicked`, `subscription_clicked`                        | User chooses an actionable offer                                   | Product ID and placement                                                                                      |
| `login_required`, `login_success`                                    | Checkout login action and completed authentication                 | Authentication method only where available                                                                    |
| `checkout_page_view`                                                 | Product resolved on checkout page                                  | Once per product per mount                                                                                    |
| `checkout_started`                                                   | Checkout session creation path                                     | This is a creation-path event, separate from an offer click                                                   |
| `checkout_session_created`, `checkout_session_failed`                | Client observes checkout API response                              | Authoritative creation count uses D1 `payment_session_id`                                                     |
| `stripe_form_loaded`                                                 | Embedded Stripe form load                                          | Browser signal; settlement requires provider confirmation                                                     |
| `payment_success`, `credits_granted`                                 | Provider-verified settlement and committed ledger grant in D1      | GA4 delivery of these authoritative stages is still missing; GA4 cannot infer them from a checkout return URL |

PII fields, prompts, uploaded image URLs, raw order numbers and tokens are excluded from analytics. The current normalization tests cover this boundary. D1 aggregate results include the checkout-account split and paid internal orders without transmitting identifiers.

## 2026-11-09–15 observed baseline

| Stage                          | Events or records | Distinct users or accounts |
| ------------------------------ | ----------------: | -------------------------: |
| GA4 `pricing_view`             |                40 |                         17 |
| GA4 `pricing_exposed`          |                11 |                          3 |
| GA4 `checkout_started`         |                11 |                          3 |
| GA4 `checkout_page_view`       |                 1 |                          1 |
| GA4 `checkout_session_created` |                 1 |                          1 |
| D1 persisted checkout sessions |                11 |                          2 |
| D1 non-admin checkout sessions |                 1 |                          1 |
| D1 paid orders                 |                 2 |            1 administrator |
| D1 paid non-admin orders       |                 0 |                          0 |

The GA4 report showed aggregate events, not a joined session cohort. Paid orders were two Stripe Flex purchases from an administrator, USD 23.08 combined gross recorded charge. That sum is excluded from ordinary-customer revenue here. New DebugView and a full real Stripe test-mode receipt require isolated test credentials. The authenticated mocked provider, correct amount and signed webhook replay are covered by the repository's existing fixture tests.

Both paid baseline orders matched exactly one posted payment credit grant. D1 records 900 granted credits in total (450 per order). This reconciles the account-side ledger; it does not turn internal orders into customer revenue or provide a browser-to-order join.

The current isolated Worker checkout replay created a mocked embedded Mini session at USD 2.99. It kept the order pending before confirmation, then reconciled exactly one paid order and one 100-credit grant after the callback and two deliveries of the same signed event. See `.artifacts/acceptance-20261116/mini-receipt-fixture.json`. This is end-to-end application verification at the provider boundary, with external provider network blocked.
