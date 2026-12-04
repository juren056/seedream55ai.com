# IP-based reference prices with USD settlement

Later owner revision: conversion is now limited to homepage pricing cards,
the dedicated pricing page and modal price cards. See `docs/currency-scope-20261128.md`; the other
display surfaces listed below have been restored to USD.

Owner request: show local-currency reference prices by IP, clearly state USD
settlement at all price entry points, test, then deploy without another approval.

## Display contract

All product amounts, discounts, renewals, credit grants, order history and email
amounts remain denominated in USD. Country detection uses the existing trusted
Cloudflare request context; no IP or customer data is forwarded to the rate feed.
Public HTML remains the same USD version for all visitors and search engines.
Only the hydrated display uses a private, no-store geography response. A manual
reference-currency selection takes precedence and persists locally across pages.

Rates come from Frankfurter v2 blended USD reference rates, cached for six hours
in memory and the Cloudflare edge cache. Concurrent lookups share one promise;
outages back off for five minutes. Invalid, non-fiat, future or more than seven
day old quotes are discarded. Missing/expired rates or unknown countries fall
back to USD. Data collection/query errors cannot block checkout. The interface
states that rates/fees applied by the customer's payment provider can differ.

Country/currency data is derived from Unicode CLDR currencyData on 2026-11-28,
selecting currently valid legal tender entries. Source:
https://github.com/unicode-org/cldr-json/blob/main/cldr-json/cldr-core/supplemental/currencyData.json
(Unicode License v3: https://www.unicode.org/license.txt).
Reference API documentation and commercial/cache terms: https://frankfurter.dev/.

Current production configuration has no Managed Payments tax code. Standard USD
Stripe sessions now explicitly disable Adaptive Pricing, including hosted,
embedded, subscription and Alipay sessions. Existing fixed image-pack checkout
already disabled it. No provider credentials or dashboard configuration changed.
The optional Managed Payments path is preserved rather than silently changing
merchant-of-record responsibilities.

## Surfaces

- Homepage/full pricing: reference price, USD amount, original/annual comparisons,
  range alternatives, and recurring USD disclosure.
- Account upgrade: shared price component and currency controls; small screens
  place price below the plan name so longer local amounts cannot overlap it.
- Generation purchase, mini credit pack, image-pack pricing/ribbon/dialog/account
  entries and low-balance offer: local reference with USD settlement disclosure.
- Checkout: USD remains the primary payable amount; local price is secondary.
- Image/model cost examples and draft calculator: reference conversions alongside
  USD amounts. Published editorial price examples and schema stay in USD.

Popup mounts, trigger timing, eligibility, suppression, offer clocks, rewards,
prices and payment/credit business logic are preserved. No migration is needed.

## Validation before release

Pure/core tests passed: country mapping, four-language formatting, manual choice,
JPY rounding, sub-cent precision, rate validation/staleness, offline fallback,
cache/concurrency/backoff, private response and no IP forwarding. Stripe hosted,
embedded and subscription fixtures verify unchanged USD amounts and disabled
Adaptive Pricing. Existing managed-payment and Alipay fixtures passed.

Visual review used an isolated fixture mounting the actual price/upgrade
components, actual compiled site CSS, QueryClient and RouterProvider, with
controlled HKD/JPY/EUR rates. Full Vite Start dev requests stalled, so that server
was stopped; the isolated fixture avoids changing production accounts. Reviewed
dark/light themes, manual JPY/EUR switching and synchronization, 390/768/1440
widths, and upgrade-dialog text geometry. No page overflow or plan/price overlap
remained. Temporary browser viewport overrides were reset. The Impeccable
mechanical detector returned no findings. Production artifact checks and live
verification remain required before completing this task.

Only task-touched source hashes and the two price-parameterized image-pack labels
may be refreshed in the homepage baseline after this scoped visual review. The
homepage composition, artwork, model identity, typography system and all other
protected strings are preserved.

Artifact directory: `.artifacts/local-currency-20261128/`.

## Released and live acceptance

Production version: e1aa1647-a1c2-4f02-b737-c82a625c0efb, deployed to seedream55ai-com / seedream55ai.com on 2026-11-28. No database migration, provider secret change, actual payment or customer email was performed.

Final pnpm cf:build passed with 420 public pages and source/built homepage gates. TypeScript, reference/core tests, actual price-component rendering, welcome-offer, prepaid, embedded/hosted Stripe and image-pack regressions passed. The compiled Worker passed HK/JP/ES/XX tests, including trusted CF metadata versus forged headers, cold concurrency, cache/backoff, private response and offline USD fallback. SEO comparison found unchanged title/H1/description/canonical/OG metadata on all 420 public paths and an unchanged sitemap.

Generation/draft credit-cost conversions now explicitly say USD equivalent only; purchase surfaces say charged in USD. The first build was superseded before deployment to make this distinction; only the final tested build was published.

Live HTTP acceptance: the new private/no-store API returned country JP and 152 usable rates; HKD/JPY/EUR/CNY reference dates were all 2026-11-28. EN/ZH/JA/ES pricing pages returned 200 with localized USD settlement text. Live browser acceptance confirmed automatic JPY, manual CNY synchronized across monthly cards and image-pack ribbon, unchanged USD 7.99/18.99/44.99 monthly amounts, and the recurring USD disclaimer. At 390px, page overflow was false and the reference price fit inside the existing 44px promotional ribbon. Temporary viewport and currency overrides were reset to default/auto; the Chinese pricing page was retained for review.

Security scan: zero HIGH; two pre-existing MEDIUM oversized audit PNGs, excluded from release assets. No git commit performed.

### Existing performance warning (not concealed or rebaselined)

The unchanged global startup verifier's 900000-byte budget is already exceeded by the previous release on the homepage and model guide. Measured normalized gzip before/after: homepage 928300 -> 928510 bytes (+210); model guide 1031784 -> 1032114 (+330); Chinese prompts 986494 -> 986709 (+215, below its 1200000-byte budget). The old absolute budget was not changed. A task-specific comparative resource check passed with no material regression; the existing absolute-budget shortfall remains open. Evidence: .artifacts/local-currency-20261128/startup-comparison.json.
