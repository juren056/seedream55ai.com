# SEO-preserving conversion rollout

Owner authorization: 2026-10-28. Execute the reviewed plan in independently
tested releases; automatically deploy passing releases to Seedream only.

## Preservation contract

- Preserve current public URLs, search intent, titles, descriptions, H1s,
  canonical/hreflang, robots directives, substantive copy and useful internal links.
- Preserve theme, current original imagery, provider/model identity, pricing,
  credit accounting, existing orders, subscriptions, auth and moderation.
- Use `wrangler.production.json` identity, never historical source-site resources.
- Capture current production HTML before changes; compare all sitemap URLs.
  `scripts/verify-seo-preservation.mjs` checks metadata, readable body text,
  headings, language alternates, internal links and robots. Intentional copy
  improvements must have an explicit per-page reviewed diff, not a blanket reset.
- Browser QA: EN/ZH, 390/768/1440 widths, examples, reference loading, sign-in
  return, parameters, quote and payment return. Do not issue paid inference or
  financial transactions without a bounded spending authorization.

## Release sequence and acceptance

1. **Measurement and functional reliability**: capture production SEO baseline;
   map internal event `source` to `ui_source`; retain early safe events until GA
   initializes; capture homepage prompt/auth intent; collect auth completion at
   shared callback destinations. OAuth completion does not prove new signup.
   Verify reference handoffs, draft restoration, model options and existing
   payment-resume contracts. No public copy or layout changes in this release.
2. **First-use interaction**: reduce automatic creation-nudge repetition and
   suppress it while users are configuring the generator. Preserve explicit
   example actions, keyboard access and draft recovery. Validate session repeat,
   typing/upload/model interactions, hidden-tab return and both locales.
3. **Task clarity and purchase value**: inventory all 15 distinct existing
   examples before adding assets. Expose source requirements clearly, preserve
   real source panels, and retain editable prompts. Clarify estimates based on
   the selected model/settings without changing tariffs or promising finished
   image counts. Verify one-time/monthly/annual billing descriptions and return.
4. **Search content improvements**: use GSC page/query evidence to choose a small
   page group; strengthen input requirements, actual steps, limitations and
   contextual creation links. Protect existing query intent and URLs; do not
   produce duplicate scenario pages or promise indexing/ranking/AI citations.
5. **Post-release evaluation**: compare external-user auth completion, first
   success, second creation, checkout and paid orders. Compare GSC pages/queries
   against the captured period while accounting for seasonality and algorithm
   changes. Historical GA/Clarity data remains polluted; do not invent a clean
   historical conversion rate or claim an uplift before enough new data exists.

## Evidence

Local artifacts: `.artifacts/conversion-rollout/`. The original capture contains
120 public sitemap URLs. Artifacts must not contain credentials or customer PII.
Each release records commit, tests, screenshots, deployment version and remaining
checks. Passing a unit test is not evidence of a real payment or provider output.
