# Generator candidate → edit loop — 2026-11-21

Owner explicitly requested completing candidate generation, selection and continuous editing, preserving billing, popup/retention behavior, 100/50 rewards and SEO, with automatic deployment after tests.

## Implementation

- Output choices name image counts, explain independent candidates and show calculated unit × count costs without adding a price table.
- Continue editing keeps the selected batch visible, imports exactly the selected image as reference, starts with one output, and focuses the change brief. Counts 2–4 remain selectable.
- Change/keep fields replace the duplicate ordinary prompt while preparing an edit. Free-form entry remains available.
- Existing server-validated parent, root and branch identifiers and history are reused. No database or API pricing change.
- The selected candidate index is scoped to its task; a new result resets selection and download to index zero.
- Failed edits preserve their parent and brief for explicit retry. No action auto-submits a paid generation.
- Existing system typography, palette and section composition retained. Primary edit action, 44px controls and mobile wrapping improved.

## Validation and release

Validation evidence is in `.artifacts/generator-loop-20261121/`. Final browser/release results will be recorded after completion. Browser requests use fixtures; no paid provider generation is represented as tested.

## Completed acceptance

- `pnpm build`, final `pnpm cf:build`, TypeScript and 4,308-key en/zh/ja validation passed. A concurrent typecheck exhausted memory; an isolated 4 GB retry passed.
- Published-artifact browser fixtures: 1440, 390 and 320 px completed 4-candidate selection, exact third-image reference, two edit rounds, reopening an old batch and selecting its second image, correct new-task download index, failed edit retry with the same parent/brief, and no horizontal overflow or browser exceptions.
- Seven settings checks covered desktop/mobile/tablet, dark/light, English/Chinese/Japanese, equal-width controls, 44 px targets, keyboard selection and unchanged 48/96-credit batch estimates.
- Five result tests covered full/partial batches, image-pack partial restoration, failure recovery, pending states, duplicate-submit prevention, zoom and downloads.
- Four popup checks passed: signed-out 100/50 offer, signed-in inspiration, interaction suppression, mobile suppression; refresh cooldown retained. Ten popup/retention/reward source hashes are unchanged.
- Isolated production-service tests passed for multi-output credit/refund/idempotency, persisted edit workspace and parent ownership, image-pack settlement, and 100/50 rewards without legacy backfill.
- 309 HTML files retained title, description, H1, canonical, hreflang and JSON-LD. Sitemap and robots are byte-identical. Startup JS budgets pass (homepage normalized gzip 750,404 bytes vs 900,000 budget).
- Approved source/built homepage baseline passes; only the two owner-authorized generator source/style hashes were refreshed. No database migration or pricing change.

Real provider generation and payment were not executed in this release. UI generation tests intercept API responses; ledger tests use isolated databases. No claim of fresh measured field Core Web Vitals is made.

## Production release

- Immutable prepared release: `c8869c925b16`.
- Cloudflare version: `37db4035-9327-44d2-a7f4-de7765e6cd07`, Worker `seedream55ai-com`, custom domain `https://seedream55ai.com`.
- Deployment used `pnpm cf:deploy --prebuilt --release-config` with the verified isolated output directory. 910 older browser assets retained for open tabs.
- Online 1440/390/320 px candidate/edit/retry/download flows and desktop/Chinese mobile controls passed with mocked generation API responses and real production assets.
- Seven real HTTP public paths returned 200 and matched release metadata/sitemap/robots; live registration credit configuration is 100.
- Security: zero HIGH findings; two pre-existing MEDIUM large local audit PNGs outside the deployed public directory. No commit made.
- Online popup timing, guest/signed-in offers, refresh cooldown, focused-input suppression and mobile suppression passed all four final cases.
