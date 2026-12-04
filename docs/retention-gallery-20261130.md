# Retention gallery B — 2026-11-30

Owner selected B and requested new imagery, then authorized deployment of all reviewed changes. The production offer now uses the selected brushstroke/city concept artwork, with desktop split composition and mobile stacked composition. The artwork is conceptual, not represented as a measured model output. Brand identity comes from app configuration. All four locales have native headline, caption and alt text.

Only presentation and three new localized strings change. Existing PricingRetention eligibility, claim endpoint, timers, persistence, applied-offer handling, checkout departure, suppression, and selection restoration remain unchanged. No provider credentials, price rules, schema, rewards, or account data are changed. No discarded continue-purchase card is restored.

The asset is a WebP derivative of the selected original in `.artifacts/retention-design-options-20261130/assets/creative-city-v3.png`; the original prompt/provenance is retained beside it. Public derivative: `public/images/offers/retention-creative-city-20261130.webp` (101122 bytes). No prototype scripts or mock APIs enter the release.

Validation evidence: `.artifacts/release-20261130/gallery-acceptance.json` records 32 locale/breakpoint/theme cases (320,390,768,1440). Actual source PricingRetention renders inside the real Base UI dialog. Tests verify loaded artwork, no horizontal overflow, minimum 44px actions, localized headings and applying the verified offer without creating an order. Desktop/mobile captures are retained in the same folder. Existing repeat-retention regression covers reentry, refresh deadline preservation, expiry/reclaim, Back to plans/browser Back, focus deferral and settled-payment suppression.
