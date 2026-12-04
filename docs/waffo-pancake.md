# Waffo Pancake production setup

Seedream uses the official `@waffo/pancake-ts` SDK for authenticated hosted checkout. Stripe remains the default. Waffo checkout is off until enabled in **Admin → System settings → Payment → Waffo Pancake**. No database migration is required.

1. In the [Waffo dashboard](https://pancake.waffo.ai/dashboard), select store `STO_2Y1XyC6Sbnp9bSyeXzU1oT` under merchant `MER_1WoySQYamirLvmMF3sEyiw`. Obtain its **production** RSA private key. Set the Worker secret `WAFFO_PRIVATE_KEY` with Wrangler, or put the PEM into the masked admin field with line breaks represented as `\n`. Never paste the key into chat or commit it. The Worker secret is preferred when configuration encryption is unavailable.
2. Create and publish products in Production. Configure the same USD price and billing interval as the website. Use one-time products for credit packs and recurring products for memberships. Disable trials and leave self-service plan switching off; plan changes are not integrated. Set the tax category appropriate for the product in Waffo.
3. Enter a JSON object mapping the local SKU to each published Waffo Product ID, e.g. `{"credits_boost":"PROD_…"}`. Only mapped products can display Waffo. The server also checks the store, product type, published price and interval before opening checkout. Use Stripe for account welcome discounts and Alipay prepaid memberships.
4. Under the selected store’s **Settings → Webhooks**, add a **Production HTTP** webhook with URL `https://seedream55ai.com/api/payment/notify/waffo`. Subscribe to `order.completed`, `subscription.activated`, `subscription.renewed`, `subscription.recovered`, `subscription.canceling`, `subscription.uncanceled`, `subscription.canceled`, `subscription.past_due`, and `refund.succeeded`. Webhooks, not the return link, confirm payment. The SDK verifies signatures and the site checks the store and environment.
5. Run **Test** in the Waffo settings group (read-only). Before enabling production sales, run the checkout lifecycle in a non-production environment with Waffo test credentials. Confirm that a repeat webhook does not duplicate credits and that a refund adjusts the original order. Enable the admin toggle only after these checks pass.

| Site SKU            | Type     | Published USD price |
| ------------------- | -------- | ------------------: |
| `credits_boost`     | One time |                2.99 |
| `credits_flex_v2`   | One time |               10.99 |
| `credits_power_v2`  | One time |               25.99 |
| `starter_monthly`   | Monthly  |                7.99 |
| `creator_monthly`   | Monthly  |               18.99 |
| `pro_monthly`       | Monthly  |               44.99 |
| `starter_yearly_v2` | Yearly   |               91.70 |
| `creator_yearly_v2` | Yearly   |              203.90 |
| `pro_yearly_v2`     | Yearly   |              458.90 |

The catalog in `src/config/pricing.ts` is authoritative. Subscription credits are granted on successful payment. Annual payments use the existing monthly installment schedule. Disabling the toggle pauses new Waffo purchases while preserving webhook processing and billing for existing customers; keep credentials and the webhook in place.

References: [Waffo integration skill](https://docs.waffo.ai/zh/integrate/skill), [Waffo webhook reference](https://docs.waffo.ai/api-reference/webhooks).
