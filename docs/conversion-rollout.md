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

Batch 2 commit `05b36f942932`, Worker version
`9907ed4c-ccd0-4f49-b9cd-08664ab37bac`. Final browser checks include direct upload
retry, storage-restriction feedback and same-tab draft restoration. Production
rendering also passed the simulated auth/upload handoff and the 120-URL SEO guard.

### Batch 3 — task access, purchase estimates and two existing guides

The mobile generator adds an accessible example-jump button; selecting a scene
still loads its separate original source panel. Header sign-in/sign-up links now
also preserve selected local photos. The insufficient-credit dialog estimates
repeated requests using its current server quote; prices, pack credits, billing
and payment return behavior are unchanged. Existing result/download/edit actions
remain available; no extra auto-generation was added.

The existing getting-started and photo-to-figurine guides gain one practical
section in each locale. Original titles, descriptions, intros, FAQs and internal
links are preserved. Only those four article modification dates change. The new
prompt wraps on mobile. No new thin pages or locale launches are introduced.

`docs/seo-approved-additions.json` locks exactly six reviewed rendered additions
(two mobile controls and four article sections). The preservation verifier
accepts only those exact hashes and compares all original content and metadata
against the initial 120-URL capture; a changed approval hash is rejected. The
image-sitemap test now checks all 15 current scenes in both locale homepages,
rather than requiring a count of source-brand evidence pages retired previously.
All declared image URLs, current video-page indexing and readable schemas remain
checked; the sitemap itself is not changed to satisfy an obsolete assertion.

GA4 property 560719842 now has event-scoped `ui_source`, `model`, `mode`, and
`method` dimensions. Its pre-existing Internal Traffic filter remains in Testing.
Admin visits and explicit `qa=1` sessions carry `traffic_type=internal` in GA4 and
Clarity. In GA4, exclude the testing filter's matching data when analyzing users;
in Clarity, exclude the custom tag. Historical polluted data is not rewritten.
One Tap success participates in shared authentication measurement. New custom
dimensions/tags require collection and processing before reports show values.

Reference behavior: [GA4 internal-traffic testing](https://support.google.com/analytics/answer/10104470)
and [Clarity custom tags](https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-api).

## Remaining observation, not a claimed result

No ranking, traffic, signup or paid-conversion uplift is claimed on release day.
Collect new external-user cohorts before deciding on trial-credit budgets or
price changes. Live payment charges and paid inference were not executed; mock
quotes, simulated sessions/uploads and source-level billing tests are labeled as
such. This rollout needs no database migration and does not change customer data.

### Additional auth-path acceptance

Google One Tap now awaits the mounted generator photo saver before its SDK hard
redirect. Same-page session transitions also retain the current local selection.
Persistence failures keep the selection and stop that redirect. This closes the
third login entry path, alongside the generator CTA and header auth links. No
visible content, SEO metadata, billing or provider routing changes in this patch.

### Owner-requested popup revision — 2026-10-28

The owner replaces the initial interruption policy: homepage creation nudges now
apply to signed-in and signed-out visitors after five seconds, with one display
per browser per three hours. Mobile widths below 768px, existing prompt drafts,
generator interaction and hidden pages remain suppressed. The existing timestamp
is retained, so changing the policy does not erase browser cooldown history.

The owner also removes the second generation-confirmation dialog. Clicking
Generate now retrieves the current server quote and submits that quote/version
without another click. Server quote validation, balance checks, tariffs, refund
logic and safety checks are unchanged. A failed quote or changed-price rejection
does not auto-retry generation. The unused dialog and its client handler are
removed. The homepage boundary refresh is limited to the two authorized behavior
files; public SEO content and all imagery remain protected by the prior capture.
