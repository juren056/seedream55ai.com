# Browser-only Seedream cursor fluid

Owner approved the researched cursor effect with automatic release after checks.
It uses original WebGL2 shaders in a lazy module, no third-party dependency.
No pointer data is transmitted, no API is called and no D1 work is introduced.
The normal static JS asset is served through the existing Cloudflare asset path.

## Motion and scope

The authored moment is cyan/blue/violet/rose fluid ink following a desktop mouse
over the homepage hero and photographic showcase containers. There is one canvas
and one graphics context, moved between the approved containers. Text retains its
native DOM and the hero text sits above the canvas. The native cursor and all
clicks remain available; the decorative canvas has aria-hidden and pointer-events
none. No automatic entrance, flashes, full-page wash or click burst is added.

The generator, inputs, processing state and open dialogs suppress drawing.
Scrolling, leaving, blur and hidden pages clear and stop the effect. After 1.25
seconds without input it clears and stops requestAnimationFrame. Drawing resumes
only on eligible movement. Mouse movement updates a bounded buffer outside React.

Desktop fine/hover pointers and at least 1024px are required. Touch, reduced
motion, data saver and devices reporting at most two cores/two GiB disable it.
The desktop control can disable the effect and remembers this browser preference.

## Resource boundary

Rendering is capped at 30fps, with dye resolution at most 640px on the long edge
and the velocity grid at most 160px (minimum short edge 32). Pressure uses eight
iterations. Sustained slow frames reduce the dye target to 384px and four pressure
iterations; further sustained slowness disables the effect. Shader/framebuffer
failure and context loss also fail closed, leaving the page usable. GPU targets,
programs, buffers, observers/listeners and RAF are disposed on removal/disable.
Idle or ineligible movement does not repeatedly clear GPU fields.

Only the home block source hash changes, with the new component/renderer/styles
added to the protected boundary. Existing headings, metadata, URLs, imagery,
business logic, auth, credits and payments remain unchanged. No database migration
or settings record is needed. The toggle is client-only and adds no server HTML.

## Acceptance

Verify initial deferred loading, real pixels after movement, idle rendering stop,
input/modal/processing suppression, mobile and reduced-motion paths, saved opt-out,
unsupported WebGL and cleanup after navigation. Check EN/ZH and light/dark layouts,
page errors, pointer pass-through, request counts and frame budgets. Preserve all
120 public SEO URLs with the existing exact approved-content list; build/typecheck,
security and startup-budget gates must pass before the Seedream-only deployment.
Any measured browser/GPU figures describe the test environment, not every device.
Do not claim a dwell-time or conversion improvement without visitor evidence.

## Review record — 2026-10-28

The 1440px English dark and Chinese light hero/gallery captures and 390px phone
capture were visually reviewed. The display stage uses a small five-tap smoothing
kernel without a larger render target. Frames remain decorative behind hero text.
The module is deferred until eligible movement and is under 3 KB gzip.

Local checks: production build/static generation (170 pages), TypeScript, both
translation catalogs, source/assets baseline, 120-URL SEO preservation, evidence
and startup budgets passed. The prior eleven-case popup/direct-generation suite
passed with simulated auth/inference: one click submits one generation, and an
insufficient balance retains the purchase path. No paid inference was requested.
Browser cursor tests exercise actual software WebGL2 rendering, not a screenshot
placeholder, and verify input/dialog/processing pauses, idle draw-count plateau,
canvas reuse across gallery regions, saved opt-out and navigation cleanup. The
mobile/tablet/reduced-motion/low-device/data-saver paths must not fetch the renderer;
unsupported WebGL must leave the ordinary page usable. Device GPU performance
varies; the adaptive limits and switch remain part of the shipped behavior.

Artifacts and deployment receipt: `.artifacts/cursor-effect/`. These local QA
artifacts are ignored; credentials and database files are excluded from commits.
