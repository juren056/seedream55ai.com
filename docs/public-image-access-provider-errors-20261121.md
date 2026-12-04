# Public image reads and provider errors — 2026-11-21

Owner explicitly requested anonymous image links across the site and retained provider error repair. Asset GET/HEAD and completed-image downloads are public. Ready/deleted checks, opaque IDs, no-store and asset noindex headers remain. Deletion, project mutation, reference ownership, task history and administrator APIs retain their checks. Public image endpoints expose no account metadata or task prompts.

Failure callbacks save Fal error messages, locations, types and request IDs from payload.detail. If callback details are absent, a bounded read-only result lookup attempts recovery. Lookup failure retains the original error and uses the existing refund path; duplicate callbacks remain terminal no-ops. Admin error text is detailed and sanitized. Public error presentation and safety filters remain unchanged. Historical generic errors are not rewritten with inferred causes.

Contracts checked: https://fal.ai/docs/documentation/model-apis/inference/webhooks and https://fal.ai/docs/api-reference/inference-api/queue/result.

Only the images/service.ts protected hash is refreshed for this authorized backend change. UI, pricing, refund ledger, popup/retention, 100/50 rewards and SEO content remain unchanged. No database migration or paid generation.

Evidence: `.artifacts/public-images-errors-20261121/`. In-memory production-service tests cover anonymous reads, deleted files, retained ownership, download eligibility, error persistence/admin serialization, failed detail lookup and duplicate refunds. Batch and reward regressions pass. Desktop 1440px and mobile 390px admin detail browser checks pass. Build, security, release and live verification results are recorded in the same directory.

Deployed release `8a999ddb5c9d` to `seedream55ai-com` / `seedream55ai.com`, version `45285e6a-6941-4f10-9edc-8405a52df0e5`. Both production builds and TypeScript checks pass. 309 pages retain identical SEO metadata and structured data; robots/sitemap are byte-identical. Security scan: zero high findings, two pre-existing oversized audit screenshots. Live anonymous HEAD/GET of all seven investigated PNGs returned 200 with matching sizes and SHA-256 hashes; anonymous download also matched. Live admin UI smoke checks used API fixtures (not a new paid generation), at 1440px and 390px. Existing 10 retention/reward/credit boundary hashes remain identical.
