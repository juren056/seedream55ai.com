# Current status: motion override reapplied at owner request (2026-11-17)

Owner explicitly requests homepage autoplay independent of OS reduced motion again. Restored the same scoped implementation including the page-wide CSS exception. Not redeployed yet; the release/rollback history below is historical.

# Status: reverted at owner request (2026-11-17)

The owner requested reverting this motion override. Source restores the original OS reduced-motion listener, shared-hook option and global/card CSS fallback. Deployed the previously verified generator-refinement build, preserving purchase receipts, price number emphasis and generator panel refinement. Active rollback release: 3bbf4988-bb8e-463d-9b0d-f5fea24ce680. The implementation/release notes below are historical and no longer describe active carousel behavior.

# Homepage showcase autoplay restoration — 2026-11-17

The owner explicitly requests restoring motion regardless of the operating system reduced-motion preference in the homepage Prompt inspiration carousel. This supersedes the reduced-motion fallback for this surface in carousel-impact-and-edge-speed.md.

HomepageShowcaseCarousel passes reducedMotion: false to the existing shared hook and no longer registers an OS motion-preference listener. Its stylesheet no longer disables card transitions under that preference. The shared hook and creation nudge retain their existing preference handling. Manual pause/play, hover/focus pause, hidden-page pause, detail-dialog pause, image loading gates, swipe and arrow controls remain intact. Generator panel styling is unrelated and preserved.

Browser regression harness mounts the actual component and hook, using a local catalog fixture and placeholder image responses. Checks desktop and phone with reduce, plus desktop no-preference: autoplay, nonzero transition, manual pause, next/previous and resume. No generation or payment requests. No deployment requested.

Production verification found the page-wide reduced-motion CSS also suppresses transitions. Exclude only the homepage showcase subtree from that rule; retain image fade suppression and other surfaces. Retested the actual component with the page wrapper and page-wide stylesheet included before rebuilding.

Released 2026-11-17 to seedream55ai.com. Active Worker version: 2b96c505-281e-497b-ab41-ae5025806111. Final production check passed at 1440px and 390px with reduced motion enabled: autoplay, smooth transition, pause/resume, previous/next, center image loaded, no horizontal overflow. Real website responses, no API/image mocks. Existing onboarding dialogs dismissed through Escape. Evidence: .artifacts/showcase-autoplay/live-results.json and live-1440/live-390.png. Includes approved purchase receipt, price number emphasis and generator panel refinement. No DB migration. Previous deployment available: b2433785-5aa5-436c-a543-396a9ea29b8c.

2026-11-17 deployment: owner-authorized OS-preference-independent playback published in version a948eb55-2170-43e4-941b-07b2403691d3 alongside the independent purchase demo. Live desktop 1440px and mobile 390px with reduced_motion=reduce passed autoplay, pause/resume, previous/next, loaded image and no-overflow checks; computed transition durations 0.8s, 0.36s, 0.36s. No page errors.
