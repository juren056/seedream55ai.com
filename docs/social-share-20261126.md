# Default social image replacement — 2026-11-26

Owner selected the Midnight Cloud Laundromat illustration and explicitly requested replacement of the default website share image and automatic deployment after verification.

The selected generated artwork is resized to 1200 × 630 and optimized as a 404,006-byte PNG at `public/brand/seedream55-social.png`. Its concept-illustration label is retained. This is editorial artwork, not evidence of a Seedream model run. The full-resolution original remains in the generation archive; the previous published PNG is backed up under `.artifacts/social-20261126/previous.png`.

`DEFAULT_SOCIAL_IMAGE` now has its own `midnight-cloud-20261126` cache version. Logo asset versions, article-specific images, page content, layout, model configuration, billing and popup behavior are unchanged. The single protected social image hash is refreshed for the owner's explicit selection; no other homepage baseline entry is changed.

Release evidence is stored under `.artifacts/social-20261126/`. Build and deployment use isolated Nitro directories and the existing approved Seedream Cloudflare identity. No database migration is required.

## Acceptance

- `pnpm cf:build` passed, including the homepage source/artwork and built-output gates.
- All 420 generated pages retain their visible body, title, H1, description, canonical and robots tags. Hydration manifests and generated module hashes are excluded from the body comparison. Sitemap bytes are unchanged. 256 default OG/Twitter image tags use the new version; page-specific images are unchanged.
- 24 language/viewport/theme combinations passed with no horizontal overflow; mobile and desktop screenshots reviewed. The local static test mocks API responses and blocks external requests; it is not a live billing/auth/provider test.
- PNG decoding passed at exactly 1200 × 630. SHA-256: `6c6e163418c58e5489e4c6bbbd02fca0cbda4b17f837e59ad94abb4aa190dba7`.
- Security scanner: zero HIGH findings; two pre-existing medium warnings for large audit screenshots. Scoped review adds no executable input or API behavior. No commit is made.
- Performance scope: optimized share image is about 395 KiB and remains metadata-only; no visible page image or stylesheet was added. No new Lighthouse/Core Web Vitals measurement is claimed.

## Release

Deployed Cloudflare version `707ee72c-69f8-45b5-a3ab-d92dcc1dae97` to `seedream55ai.com`. All four live homepage OG/Twitter tags reference the new image version and declare 1200 × 630. The live PNG matches the local SHA-256 byte-for-byte; robots, sitemap and public config respond successfully. Python urllib was rejected with 403; curl requests succeeded, including an independent image/png header check. No changes were made to access controls. Third-party cached previews may require a re-scrape.
