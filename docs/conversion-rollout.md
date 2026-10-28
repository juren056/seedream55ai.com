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

## Executed releases

### Batch 1 — measurement

Commit `d213f45d1027`, Worker version
`87b64000-8901-41a7-a8f3-1be165a858c3`. Built 170 public pages. Source tests,
type checking, security scan, six EN/ZH viewport reviews, simulated shared auth
completion and production regression passed. All 120 sitemap URLs retained
identical protected SEO fields, links and readable content. Homepage screenshots
at 390/768/1440 matched the prior capture without changed pixels above the
comparison threshold. No real account or paid request was created in browser QA.

GSC baseline captured on October 28: the selected three-month report contained
six impressions, zero clicks and average position six; populated dates were
October 24–25. HTTP homepage had four impressions and HTTPS homepage two. Only
one disclosed query, `seedream`, had one impression. This is insufficient evidence
for a stable ranking or a content rewrite strategy. Preserve the current homepage
intent and permanent redirects; do not infer an SEO uplift from this release.

### Batch 2 — references and interruptions

Local photos are stored in IndexedDB under a random tab-scoped handoff ID before
leaving for sign-in. Only the matching prompt/model/operation can restore them.
Restoration expires after 24 hours; expired records are cleaned on subsequent
store access and successfully uploaded references are deleted. Storage failure
keeps the user on the current page and reports the problem. Login return uploads
through the existing authenticated storage endpoint; it never submits inference.
Existing public HTTPS source-panel references remain unchanged.

Automatic creation nudges wait 20 seconds, run at most once per 24 hours, and are
suppressed for signed-in users, mobile viewports, existing briefs and generator
interaction. All direct example cards and prompt-library actions remain usable.
The fifteen current scenes and all 1,488 community prompt handoffs were checked;
the 12 original edit scenes and 207 community edit entries retain valid source
references. No new imagery or public search-copy replacement was necessary.
