# Restore compact generator controls — 2026-12-01

Owner explicitly requested returning the resolution and output controls to the previous concise style after comparing saved screenshots. Scope is presentational only.

- Resolution buttons show their tier only, with no per-button credit subtitle. The repeated per-image/total explanation is removed for models with explicit resolution tiers; existing fallback preset/default information for other model contracts remains.
- Visible output buttons return to ×1, ×2, ×3, ×4. Descriptive localized ARIA labels, keyboard behavior and selected/disabled state remain.
- Remove the independent-candidate explanation below the quantity buttons. Keep model capability restrictions and their existing explanations.
- Explicit resolution controls retain at least 44px touch height and existing palette/selection/focus treatment. Homepage and account variants keep their respective layouts.
- Preserve current aspect/resolution mapping, Prompt handoffs, server tariffs, summary cost preview, batch multiplication, paid/free entitlement limits, queues, payment and popup/retention behavior.

Only `src/components/banana-generator.tsx` and `src/styles/banana-generator.css` runtime source changes. Their reviewed homepage baseline hashes are refreshed under this explicit owner restoration request; all other baseline locks remain intact.

Validation: real component screenshots and interactions across both layouts, EN/ZH/JA/ES and 390/1440 pixels (16 cases), plus two restricted-account cases. Checks include plain tier labels, ×n output text, absence of redundant helper text, 44px targets, 2K retained when choosing 9:16, unchanged 24/72-credit totals, keyboard Home, disabled limits and no overflow/page errors. Isolated parameter tests cover 72 combinations and 1488 Prompt handoffs; entry/draft regression passes. No paid model, payment or production account mutation occurs during QA.

Artifacts and local mock preview: `.artifacts/generator-compact-20261201/`, http://127.0.0.1:3265/?locale=zh&layout=focused .

## Release acceptance

Released on 100% of `seedream55ai-com` / `seedream55ai.com` as `c0142515-f1cb-419e-b703-02f1c4f97207`. Node and Cloudflare production builds, TypeScript, protected homepage and breadcrumb checks, scoped security review, isolated parameter/entry tests and 16 browser cases plus two restricted-account cases passed. Twelve live critical pages match the released scripts/metadata; available server-rendered generator markup uses plain resolution tiers and ×n buttons. Anonymous access guards remain intact. No production test registration, credit change, order or paid inference was performed.
