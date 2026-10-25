# Fifteen-scene homepage validation — 2026-10-25

The owner-approved scene plan in `seedream55-scenario-plan.md` is implemented in
the existing homepage composition. Fifteen new original artworks occupy fifteen
distinct permanent slots: 4 generator previews, 3 transformations, 4 capability
cards and 4 use cases. Each has a full WebP and 640/384-pixel variants.

## Completed checks

- `pnpm build`: passed with the Cloudflare module preset and isolated build/output
  directories. All 1,532 public pages and eight agent documents prerendered.
- TypeScript `tsc --noEmit`: passed.
- `verify-homepage-scenarios.ts`: passed; unique scene IDs, artwork hashes,
  responsive files, group counts and task-specific selections.
- Source and built `verify-homepage-baseline.mjs`: passed.
- `test:homepage-showcase`, `test:auth-navigation` and dynamic translation registry
  verification: passed. The large existing prompt library remains intact.
- Local Worker browser review: English dark at 1440px, Chinese dark at 390px,
  English light at 768px and Chinese light at 390px. All fifteen images loaded in
  every view, with no horizontal overflow or browser script errors.
- All fifteen task buttons verified in Chromium: exact task prompt, Seedream 5.5
  selection, correct operation and aspect ratio, empty reference-image list.
  No paid generation, checkout or upload requests were made by these clicks.
- Sign-in, sign-up, pricing and the product-photo article returned 200, with no
  browser script errors or horizontal overflow at 390px. Anonymous session
  lookup returned 200.
- Security scan and manual diff review cover the homepage changes. No new API,
  provider, authentication, payment, credit or database implementation is added.

## Review artifacts

Local evidence lives under `.artifacts/scene-refresh/`:

- `qa-report.json`: browser results; `qa.log` includes all fifteen button checks.
- `homepage-dark-en-1440.png`, `homepage-dark-zh-390.png` and the two light-theme
  captures: complete pages after closing the existing timed creation dialog.
- `features-desktop.png`, `features-mobile.png`, `capabilities-desktop.png`,
  `capabilities-mobile.png`, `usecases-desktop.png`, `usecases-mobile.png`:
  section review captures.
- `build-complete.log`, `prerender-complete.log`, `typecheck-result.txt`:
  production build and type-check evidence.

## Scope and limits

This batch replaces scene content and its task handoffs. Existing typography,
colors, spacing, navigation, pricing, FAQ, icons and business behavior remain.
It does not implement the earlier full-site screenshot reconstruction or claim
pixel-level equivalence to that reference.

These artworks were generated with the built-in image tool; their provenance is
recorded separately. They are not evidence of Seedream API quality. Real paid
generation, successful customer login, checkout and webhook delivery were not
executed for this content-only batch. No production database migration is needed.

This validation describes the local production artifact; it does not claim that
the fifteen-scene batch has been deployed to the public domain.
