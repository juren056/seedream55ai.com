# Creator rewards: owner-authorized conversion work

The owner approved learning from the competitor's gift entry, benefit-led login,
scenario choice and post-result actions. Preserve the current Seedream identity,
public URLs and original SEO content. Do not add purchase notifications or a
countdown, change grant amounts or implement fictitious activity.

## Implementation boundary

- A manual gift button in the shared public header opens the welcome dialog for
  signed-out users and the existing daily-check-in dialog for signed-in users.
- Welcome amount, expiry and enabled state come from the public runtime config.
  Invalid/disabled welcome grants use generic creative/account copy.
- Three existing original scenarios offer distinct tasks. No scenario is selected
  by default; existing drafts remain intact unless the visitor explicitly chooses
  a replacement. Identity editing uses the original source reference panel.
- Google uses the existing Better Auth social endpoint and same-origin callback
  validation. Email uses the existing sign-in page. The mounted editor's draft
  saver runs before either route. No automatic generation or credit mutation.
- Opening rewards closes/suppresses the homepage automatic creation prompt for
  that visit and records its existing three-hour browser cooldown. The automatic
  prompt retains its five-second, desktop-only, no-draft/no-interaction guards,
  and cannot open over another modal.
- The gift is available on mobile by deliberate click. Dialog contents scroll
  within the viewport, using the current light/dark theme and original imagery.
- Homepage request estimates use the displayed current-settings cost, never a
  promised number of usable images. The result area retains edit/variation/assets
  and adds the current-settings estimate with a link to existing credit packs.
- Analytics records reward open, scenario selection and auth intent without
  prompt text, images, emails or account identifiers. Existing completed-auth,
  successful-generation and payment events support the rest of the funnel.

## Preservation and release gates

The scoped homepage baseline refresh covers only the changed header, generator,
home block, nudge coordination and One Tap feedback marker, if present in the
protected inventory. Public metadata and original content remain checked against
the 120-URL capture; only the added gift button is explicitly approved on pages
where that shared header renders. Closed dialogs do not add indexable links or
claims to the server HTML. Existing article additions remain separately locked.

Run build, type checks, reward/config tests, analytics and draft/auth tests,
generation quote tests, full SEO preservation, sitemap evidence and startup
budgets. Browser acceptance covers English/Chinese, desktop/tablet/mobile,
light/dark, configured/disabled grants, signed-in check-in state, auth failures,
reference/draft continuity and modal priority. Auth and task results in automated
tests are simulated; no real payment or paid inference is authorized or required.

Observe reward-to-auth, first successful generation, repeat generation, checkout
and verified payment with actual inference costs. No signup/conversion uplift is
claimed before cohort data exists. Do not raise the welcome allocation just to
match another site's incomparable credit units.

## Acceptance — 2026-10-28

- Production build passed: 170 generated public pages and source/built homepage
  guards. Final TypeScript and active en/zh translation checks passed.
- Reward/config estimates, auth draft persistence, auth-completion semantics,
  generator entry, pricing-v2 server validation, direct submission and analytics
  privacy tests passed. Two stale generator-entry billing assertions were updated
  to the already-published 12-credit generation / 14-credit one-reference edit
  rules; no actual tariff changed.
- Fifteen browser reward cases passed: six language/viewport/theme captures,
  dynamic/disabled grants, homepage scenario, local-file continuity, article-page
  scenario, check-in, rejected social sign-in, modal priority and post-result offer.
  OAuth navigation, upload, check-in and generation responses were simulated.
- The existing eleven-case popup/direct-generation suite also passed, preserving
  five seconds / three hours, mobile/draft/interaction suppression, one quoted
  submission and the insufficient-balance purchase entry.
- All 120 public URLs passed the original SEO snapshot, excluding only exact
  reviewed additions. The gift button occurs in 108 shared-header pages. Sitemap
  XML was byte-identical to the preceding production version. Homepage scene,
  schema/video-page evidence and startup JavaScript budgets passed.
- Visual review at 1440px and 390px confirmed the current cyan/navy theme, loaded
  artwork filling the desktop panel, mobile scrolling and no page overflow.
  The selected-parameter estimate is approximate; the server quote still governs
  submission. No real Google login, customer credit claim, paid inference or
  payment was executed by these automated tests.

The reviewed new reward block, helper and stylesheet are added to the source
boundary. A hydration-sensitive disabled entry and the inherited contain-image
style were repaired before release. Auth errors return to the existing sign-in
recovery route, retaining the intended generator callback. Evidence resides in
`.artifacts/creator-rewards/`; production verification is recorded there separately.

## Owner-requested automatic welcome dialog — 2026-10-28

The owner requests the pictured welcome-credit dialog appear automatically.
The existing homepage scheduler now opens that same reward surface for signed-out
visitors after five seconds; signed-in visitors retain the creative-scene prompt.
Both share the existing three-hour browser cooldown. Phone widths below 768px,
saved prompt drafts, generator interaction, hidden pages and another open dialog
suppress automatic interruptions. Wait for session/config resolution without
restarting the five-second deadline or forgetting earlier generator interaction.
Manual gift opening remains available on phones and all public-header pages.

There is one scheduler; the reward dialog does not introduce a second timer.
Its cancelable request is acknowledged only by a ready signed-out reward surface.
Opening either reward path suppresses the creative prompt, and a consumed request
cannot open multiple reward surfaces. Automatic reward analytics use homepage_auto;
manual entries retain header_reward. No forced sign-in, automatic generation,
credit grant, pricing change, new countdown or SEO-content rewrite is introduced.
The separate cursor effect has been fully reverted in commit 7be7c8641c29.

Automatic-dialog acceptance: the eleven-case clock-controlled popup/submission
suite verifies the signed-out reward surface, signed-in scene surface, five-second
minimum, three-hour reload/expiry behavior, phone/draft/interaction suppression,
one quoted submission and the insufficient-balance purchase path. Four deferred
session/config cases verify late readiness and retained early interaction; mobile
manual opening also passes. Four EN/ZH desktop/phone cases confirm the cursor
canvas, switch and renderer requests are absent and generator input still works.
The existing 120-URL SEO snapshot, TypeScript, source/built baseline, reward/cooldown
unit cases, sitemap evidence and startup budgets passed. Browser auth/inference
responses are simulated; no real payment or paid generation was triggered.
