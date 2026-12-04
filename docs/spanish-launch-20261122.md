# Spanish launch — 2026-11-22

## Scope

Publish exactly eight Spanish public pages: /es, /es/free, /es/pricing,
/es/seedream-5-5-transparent-png, /es/seedream-5-5-multi-turn-editing,
/es/seedream-5-5-product-photo, /es/seedream-5-5-poster-generator, /es/prompts.
The owner explicitly authorized this scope in the supplied screenshot.
Other editorial pages remain in their published languages. Unsupported /es
editorial aliases redirect to English rather than creating indexable duplicates.
Community prompt text and source attribution retain their original language;
the surrounding Spanish interface explains this. This is not a full translation
of the admin console or the entire existing public URL inventory.

## Preserved behavior

Shared generation controls, model/pricing/refund logic, public image access,
100/50 configurable signup/Google rewards and configurable expiry are retained.
Spanish reward copy reads the same public configuration. Free-page copy explains
eligibility, one-time rewards, matching-email verification, expiry, and that
unlimited free generation is not offered. Existing popup/retention timing and
eligibility are unchanged. Stripe receives Spanish UI locale for Spanish checkout
without changes to amounts, products, callbacks, or entitlements.

## SEO and protected baseline

Spanish titles, descriptions, self-canonicals, reciprocal hreflang and sitemap
entries are limited to the eight pages. Private Spanish routes remain excluded.
Sitemap grows from 279 to 287 URLs; public prerender pages grow from 307 to 315.
Regression comparison preserves the 307 previous pages' titles, descriptions,
canonicals and structured data. Spanish alternates are added where appropriate.

The protected homepage baseline was refreshed only for eight explicitly affected
source files and existing Spanish copy snapshots, as required by the owner's
translation request. Existing non-Spanish copy snapshots and page composition
were preserved. Source and built homepage baseline checks passed.

## Validation

- pnpm build, pnpm cf:build, pnpm typecheck: passed.
- i18n validation: 4 locales, 4325 keys, no missing/extra keys or placeholder errors.
- Locale publication, authentication navigation, embedded checkout tests: passed.
- Creation nudge, signup rewards and welcome offer regression tests: passed.
- Eight pages at 1440/768/390 widths: 24 checks, no page errors or horizontal overflow.
- Home/pricing light-theme smoke checks at desktop/mobile: passed.
- Desktop/mobile mocked authenticated flows: Google callback preserves Spanish,
  three-image quote and insufficient-credit purchase dialog work, checkout return
  stays Spanish. Test rewards 137/63/45 confirm copy reads configuration.
- No real Google login, paid generation, or purchase was performed in these tests.
- Security scan: no high findings; two pre-existing oversized audit-image warnings.

Artifacts: .artifacts/spanish-20261122/ (build logs, screenshots, SEO and flow results).
Release: cfb99e11fa47; Worker seedream55ai-com; domain seedream55ai.com.
No database migration or production configuration changes.

## Production verification

Deployment succeeded. Worker version: 0ae89970-039d-4149-b9a0-21e034fd8f97.
All eight production URLs returned HTTP 200 with Spanish language/title,
canonical and Spanish hreflang. Production sitemap contains 287 URLs, exactly
eight Spanish entries. /es/models redirects to /models as intended.
Automatic IndexNow submission returned HTTP 200 (269 changed URLs); this is
submission acknowledgement, not a guarantee of indexing.
