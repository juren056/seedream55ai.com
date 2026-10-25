# Spacious homepage verification — 2026-10-25

This is the local implementation of the owner's selected “舒展的产品官网”
direction. The previous compact production release has not been replaced.

## What changed

- Hero remains above the functional generator; prompt input begins around
  desktop y=449px.
- Desktop content width is 1280px. Four alternating capability stories replace
  the approximately 200px compact rows with 460px minimum story heights and
  96px inter-story spacing. Primary section spacing is 112px.
- Generated Results and the existing 1,488-item prompt carousel have larger
  artwork frames. Six use cases use a 3/2/1-column desktop/tablet/mobile grid.
- Steps, subscription previews, credit packs and FAQ have readable spacing.
- Mobile stories use natural height, with text before artwork. Subject examples
  use one main portrait with two supporting images.
- The homepage theme button now waits for mount before rendering the saved
  light-theme icon/text, preventing the SSR/client subtree mismatch found when
  navigating to Chinese after changing theme.

Implementation files: `src/blocks/seedream-home.tsx` and the new scoped stylesheet
`src/styles/seedream-layout.css`. Design rationale:
`docs/seedream55-homepage-layout.md`.

## Visual review

Two batched rounds were completed against real built pages. The first identified
image focal-point clipping, uneven use-case CTA alignment, a low-contrast light
comparison arrow and the theme hydration issue. These were repaired together.
The final confirmation round passed. No screenshot is used as page content.

| Viewport    | Page height | Horizontal overflow | Broken images | Browser errors |
| ----------- | ----------: | ------------------- | ------------: | -------------: |
| 1440 × 900  |      7529px | None                |             0 |              0 |
| 390 × 844   |     12665px | None                |             0 |              0 |
| 768 × 1024  |      8646px | None                |             0 |              0 |
| 1920 × 1080 |      7530px | None                |             0 |              0 |
| 320 × 844   |     13029px | None                |             0 |              0 |

The prior desktop page was 3728px tall. This revision intentionally adopts new
proportions rather than claiming pixel identity with the old compact reference.
The rhythm was compared with https://nanobanana21pro.com/ : larger alternating
product narratives and more space between sections, while keeping Seedream's
cyan/violet identity and existing content order.

- [Desktop full page](homepage-1440.webp)
- [Mobile full page](homepage-390.webp)
- [Desktop overview](overview.webp)
- [Feature preview](features-preview.webp)
- [Light mobile features](light-features-390.webp)
- [Chinese mobile features](zh-features-390.webp)
- [Viewport measurements](viewports.json)
- [Functional results](functional-results.json)

The WebP evidence is converted from original Playwright PNG screenshots, with
layout and content preserved. Raw captures remain in the ignored
`.artifacts/seedream55/relaxed-final/` directory.

## Validation

- Production build completed with exit 0. The first attempt ended with a Windows
  native exit (`3221226505`) during Nitro packaging. Both subsequent builds
  completed with `RAYON_NUM_THREADS=2`, `UV_THREADPOOL_SIZE=2` and a 3072MB Node
  heap. Existing chunk-size and `inputValidator` deprecation warnings remain.
- `pnpm test:homepage-showcase` passed.
- `pnpm typecheck` passed with exit 0.
- `node scripts/verify-seedream-homepage.mjs` passed: supplied artwork and
  protected business logic are intact; the historical Nano baseline is intact.
- Playwright passed: section counts, generator prompt prefill, model menu,
  reference controls, full-library pause/next/dialog/prefill, mobile menu, FAQ,
  light theme and Chinese route.
- Existing disabled payment-preview controls remain disabled. No paid
  generation request or live transaction was made by these UI checks.

## Remaining limits

The existing example photographs are retained. Some contain composite borders
or have limited source detail, now more visible in the larger frames. These
should eventually be replaced with clean high-resolution portfolio examples.
The site is a new layout direction, not a pixel-level copy of the old screenshot.
No payment/provider configuration or generation capability has been added.
