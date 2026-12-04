# Purchase recovery layout — 2026-11-29

Owner requested removing the excessive empty width in the “Continue your purchase” card, improving UI/UX and phone/desktop layout, then deploying after checks.

## Scope

Only `src/styles/purchase-assistance.css` changes. Recovery selectors are scoped to `data-purchase-assistance="recovery"`. The amber retention offer, all copy, payment state checks, stored intents, deadlines, cooldowns, recovery callbacks and provider integrations remain unchanged.

- Maximum recovery-card width is 720px, centered within its available space.
- Named inline-size container queries respond to the card's available width, so a full pricing page can put the summary left and actions right, while the narrower desktop checkout column uses the compact layout.
- On narrow cards the primary action spans the row; review and help share the footer. Title/icon spacing reserves room for the 44px close button. Body and product details use the full content width.
- Clear header, description separator, prominent plan/amount and aligned actions. Helper link also has a 44px target. Existing colors, focus indicators and reduced-motion behavior are retained; no new animation or dependency.

## Source acceptance

Artifacts: `.artifacts/recovery-layout-20261129/`.

- 64 layout scenes: English/Chinese/Japanese/Spanish × pricing/checkout × 320/390/768/1440px × dark/light. Bounded visual inspection completed. Assertions cover maximum width, text/close clearance, viewport and horizontal overflow, 44px controls, wide-container side-by-side actions and a 20px checkout heading.
- Six behavior checks: processing and expired states have no pay CTA; error retries the status check; no intent retains review/help fallback; continue reuses the original embedded session; dismiss closes without payment. No checkout creation or real payment.
- Protected homepage source/copy/image baseline passes without changing any protected hash. This CSS-only change has no schema, API, account, billing or credentials changes. Manual scoped security/performance review: no scripts, extra requests, new assets, focus traps or broad theme changes.
- Production build and compiled/live acceptance recorded below after completion.

## Published release

- `pnpm cf:build` passed, generating 420 public pages and preserving the approved homepage baseline and 416 inner-page breadcrumbs. The 420-page comparison confirms public copy, images, metadata, JSON-LD, analytics, sitemap and robots unchanged.
- Compiled-browser acceptance passed 16 four-language phone/desktop scenarios, including wide pricing-page side-by-side actions, narrow checkout layout, 44px controls, safe recovery and the unchanged amber offer. Four additional compiled scenarios confirm the checkout heading stays 18px on phone / 20px on desktop.
- Deployed the verified prebuilt assets with `pnpm cf:deploy --prebuilt --release-config .artifacts/recovery-layout-20261129/output/server/wrangler.json` to the existing Seedream Worker/domain/database/storage. Version: `8f287624-c05d-4fca-a690-d64266d3ff7e`.
- Published-site acceptance passed all 16 scenarios, with zero page errors and zero checkout-creation requests. Auth/payment state was fixture-controlled; no real order or charge was created.
- Current Creator recovery screenshots were captured from the published site's UI at 1440px and 390px using isolated test account/intent states. Evidence: `ui-acceptance.json`, `compiled-acceptance.json`, `font-acceptance.json`, `live-acceptance.json` and screenshots in the task artifact directory.
