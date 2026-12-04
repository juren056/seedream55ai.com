# Single-row continuous footer badges — 2026-11-28

Owner requested a single row of badges flowing continuously like playback,
instead of the previous two rows and alternating left/right drift.

The previous group was fixed at 384px with flex wrapping; the track used an
alternate-direction animation. It now uses one nonwrapping group and an equally
wide visual repeat. A linear translate moves the track left by exactly one group
per cycle at approximately 30px/sec. Group width is at least the viewport so
the sequence always covers the strip. No per-frame JavaScript is used.

The repeat is cloned from the actual rendered group and updated when the vendor
widget replaces its fallback. The clone removes widget initialization attributes,
IDs and executable elements, and is excluded from the accessibility tree and tab
order while preserving pointer links. The original code.market widget ID
`nl_711fd1357a594b79` and shared async head script remain single instances.
All five original partner destinations and compact 15px artwork are preserved.

Hover pauses playback. Keyboard focus reveals a static horizontally scrollable
original row; reduced motion also disables animation and hides the repeat.
The code.market vendor's inline-block anchor is overridden only to center its
badge, and the text partner link inherits the light footer text in both themes.

## Verification

Real Footer component and real vendor script exercised at 320, 390, 768 and 1440
in both themes. Checks cover one row, all image/text centers aligned, 44px targets,
equal group widths, strictly leftward samples, phase wrap at the exact cycle
boundary, five links per group, one widget initializer, no duplicate tab stops,
hover/keyboard pause, reduced motion and absence of document overflow. Two bounded
visual passes resolved alignment/contrast findings. TypeScript and the Impeccable
mechanical check passed (no findings).

Only the affected existing protected chrome stylesheet hash is refreshed after
reviewing the footer component and stylesheet. No translation, partner URL, widget ID/script, pricing, popup policy,
provider configuration, database or other homepage content changed.

Evidence: `.artifacts/footer-loop-20261128/`.

Production `pnpm cf:build` passed: 420 public pages, sitemap, robots and eight
agent documents, plus source/built homepage baseline checks. All 420 pages retain
title/H1/description/canonical/OG image, FAQ and pricing content; sitemap unchanged.
All 392 shared footer instances retain the five original partner destinations and
one widget initializer; every generated page retains one shared head script.

Security: zero HIGH, same two pre-existing MEDIUM oversized audit PNGs outside
release assets. No commit. Startup normalized gzip before/after: homepage
935607 → 936008 bytes (+401), model guide 1039207 → 1039611 (+404), Chinese
prompts 993801 → 994203 (+402). Comparative resource check passed; pre-existing
absolute-budget warnings remain open and their thresholds were not changed.

## Released and verified

Cloudflare version `952b00dd-0a64-4e58-84f8-4d5a88335a9f` is live on
`seedream55ai-com` / `https://seedream55ai.com`. The tested build was deployed
with `cf:deploy --prebuilt`. No database, credentials, payment, generation or
customer messaging operation was performed.

Live EN/ZH/JA/ES homepages all passed: HTTP 200, one row with aligned badge centers,
two equally sized visual sequences, five original links per sequence, one actual
widget and one head script, and no page overflow. Sampled transforms show actual
leftward movement over 250ms, including normalized loop-phase handling. Desktop
and mobile captures are recorded in `live-acceptance.json` and `live-*.png`.
