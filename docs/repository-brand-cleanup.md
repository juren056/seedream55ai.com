# Repository brand cleanup — 2026-10-28

Owner authorization: remove old website domains and unused source-site branding, preserve existing behavior, verify and automatically deploy to Seedream.

- Removed seven unused public legacy logo/social assets, four promotional exports, the obsolete brand archive and a tracked Python cache.
- Updated two old release helpers and the Wrangler example to the Seedream identity; existing production guards remain authoritative.
- Replaced former website domains in test fixtures. Historical documentation uses reserved `.invalid` addresses and explicit historical disclaimers, rather than claiming the old observations occurred on Seedream.
- Historical evidence now uses complete HTTPS URLs for the identical local reference assets on the Seedream host, preserving the generator draft URL validation contract. The 20 model IDs, prompts, output hashes, measurements and costs remain unchanged; the manifest explains this provenance.
- Removed old source-domain comments from two stylesheets without changing any CSS rules.
- Added `pnpm test:brand` to detect former website hosts, retired brand assets, release identity mistakes and missing historical reference images.

Preserved: current Seedream branding, metadata and URLs, legitimate Nano Banana model names/provider IDs, retired-route handling, existing component/CSS/storage identifiers, all account/payment/generation logic and customer records. Compatibility identifiers are not public website branding and must not be renamed by a string replacement.

Git history is retained for recovery. Generated build caches and previous releases under ignored artifact directories are not source and must not be reused as a new release.
