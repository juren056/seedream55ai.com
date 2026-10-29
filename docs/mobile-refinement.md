# Mobile refinement — 2026-10-29

Owner approved the mobile audit plan: make prices visible sooner, expose all billing options, enlarge touch targets and tighten repeated homepage gaps. Preserve current theme, all indexed copy/metadata/URLs, section order, original images, model routes, authentication, prices, offers, credit rules and checkout. No DB changes.

- Pricing: phone-only 2-column wrapping choices with pressed state, minimum 44px. Retain desktop pills, current selection and mobile card swipe.
- Pricing introduction: reduce phone-only spacing and secondary heading size, keep both headings and all explanatory copy. Scope article intro spacing to pricing only.
- Header: 44px mobile controls in existing 56px bar, narrower outer padding and proportional logo; truncate brand text only if needed on very narrow screens. Keep all controls.
- Generator: 44px mobile starter/recipe/utility/count/select controls; prompt sizing and supported parameters unchanged.
- Homepage: mobile section padding 80 to 56px, feature row gaps 96 to 56px and image-copy gap 40 to 24px. No content removed or reordered.

Validate EN/ZH at 360/390/768/1440 in light/dark, all four billing options and actual product identifiers, mobile menu, model search/scroll, generator recipe handoff and existing drafts. No chargeable generation/purchase. Preserve original 120-URL SEO baseline with existing approved additions/date exceptions. Build, typecheck, security scan, preview screenshots and production smoke required before release completion.

## Acceptance evidence

- `.artifacts/mobile-review/local/report.json`: EN/ZH at 360/390/768/1440; home, pricing and sign-in/signup. Light ZH and dark EN. No document overflow or page errors; zero API mutations.
- Phone controls measured 44px; model search, navigation open/close, starter prompt fill, reload/draft preservation and synthesized Chromium card swipe passed. All four billing choices activate successfully and show their plans/prices.
- First pricing card before → after: EN 360 1029→847px, EN 390 1005→813px, ZH 360 933→770px, ZH 390 906→743px. A 360px English phone still needs a small scroll to see card content; no universal first-fold guarantee.
- At 390px, measured homepage height reduced from 19,102→18,414px EN and 17,865→17,203px ZH. All original sections, images and SEO copy remain.
- Original 120-URL SEO comparison and startup resource budgets passed. All 12 public products match pre-change prices, list prices, credits, validity and billing intervals. No paid generation, payment, schema or credential changes.
- Final `pnpm cf:build` passes with 170 prerendered public pages. The security diff contains only layout/styles, pressed state and scoped documentation/baseline hashes; no auth, payment or credit behavior changes.

Browser evidence uses emulation and synthesized touch, not physical iOS/Android devices; native keyboard, VoiceOver/TalkBack and real-user Web Vitals remain outside this verification.
