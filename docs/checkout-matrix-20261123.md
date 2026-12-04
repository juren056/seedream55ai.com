# Other plans and mobile checkout acceptance — 2026-11-23

## Scope and result

Read-only/payment-opening acceptance against the existing deployed checkout fix. No production source/config/price/discount/billing/reward/retention changes and no deployment required. No card entry, wallet authorization, subscription confirmation or real charge. Opening checkout creates normal pending orders/sessions under the existing implementation; these test openings were not deleted or relabeled.

All 30 active catalog SKUs were opened through the live Stripe embedded Checkout, including all slider variants: 3 credit packs, 9 monthly card subscriptions, 9 yearly card subscriptions, 9 Alipay prepaid monthly memberships. Each displayed its expected Stripe amount and relevant submit/continue button, with no generic false-error alert or hosted fallback prompt.

Live account has no active welcome discount; standard totals were verified live. Isolated provider fixtures tested all 30 SKUs both with standard and welcome-offer pricing (60 cases) and preserved amounts, discount coupon handling, payment methods and subscription/payment modes. Existing callback/provider regressions also passed. This does not claim a real discounted charge was executed.

## Responsive coverage

Chrome viewport emulation, not physical iOS/Android devices. Initial override 390x844 at the browser's 90% zoom yielded 434 CSS pixels; page width 417 and frame width ~369, with zero page alerts. All standard SKU payment forms were checked at this mobile breakpoint (Starter base checked before/after the override). Final narrow-screen check adjusted override to produce 390 CSS pixels: page width 373, embedded frame 325.33, no alerts/overflow. Viewport override reset.

## Important exceptions

- Alipay forms render in the current page, but Stripe explicitly states authorization continues on another page after clicking Continue. No wallet authorization performed; cannot promise the entire wallet flow stays on the site.
- The independent $0.99 Seedream image-pack activity is not in the 30-item standard catalog. Code inspection shows it still uses hosted Checkout (`src/modules/payment/seedream-image-pack.ts` openSeedreamPackCheckout and `src/blocks/seedream-image-pack.tsx` location.assign). Its eligibility, purchase limits and retention behavior were preserved. Do not report it as embedded.
- Availability of the form is not evidence of a completed settlement or bank authorization. No actual money moved.

## Evidence

`.artifacts/checkout-matrix-20261123/live-results.json` contains per-SKU visible UI amounts and results.
`.artifacts/checkout-matrix-20261123/catalog-test.log` contains the 30-SKU pricing/provider regression.
`.artifacts/checkout-matrix-20261123/verified-checkout.jpg` captures the final prepaid checkout.
