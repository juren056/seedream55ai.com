# Final-ten-second queue countdown — 2026-12-01

Owner request: show the estimated remaining time only during the final ten seconds. Preserve real waiting rules. No fabricated people counts. After local review, the owner authorized deployment. Released with the generator repair as version `8f260180-1489-4033-a8dd-cb796c85985e` on 2026-12-01 01:39 Asia/Shanghai.

## Behavior

- A local queue response includes `waitRemainingMs`, computed from the existing persisted deadline and server clock. This field does not extend, shorten or reset the wait.
- The component advances that server-provided duration using `performance.now()` between polls. It updates on visibility changes; a refreshed page receives the remaining window from the server instead of starting a new window.
- Before the last ten seconds, show the existing queued status and progress. Real positive queue positions remain available; zero positions are hidden. Unknown provider positions retain the existing checking state.
- During the last ten seconds, the summary shows a localized estimated-start countdown, rounded up to whole seconds. At zero it shows “Submitting request…” while awaiting the real task response. It never claims that provider generation has begun merely because the timer expired.
- Provider queues do not get an invented countdown. Queue delays, eligibility, purchased rights, batch limits, credit costs, dispatch, moderation and checkout behavior are unchanged.

## Verification

Evidence: `.artifacts/queue-countdown-20261201/`.

- Existing isolated D1 queue-status tests pass, including distinct users, tie ordering, current/other users, malformed and terminal tasks and privacy checks. New assertions cover remaining time and the exact countdown boundaries: unavailable/nonfinite/negative/zero, 1 ms, 999 ms, 1 second, 9.999 seconds, 10 seconds, 10.001 seconds and 15 seconds.
- Eight browser cases cover en/zh/ja/es at 390 and 1440 pixels. Countdown is absent before ten seconds; no zero-people label appears; the final seconds advance; reload preserves the deadline; expiry shows submitting; no horizontal overflow or page errors. These are simulated waits with the actual component, no model or payment requests.
- Desktop/mobile captures were inspected in one batch. The mechanical design detector reports only the existing width transition on the existing progress bar; the refinement does not change that animation.
- TypeScript check passed. The original whole-worktree build was intentionally stopped after prolonged processing; `build.exit` records that interruption, not a successful build. A separate workspace with the same runtime source for this change and the previously reviewed footer then completed `pnpm build` successfully (client, SSR and Nitro; `build-isolated.exit` is 0). The subsequent generator release rebuilt the current accepted source for Cloudflare, deployed it, and verified this countdown in eight live-asset mobile/desktop cases. No production migration was required.

Local interactive component preview: http://127.0.0.1:3257/?locale=zh . Controls can restart a simulated 30-second wait or jump directly to its final ten seconds. This preview does not run the production generator.
