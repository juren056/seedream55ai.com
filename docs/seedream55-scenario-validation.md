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

## Production release

The owner explicitly requested publication after local acceptance and authorized
automatic deployment of future completed changes to this Seedream project, after
the necessary build and verification checks. Destructive data operations remain
subject to explicit review.

Published on 2026-10-25 to `https://seedream55ai.com/`:

- Application source: `7e23b1e`.
- Cloudflare version: `020aea8d-4029-4744-a800-aa4248b68558`, serving 100%.
- Guarded `pnpm cf:deploy --prebuilt --release-config ...` completed successfully.
- Runtime `x-app-version` confirms `7e23b1e`.
- All 45 scene WebP files match the local artifact byte for byte; all fifteen
  permanent scene slots are present in the public homepage.
- The same four viewport/theme/locale reviews and fifteen button handoffs pass on
  the public domain. Sign-in, sign-up, pricing and the article return 200 without
  browser script errors or mobile overflow.
- Anonymous admin, generation and checkout requests are denied by the application
  envelope. Session lookup, robots, sitemap, agent document and favicon return 200.
- The `www` domain redirects with 301 and preserves paths and query strings.
- No pending D1 migrations; no schema changes or secret rotation performed.
- The original Nano Banana Worker remains at
  `24f9d8b3-ed60-4482-87b0-fe7141246b54`, unchanged from before this release.

Production evidence: `.artifacts/scene-refresh/online-report.json`,
`online/qa-report.json`, the four `online/homepage-*.png` screenshots,
`release-publish.log`, and the before/after deployment records. These anonymous
checks do not claim successful paid generation or payment settlement.
