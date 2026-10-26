# Theme rollback: keep only the selected hero

Owner request: 2026-10-26. Undo the Aurora Studio theme changes and retain only the supplied screenshot's multicolor hero.

## Result

- Restored `seedream-theme.css` byte-for-byte from the pre-Aurora `46c1b4e` check-in release.
- Removed `seedream-aurora.css`; global navigation, cards, generator controls, feature colors, pricing, auth and account surfaces use their previous theme and geometry.
- Added `seedream-hero.css` with selectors restricted to the homepage hero and its descendants: gradient product name, small cyan badge dot, local blue/violet background, and the selected heading/mobile typography. The primary button retains the old solid cyan/deep-teal theme.
- Business logic, billing, credit amounts, model gates, translations, pictures, icons and metadata remain unchanged. Concurrent verification work is preserved separately.

## Acceptance

The isolated production build and 170-page prerender passed. TypeScript passed. Four browser cases (dark/light at 1440px and 390px) confirm the original global palette, absence of global Aurora tokens, solid original action buttons, 60px generator tabs, retained hero gradient, no overflow, no page errors and no paid requests. Local screenshots are stored in `.artifacts/seedream-hero-only/screenshots/`.

The public artifact audit confirms 170 canonical/hreflang/indexability comparisons unchanged. Only reviewed theme hashes were refreshed; original images, copy and business-source baseline entries remain pinned.

## Background clarification (2026-10-26)

The owner clarified that the local hero background must also be restored. The hero no longer declares a background or blue/violet background variables; the original ambient background is continuous behind the hero and generator. Title gradient, badge dot and heading sizing remain.
