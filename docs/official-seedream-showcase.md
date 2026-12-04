# Official Seedream homepage showcase

Owner request 2026-11-17: replace the old homepage LaunchDemo workflow widget and its adjacent use-case link box with the official multi-turn examples, then add the official transparency examples below. All other use-case link component consumers remain intact.
Source: https://seed.bytedance.com/zh/seedream5_5
Seven editing and six transparency GIF demonstrations are converted into H.264 MP4 and WebP posters; editorial content and embedded AI/source marks retained. Videos are demonstrations, not downloadable transparent assets or independent site benchmarks. Attribution and official source link shown in EN/ZH/JA. No API generation cost, billing or model configuration change.
Horizontal snap galleries, native video controls, global section play/pause and previous/next. Playback is visibility-gated; hidden tabs pause. Desktop three cards; tablet two; mobile swipe with next-card preview. Original media aspect ratios preserved with object-contain.
Not deployed. Earlier audit fixes remain local and are not implicitly authorized for deployment by this request.

Validation: pnpm build passed (.artifacts/official-combined-output). Actual React component browser tests passed EN 1440px, ZH 390px, JA 360px: 13 videos, playback, independent section pause/next, horizontal snap scrolling and no page overflow/pageerrors. All 13 posters decoded successfully. Not deployed.

Owner authorized production release 2026-11-18. Includes previously tested audit fixes (bare checkout selection and analytics classification/dwell). Reviewed pricing protected hash change is only the 500ms visibility timing; no UI or price changes. Updated this scoped hash; other baseline entries preserved.

Released 2026-11-18: dc34e343-44ad-4d72-b67d-f8023d42b81c at 100%. Guarded cf build passed 307 prerendered pages and baseline; worktree security scan clean. Live desktop EN1440, mobile ZH390 and JA360 verified both galleries, 13 videos decoding/advancing, section pause/resume, arrows, attribution and no page errors/overflow. Initial automation scroll timing failed; waiting for page stability and centering individual video resolved visibility checks without application changes. Evidence .artifacts/official-showcase/live-\*.png, live-results.json and active-deployment.log. Real iOS/Safari hardware not tested.
