# Black Friday presentation — 2026-11-26

Owner selected: retain the existing first-term 50% membership offer; change only Black Friday presentation. Earlier instruction authorizes deployment after verification.

References reviewed: ElevenLabs https://elevenlabs.io/black-friday-promo (compact offer ribbon and explicit renewal terms); Higgsfield https://higgsfield.ai/pricing (pricing-focused seasonal treatment); Adobe https://www.adobe.com/offer-terms/ff-special-offer (clear introductory versus renewal terms).

Scope: black/gold membership ribbon, guest information card in pricing, existing account countdown card skin, and discounted membership badges. English, Chinese, Japanese and Spanish copy. Existing campaign carousel, dismissal, membership eligibility, personal 24h clock, checkout prices, first-cycle coupon, renewal prices, and pack exclusion are untouched. No new popup. No global sale countdown. The guest card uses existing eligibility/scope copy.

Presentation window: 2026-11-26 00:00 through 2026-12-01 00:00 Asia/Shanghai (exclusive end); after November 30 the normal design returns automatically. This date gates presentation only; it never resets or shortens an account offer. Client starts with nonseasonal markup to match prerender hydration, then checks date on mount, once per minute and on visibility changes.

Protected baseline changes are limited to the reviewed pricing and membership ribbon blocks. No generator, model, photographic composition or popup behavior changes.

Validation: existing welcome-offer suite passed including immutable deadlines, concurrent/repeated login, expiry, pack exclusion, monthly/yearly rounding, first-cycle/renewal coupon, no stacking, hosted/embedded checkout. No real payment was submitted. Browser, build and production results recorded below after completion.

Visual review completed: 72 combinations of preview/active/expired, en/zh/ja/es, 390/768/1440 and light/dark passed. Mobile active card changed to a single column after screenshot review to avoid narrow wrapped offer copy. The normal appearance returns after the seasonal window while the active offer remains rendered. Tests use synthetic browser responses for account states; no account or payment mutation. Production `pnpm build` passed, 315 public pages prerendered. Security scan: 0 high, 2 pre-existing oversized screenshot warnings. No commit performed.

Release completed: `pnpm cf:build` and `pnpm cf:deploy --prebuilt` passed all source/built homepage guards. Cloudflare version `f2640d8d-d738-452f-9b72-c38725f2f0b1`, domain https://seedream55ai.com. Final Cloudflare assets passed all 72 synthetic state/locale/viewport/theme browser cases without source CSS injection. Live real public API/guest checks passed for four locales, including seasonal card/ribbon, login CTA, no guest countdown, one H1/canonical and no runtime errors. Live payment regression: 24 locale/viewport/theme cases, 17 loaded icons including Alipay/WeChat, three rows, no removed explanatory paragraph. Evidence: `.artifacts/black-friday-20261126/` and `.artifacts/payment-icons-cf/live-results.json`.
