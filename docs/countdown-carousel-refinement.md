# Pricing countdown and showcase stability — 2026-11-17

Owner requests a more visible/decorative membership countdown, an email-login Google-verification notification, and correction of homepage image flashing.

Implemented scope: a cyan/lilac ticket-like membership promotion with large discount, separate hour/minute/second faces and clear first-payment, pack-exclusion and renewal conditions. It uses the existing server-anchored personal deadline; guests/expired accounts do not receive an artificial timer. Existing checkout amounts and eligibility are unchanged. EN/ZH/JA copy added.

Carousel root cause: keys combined image ID and relative slot, so every completed move remounted every image. Shared ready-image fade then replayed from transparent. The showcase now uses stable image plus absolute-cycle identity; only the offscreen outgoing/incoming card is replaced. A scoped continuous index option preserves identities when looping, without changing the credit-offer carousel's default wrapped index. Ready showcase images do not replay the fade. Image assets/content/order, motion timing, pause, keyboard/swipe and reduced-motion intent stay intact.

The Google-verification request is awaiting clarification (Google account linking vs CAPTCHA vs email verification). No authentication behavior has been changed for that item.

Design context: preserve current owner-approved cyan/purple Seedream identity and system font (newer than stale banana/yellow DESIGN.md). Mechanical design detector returned no findings. Before capture: `.artifacts/pricing-countdown-before.png`. Production build and browser acceptance in progress; no deployment performed for this task.

Validation: production build and 307-page prerender passed; TypeScript passed; security scan clean (304 files, including previous work). Mechanical design detector returned no findings. Reviewed EN 1440px, ZH 390px and JA 768px screenshots; no horizontal overflow and timer decreases against the existing server clock. The site's existing dark shell remains in place even when the fixture requests a light theme. Only the authorized pricing block and scoped showcase fade CSS baseline hashes were refreshed after visual review; no baseline copy/asset changes.

Browser behavior acceptance verifies retained image DOM identities through 16 manual movements including wrap, and no loaded-image fade animation. Existing automatic promotional dialogs in the seeded account fixture must be dismissed before control testing. The full reusable test is scripts/tests/countdown-carousel-browser.py; evidence includes `.artifacts/countdown-carousel-{build,types,security,browser}.log` and `.artifacts/carousel-behavior.log`.

Released independent items 1 and 3 to production as Cloudflare version `a6f2bab2-6ad9-4eed-bb79-daaf4be10bae` using the reviewed prebuilt artifact. EN/ZH/JA home, pricing, sitemap/robots and permission guards pass live HTTP checks. Live entry JS and countdown CSS hashes match the reviewed artifact. No database migration, payment or generation performed. Item 2 remains pending the owner's clarification of Google verification; no login prompt or persistent Google reminder has been introduced.

## Showcase image/frame fit — 2026-11-17

The owner supplied the brand typography collage `prompt-9ef2b6fd08eb84eb` (1200 x 670). The shared image skeleton forced `object-fit: cover !important` inside a 3:4 button, with caption overlaid on the image. A separately positioned focus frame still used old fixed top/bottom geometry. This cropped the horizontal collage and produced uneven framing.

The scoped fix uses contain for showcase media, reserves a separate 96px caption row, and compacts landscape cards using their recorded image ratio while capping tall images at the gallery maximum. Both the active card and decorative focus frame center vertically and share the active image ratio and responsive spotlight scale; the frame adds 8px on each side. Existing stable carousel keys, pause/navigation, imagery and click behavior are retained.

Validated the final built gallery at 1440px and 390px with the exact supplied collage plus portrait and square images, over 20 manual moves: object-fit contain, no image/caption overlap, centered 8px focus-frame spacing, landscape media height matching its natural aspect ratio, and image DOM retention on every move. Production build and protected homepage baseline passed. Scoped baseline hashes updated only for the reviewed carousel component and nov10 UI stylesheet. Deployed version b2433785-5aa5-436c-a543-396a9ea29b8c; live JS/CSS asset hashes and public-page/API smoke checks passed.
