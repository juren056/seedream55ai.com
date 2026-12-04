# Direct image comparison — 2026-11-30

Owner request: improve the generator's original/result comparison using an on-image draggable divider, following the supplied reference screenshot. This authorizes comparison UI and interaction changes, not popup, payment, scheduling or generation policy changes.

## Design and implementation

Reference research: Adobe Lightroom comparison/version workflows (https://helpx.adobe.com/lightroom/web/get-set-up/learn-the-basics/compare-photos.html) and CodyHouse's draggable, keyboard-accessible comparison handle (https://codyhouse.co/ds/components/info/accessible-img-compare-slider). The owner's second screenshot supplies the visible split-image, corner-label and central-handle direction.

- Current result on the left, selected original or prior round on the right. Both labels identify their actual versions; do not label every historical edit as original.
- White divider with a 48px handle; direct pointer capture supports dragging beyond the frame. Arrow keys, Shift+arrows, PageUp/PageDown, Home/End and a reset action work without a mouse.
- Horizontal touch intent changes the divider; vertical touch gestures preserve page scrolling without shifting the comparison. Pinch zoom is preserved.
- Version selector remains above the image. Existing history thumbnails form a horizontal filmstrip below; history selection/branching and draft persistence are preserved.
- Both images use complete proportional contain rendering in one frame. The current result's natural aspect ratio determines the frame, with a maximum height; different aspect ratios can have letterboxing rather than destructive stretching or cropping.
- Switching comparison images resets the divider to 50%. Load errors replace the interaction with a localized message and disable reset. No new model requests, checkout, generation triggers or packages.
- English, Simplified Chinese, Japanese and Spanish copy is supplied via the existing workbench-copy configuration. The reusable component takes props and imports no translation or server modules.

Scoped homepage baseline hashes cover the authorized generator and CSS changes only. The existing queue display, pending purchase dialog and concise-cost work remain in source. No deployment is performed in this task.

## Validation

Evidence: .artifacts/image-comparison-20261130. Browser fixture uses the repository's existing white-balance demonstration pair, not a newly claimed live model output. API/auth and output images are isolated fixtures; no production account, model request or order is created. First browser round passed all four languages at 390/1440, mouse capture, keyboard endpoints, reset, touch dragging, vertical scrolling and history selection. One layout refinement moves filmstrip below the image; the confirmation round also checks image-load failure behavior.

Confirmation results: all 8 language/viewport cases passed with no page errors; failed-image state also passed. TypeScript passed. The local account-free interactive preview at http://127.0.0.1:3242/?mode=compare&locale=zh passed image loading, keyboard movement and reset. The complete Cloudflare build passed: 420 public pages, approved homepage source/copy/image checks and all breadcrumb policy checks. Latest prepared artifact: .artifacts/image-comparison-20261130/output. No deployment has been run.
