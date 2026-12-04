# Prompt to generator entry repair — 2026-12-01

Owner request: inspect every Prompt application route, remove legacy Standard/High-definition settings from those destinations, retain compact controls, verify English/Chinese/Japanese/Spanish at phone and desktop widths, then deploy after passing checks.

## Findings and changes

- Text-editing tutorial applications still targeted Seedream 5.0 Pro. New applications now target the current Seedream 5.5 workbench. Historical case model/date/input/output evidence is unchanged.
- Introduced a shared normalizer for fresh Seedream Prompt applications, including public recipe IDs, query links, account recipe handoffs and inline selection events. Legacy presets become supported shape and numeric resolution state. Explicit resolution is preserved. Ordinary saved drafts, asset reuse and Nano Banana evidence retain their original models.
- The two generator shortcut groups previously replaced only the prompt and inherited the previous model/preset. They now apply a complete normalized draft through the existing preparation function, preserving active-task protection and the current draft backup.
- Generator entry application now observes router navigation, so a new recipe on the same homepage, including a repeated recipe after URL cleanup, is applied again.

## Coverage

The source inventory is `.artifacts/prompt-entry-audit-20261201/entry-inventory.txt`. Shared producers cover public/account community cards and details, homepage showcase details, public template and collection links, launch prompt pages, text-editing tutorials, account workflow library, account composer, homepage scenes/features/nudge, inline preparation and query/handoff consumers. Video prompt staging remains a separate flow.

- Exhaustive data checks: 1,488 community Prompt handoffs, 108 public recipes and 15 homepage scenes; legacy square/auto presets, explicit resolution, original references, unknown models, saved drafts, historical assets and Nano Banana examples.
- Browser matrix: 112 real component click paths (14 entry forms × four languages × 390/1440px), including refresh, repeated same-page recipe selection, stale legacy drafts and both internal shortcut groups. Numeric `1K / 1.5K / 2K` choices, populated prompt, model identity and no horizontal overflow verified.
- Supplementary checks cover original PNG reference preservation and both composer destinations in every locale/width, plus tablet history back/forward, an independent tab and simulated login return using real storage and entry code.
- Existing regression suites cover 72 size/operation/batch combinations, 356 payloads against 27 model contracts, accepted-request races and authentication draft handoff.

Browser acceptance uses real UI components/router and isolated API fixtures. No production account was modified; no real Fal generation, checkout or OAuth exchange was performed. Server validation, credit tariffs, safety checks, entitlements and popup/retention rules are unchanged.

## Release gates

Review captures, results, scoped diff/security audit and stage exit files are retained under `.artifacts/prompt-entry-audit-20261201/`. Node production build, TypeScript check, Cloudflare source/built baseline gates, deployment and live acceptance must pass. Only the three authorized protected source hashes are refreshed after visual review; no baseline requirements are relaxed. Deploy solely to `seedream55ai-com` / `seedream55ai.com` with the existing D1/R2 bindings. No migration.

## Release acceptance

Published to 100% of `seedream55ai-com` / `seedream55ai.com` as `c363f098-cfcd-4a83-9c0c-493be8e67727`. TypeScript, Node production build, Cloudflare build, protected homepage/breadcrumb checks, scoped security audit, entry/auth/parameter tests, 112 component click paths and eight supplementary reference/composer locale-width cases passed. All 16 deployed anonymous Prompt query/tutorial cases passed at 390/1440px across EN/ZH/JA/ES, including explicit 2K and original PNG attachment. Twelve live critical pages match the built assets/metadata; anonymous protected APIs still reject unauthenticated requests. No real generation, payment, grant or account mutation was performed.

Current isolated local acceptance preview: http://127.0.0.1:3266/zh?recipe=text-edit-sale#tool-generator . APIs and login state in this preview are fixtures; the rendered components and navigation logic are actual release source.
