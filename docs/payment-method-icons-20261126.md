# Payment method display audit — 2026-11-26

The owner requested checking the actual Stripe configuration and adding all missing enabled payment marks, including Alipay. The production D1 public key matches the Marcus Stripe account public key; the separately named seedream55ai account has different settings and is not the source for this display audit. No secret key was revealed or changed.

Observed enabled methods: card, Alipay, WeChat Pay, Apple Pay, Link, Kakao Pay, Naver Pay, PAYCO, Samsung Pay, MB WAY, Bancontact, EPS. Card details name Visa, Mastercard, American Express, China UnionPay, JCB and Cartes Bancaires. These produce 17 distinct displayed marks.

Google Pay, iDEAL/Wero and SEPA are disabled in the actual account and are removed from the display. Discover, Diners Club and eftpos were inherited from reference screenshots without account-specific support evidence, so their marks are no longer advertised. No Stripe switches or checkout business rules were changed.

The existing subscription products explicitly request card payments; prepaid monthly membership requests Alipay; credit packs allow Stripe's eligible dynamic methods. Enabled in the account does not mean available for every currency, region, device or purchase type. This work verifies configuration and presentation, not a paid transaction.

Layout remains three rows (6/6/5), with no More button or footer availability sentence. Local SVGs include source attribution. Verification and release logs are in .artifacts/payment-icons-\*.
