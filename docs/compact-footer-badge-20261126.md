# Compact footer badge — 2026-11-26

Owner asked to match the small badge presentation on flowaivideo.org. Its public footer markup explicitly sets badge images to height:15px;width:auto. Seedream LaunchBuff image now follows the same 15px proportional presentation (48px visible width), within a 64px-wide link with a 44px minimum hit height. Footer strip spacing is reduced; existing drift distance follows the new link width. Hover/focus pause and reduced-motion handling remain.

Only footer block and badge-related chrome CSS changed for this task. Their two baseline hashes are updated for the explicit visual request. Prior upgrade dialog work remains in the checkout and was included in build validation, without production deployment.

Four widths (320/390/768/1440) passed image-height, target-size and overflow checks; keyboard focus pauses drift. PNG preview in .artifacts/compact-badge-20261126/preview.png. pnpm cf:build passed, generating 420 pages and passing source/built baseline checks. No deployment or external listing change occurred.
