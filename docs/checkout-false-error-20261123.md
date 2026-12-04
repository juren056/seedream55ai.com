# Checkout false error alert — 2026-11-23

## Cause and change

The live /zh/checkout?product=creator_monthly page showed a generic red failure and hosted fallback above a successfully mounted Stripe embedded Checkout. The iframe already contained card number, expiry, CVC, billing fields and subscription submission.

Checkout passed `localizeNotice(undefined, undefined, 'error')` to its error prop when all requests succeeded. The formatter deliberately returns a generic error for an empty value in error mode. The fix gates localization on the presence of a real checkout error. Genuine failures retain their localized retry/fallback UI. No Stripe API/config, prices, promotions, payment methods, callbacks, credits, rewards, retention or database changes.

## Validation

- Typecheck PASS.
- Existing embedded/hosted provider, callback, subscription metadata, Alipay, signed event and Spanish locale regression PASS.
- Isolated execution of the actual Checkout block across EN/ZH/JA/ES: success has no error and keeps its embedded payment form; real API/network failures remain visible. No payment requests made by the test.
- Security scan: zero HIGH; two preexisting oversized audit screenshot warnings.
- Production build and live acceptance pending.

## Release and live acceptance

- Release c55dba2cd01b; Worker version 0bea70c3-421d-484a-a3cb-2e1fe2d5fc7e. Cloudflare production build, 315 static pages and approved homepage baseline PASS.
- 287 public URLs SEO preservation PASS.
- Live desktop checkout verified: no false error or hosted-fallback prompt; Stripe card number, expiry, CVC and subscription button render on seedream55ai.com/zh/checkout. First post-deploy iframe load stalled without a console error; one reload rendered the complete Stripe form. This external loading observation is separate from the corrected deterministic false-error bug.
- Mobile override 390x844 (434 CSS pixels at browser zoom): no alerts, page width 417px and embedded form width 368.89px; card inputs and subscription button available. Override restored.
- No card details entered, no subscription button clicked, no real charge. Loading checkout created normal pending sessions using existing behavior.
- Screenshot: .artifacts/checkout-error-20261123/desktop.jpg.
