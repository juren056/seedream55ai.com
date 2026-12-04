# Generator size/state and queue countdown release

- Domain: https://seedream55ai.com
- Worker: seedream55ai-com
- Version: `8f260180-1489-4033-a8dd-cb796c85985e`, 100% traffic
- Published: 2026-12-01 01:39:40 Asia/Shanghai
- Previous version: `00e68d85-de3e-4cbe-978e-ef4575b2cb6e`
- Scope: [generator size/state repair](generator-size-state-repair-20261201.md) and [final-ten-second countdown](queue-countdown-20261201.md).
- No database migration or credential change. Existing live footer badges preserved.

Evidence: `.artifacts/generator-repair-20261201/` contains CF build, guarded deployment, final source manifest, local validation, ledger tests and live acceptance. The CF build rendered 420 public pages and passed protected homepage/breadcrumb gates. Twelve live critical pages match release assets and metadata; eight four-language mobile/desktop browser cases verified the deployed interface using simulated account/tasks, with no real test orders, model calls or credit consumption. Anonymous protected API requests remain rejected.
