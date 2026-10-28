# Stage 6: existing workflow guides, batch 1

Owner request: continue the agreed gradual SEO/GEO content stage, preserving
existing search intent and URLs and deploying only after acceptance.

The latest available GSC evidence is the aggregate recorded in
`.artifacts/conversion-rollout/phase5/REPORT.txt`: six impressions, no clicks,
with populated dates October 24–25. This is not enough to rank page opportunities
or claim an uplift. This batch selects existing content gaps rather than claiming
that GSC proves demand for these two pages.

## Scope and editorial review

- Reader: a beginner preparing an authorized portrait edit or bilingual poster.
- Existing topics: fashion portraits/identity preservation and bilingual posters.
- Add one bounded section in each English/Chinese MDX file: inputs, steps,
  adaptable brief, review criteria, limitations, FAQ and the existing generator link.
- Keep titles, descriptions, opening paragraphs, original body, existing FAQ,
  citations and URL inventory. Update only these four real modification dates.
- Reuse the existing article cover as editorial illustration; add no repeated
  images or new claims of model benchmarks, output guarantees or official affiliation.
- No prices, model routing, login, payment, credit, schema, public locale or
  generator behavior changes. No new scenario URL or database migration.

The four MDX hashes in the homepage boundary are refreshed solely for this
owner-authorized article scope. No homepage source, copy, styles or assets change.
Rendered additions are separately locked in `docs/seo-approved-additions.json`;
the original 120-URL SEO snapshot remains the preservation reference.

## Editorial acceptance

Missing actionable steps and copy/identity review were the main content gaps.
The additions provide a concrete starting brief and explain how to inspect a
reference thumbnail, face drift, incorrect small text and separate language
outputs. They describe capabilities conditionally on the selected model's actual
controls. No third-party performance, price or availability claim was added.

English and Chinese are edited for natural phrasing, not literal sentence
matching. Code samples wrap on small screens. Existing metadata stays intact.
Acceptance evidence and screenshots are stored under `.artifacts/stage6-content/`.
This batch does not complete all potential content topics or establish ranking,
traffic or paid-conversion gains. Further topics require a new scoped batch.

## Pre-release acceptance — 2026-10-28

- `pnpm cf:build`: passed, including the Vite production build, 170 generated
  public pages and the protected homepage source/built-asset guards.
- `pnpm typecheck`: passed.
- Original four MDX bodies are identical after removing the new bounded section
  and restoring the previous modification date.
- SEO preservation: all 120 existing URLs passed against the earlier capture;
  only the four new reviewed additions are added to the explicit approval list.
- Sitemap: same 120 URLs; only these four article modification dates change.
- Browser: 12 page/viewport cases (two topics, two languages, 390/768/1440px),
  with dark/mobile/desktop and light/tablet coverage, passed. One H1, canonical,
  en/zh-Hans/x-default, JSON-LD parsing, image loading, code wrapping, no horizontal
  page overflow and no page errors were checked. All four mobile article links
  opened the real homepage generator. No generation task was submitted.
- Evidence check: 15 unique original homepage images, two image sitemap pages,
  readable schemas and four current indexable video pages passed.
- Startup JavaScript budgets passed for the homepage, model guide and prompts.
- No credentials, user data or deployment configuration enter this content diff.

Screenshots and machine-readable results: `.artifacts/stage6-content/local/`.
Section-only captures temporarily hide the fixed header to make long content
legible; full-page captures show the normal page without that screenshot style.
