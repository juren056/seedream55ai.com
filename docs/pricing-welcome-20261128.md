# Pricing welcome celebration — 2026-11-28

Owner requested a party-popper welcome when a user enters the pricing page and
asked for reference to excellent products. This explicitly authorizes this new
decorative entry trigger, while all existing popup/retention rules remain intact.

Research (primary sources):

- Duolingo describes celebratory milestone and lesson-end animation in its product
  highlights: https://blog.duolingo.com/product-highlights/.
- Atlassian recommends expressive motion for low-frequency moments, a clear focal
  point, nonblocking interaction and honoring reduced motion:
  https://atlassian.design/foundations/motion.

These are celebration/motion references, not claims that these products fire
confetti upon opening their pricing pages. The pricing-entry trigger is the
owner's requested adaptation.

Implementation: one burst from both sides, approximately 2.6 seconds plus a short
350ms entry delay. Desktop uses 72 particles total, mobile 36; DPR capped at two.
Only the dedicated pricing page mounts it, identically for EN/ZH/JA/ES. The
homepage pricing section does not mount it. Canvas is decorative, ignores pointer
events, stays below dialogs/header and adds no greeting popup, sound, promotion,
purchase-success claim or layout space. No library or image dependency was added.

One actual play per tab session, shared across locales. Switching billing tabs,
remounting or refreshing does not replay. If session storage is blocked, a
document-local guard still prevents replays during SPA navigation. Reduced motion
suppresses it; turning reduced motion on stops it immediately. Background entry
waits until visible; hiding/resizing after playback starts stops it. An existing
dialog suppresses entry playback. Cleanup cancels RAF/timer and releases the
canvas backing store. No actual prices, payment, rewards, model, account data or
other popup mounts, delays, cooldowns or eligibility changed.

## Verification

Actual effect component checked at 390/768/1440 and both themes, with initial
actual pricing-card checks and an isolated lightweight scene for guard/reload
coverage (the full dev fixture's module reload was unreliable). Visible pixels,
CTA click-through, canvas cleanup, remount/reload suppression, reduced motion,
preference changes, blocked storage and background-to-foreground playback passed.
Impeccable mechanical detector returned no findings. Initial preview/driver
issues were test-environment failures; initial-layout resize cancellation was
corrected before acceptance. ego-browser CLI remains unavailable, so existing
browser QA tooling was used without installing a browser or touching user state.

Only the changed NanoSite composition hash is refreshed after scoped review.
Existing protected copy/artwork and homepage composition remain unchanged.
Evidence: `.artifacts/pricing-welcome-20261128/`.

Production verification: `pnpm cf:build` passed, including 420 prerender pages and
source/built homepage gates. The first build hit host memory limits; retry used
per-command ROLLDOWN_WORKER_THREADS=2, RAYON_NUM_THREADS=2 and a 2048MB Node heap
without changing project configuration or closing user apps. Typecheck passed;
security scan found zero HIGH findings (two existing local audit PNG size notes).
420-page comparison preserves pricing/FAQ/footer/metadata and sitemap; only four
pricing routes gain the hidden decorative canvas. Actual built pricing page at
390/1440 passed visible-pixel, automatic cleanup and overflow checks; screenshots
were reviewed. Isolated component coverage also passed tablet and both themes.
Startup JS gzip delta is +1,117 bytes on three measured routes. Existing homepage
and model-guide absolute budgets remain exceeded, unchanged in origin; no budget
was relaxed. No new dependency, schema migration or payment change.

Deployed tested prebuilt artifact to seedream55ai-com / seedream55ai.com.
Cloudflare version: f46f30a5-1bd5-4686-ae61-191ac01ec539.
Live EN/ZH/JA/ES pricing pages returned HTTP 200 and passed visible confetti pixels,
nonblocking pointer-events, cleanup, reload suppression and no horizontal overflow.
Reduced-motion context suppressed playback without consuming the session flag;
homepage did not mount the effect. Live mobile Chinese and desktop Spanish
screenshots reviewed. Existing top currency controls remain removed. Evidence:
live-acceptance.json, live-\*.png, deploy.log. No test purchase or email was sent.
