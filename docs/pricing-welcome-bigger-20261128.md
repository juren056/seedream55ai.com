# Bigger pricing welcome — 2026-11-28

Owner requests greater burst amplitude and more particles. Only the existing
PricingWelcome particle configuration changes: desktop 72 → 240, mobile 36 →
108, slightly larger pieces, lower launch points, higher upward velocity and
wider inward travel that scales with desktop viewport width. Gravity is adjusted
slightly to retain a brief falling arc. Duration stays 2.6 seconds, delay 350ms.

Preserve the same session key, once-per-tab cap, existing popup suppression,
reduced-motion preference, visibility/resize/unmount cleanup, pointer-event
passthrough and pricing-only mount. No new trigger or retention change. No prices,
content, schema, offer or billing behavior changes. No dependency added.

Impeccable motion guidance applied while honoring the owner's stronger-celebration
request. Native-canvas fixture instruments actual draw calls: 240 desktop and
108 mobile particles. Both scenes were visually reviewed and verified cleanup and
remount suppression. Evidence: `.artifacts/pricing-welcome-bigger-20261128/`.

Verification limits and recovery: the extra reduced-motion fixture page hung in
the browser before that optional retest completed; only the three agent-created
preview pages were closed. The existing reduced-motion guard has no source diff.
The initial parallel full-project typecheck/security work and initial production
build hit host memory limits; failure logs are retained. The isolated strict
TypeScript check of the changed component passed. Full-project tsc with a 1280MB
heap exceeded its heap limit, with no TypeScript diagnostics; it is not reported
as passing. Security scan rerun serially passed with 0 HIGH and the same two
pre-existing local audit PNG size notes. Production retry uses per-command
ROLLDOWN_WORKER_THREADS=1, RAYON_NUM_THREADS=1 and a 1536MB heap; no project,
system pagefile, user app or user browser tab configuration was changed.

The second build was interrupted by an execution-environment refresh after its
client phase, with no completion marker. A detached hidden PowerShell helper
reran the same pnpm cf:build with one worker and recorded exit code 0. Client,
SSR, Nitro, 420-page prerender and source/built homepage baseline gates passed.
The 420-page comparison preserves exact metadata, price cards (including fitting
wrappers), FAQ, footer, welcome markup and sitemap. Startup gzip delta is +24
bytes on three sampled routes; the pre-existing homepage/model-guide absolute
budget overages remain, with no threshold change. The tested prebuilt artifact
is the release input; no rebuild, schema migration, purchase or message sending.

Released the tested prebuilt artifact as Cloudflare version
53468340-d0e9-4933-818a-b1258e82bc36 on seedream55ai.com. Live welcome bundle SHA-256
matches the tested local asset. The extension-enabled browser's instrumented
acceptance page became unresponsive; that agent-owned page was closed. The
webapp-testing clean headless Chromium fallback passed all four public pricing
routes: EN/ES at 1440 draw 240 particles, ZH/JA at 390 draw 108. Actual visible
pixels, pointer-events:none, zero-sized canvas cleanup, reload suppression,
reduced-motion suppression without consuming the session flag, and homepage
exclusion passed. Desktop English/mobile Chinese screenshots reviewed. No user
browser tab, storage preference, account state or checkout was changed.
Evidence: live-clean.log, live-acceptance.json, live-asset.json, live-\*.png.
