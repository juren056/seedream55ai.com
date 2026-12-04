# Reference currency display scope — 2026-11-28

Owner requested keeping local reference-currency conversion only on the homepage
pricing cards and the dedicated pricing page, then explicitly added modal price
cards to the retained scope, while restoring the other surfaces.
This supersedes the all-entry-point display scope in
`docs/local-currency-reference-20261128.md`.

Retained: shared homepage/pricing plan cards and their currency selector, USD
settlement disclosure, original/annual prices and credit ranges. Dedicated pricing
page image/credit-pack cards and cost examples also retain their reference prices.

Restored to USD without reference conversion/selector/disclaimer blocks: top
promotional ribbon, generator offer, low-balance offer, account
credit-pack entry, checkout, Seedream task calculator and Seedance draft calculator.
The generator's redundant converted cost line was removed. The reusable mini-pack
component permits conversion only in its pricing placement, not first-image UI.

No actual prices, provider settings, currency of settlement, discounts, reward
eligibility, popup timing/frequency, offer mounts, task/credit logic or account
data were changed. Previously approved USD Stripe checkout settings are preserved.
The recent four-language homepage FAQ is preserved. No migration is required.

Owner follow-up: modal price cards also retain conversion. Account upgrade,
generation purchase and image-pack dialogs show the local reference amount with
the USD amount and USD settlement label. No additional currency selector or long
disclaimer is added to these dialogs; they share the pricing-page preference.

## Verification

Actual component browser fixture: manually changed reference currency from JPY to
EUR and verified that pricing cards/pack card update while ribbon, generator,
checkout and task estimates stay in USD. Following the owner revision, upgrade,
purchase and image-offer price cards also convert, with USD settlement labels but
no extra currency selector. Reviewed screenshots at 390px and 1440px. TypeScript
passed. Only the explicitly touched protected source hashes were refreshed after
review; protected copy and artwork hashes were unchanged.

The image-pack modal stacks the quantity below its price and keeps the amount
on one line at a responsive font size. This prevents currency labels or decimal
digits from breaking across lines; browser geometry checks verify the line fits.

Evidence: `.artifacts/currency-scope-20261128/`. Build, SEO preservation, security
scan and online acceptance are recorded with the release.

The worktree security scan found zero HIGH issues and the same two pre-existing
MEDIUM oversized audit PNGs outside release assets. Manual review confirms this
scope changes display formatting only: no raw HTML, new external input, auth,
payment or credit state change. The task files pass formatting and whitespace
checks. No commit was made.

Production `pnpm cf:build` passed: 420 public pages, sitemap, robots and eight
agent documents. All eight home/pricing locale paths retain conversion markup;
the remaining 412 pages have no reference-price or currency-notice markup.
All 420 pages preserve SEO title/H1/description/canonical/OG image, the sitemap
is unchanged, and all four homepage FAQ sections are identical to the prior
release. Generated source/built homepage gates passed.

Final comparative startup check passed: homepage normalized gzip 935808 → 935607 bytes;
model guide 1039411 → 1039207; Chinese prompts 994008 → 993801. The existing
900000-byte absolute warnings on homepage/model guide remain unresolved; original
thresholds are unchanged. The measured final task delta is a small reduction.

## Released and verified

Final Cloudflare version `b09c18a8-f21c-4cf8-903c-3cfd8e652e25` is live on
`seedream55ai-com` / `https://seedream55ai.com`. It includes the owner's modal-card
follow-up and replaces interim version `9d7ec905-6200-49b6-b0c6-242ad3e22cfa`.
The verified build was deployed with `cf:deploy --prebuilt`; no database migration,
provider setting/secret change, payment, paid generation or customer email occurred.

Live acceptance passed 12 views: homepage, pricing and Seedream workspace in each
of EN/ZH/JA/ES. EUR conversion remains in home/pricing cards and image-offer dialogs,
with visible USD settlement labels and a single-line amount. Ribbons and ordinary
workspaces stay USD, with no reference-currency controls or price markup outside
the retained surfaces. Mobile and desktop screenshots are recorded. Upgrade and
generation-purchase modal components were checked in the isolated actual-component
fixture rather than consuming a production account's credits.

The live price test uses a separate headless visitor with the unrelated creation
nudge's existing cooldown already recorded, avoiding an automatic overlay during
price clicks. No production popup policy was changed. Live screenshots and
`live-acceptance.json` contain the final successful four-language run.
