# LaunchBuff badge — 2026-11-26

The owner supplied the platform's exact Seedream product URL and badge code after selecting its free listing flow. This explicitly authorizes adding the visible badge and publishing the scoped footer change, followed by platform verification.

The owner subsequently requested matching flowaivideo.org’s moving badge row below the copyright. The badge is in a separate footer-bottom strip, with fixed 256×80 dimensions, responsive maximum width, lazy loading and keyboard focus styling. A reusable optional badge slot keeps product content in the footer block. The outgoing link retains noopener/noreferrer and matches the owner-supplied noopener/noreferrer attributes; LaunchBuff rejected the initial additional nofollow attribute. No homepage sections, popup/retention, pricing, auth or generation behavior changes.

Only the reviewed `src/blocks/footer.tsx` and `src/styles/banana-chrome.css` source hashes is refreshed in the homepage baseline for this explicitly requested addition. The existing page composition and other baseline hashes remain intact. Validation evidence is stored in `.artifacts/launchbuff-20261126/`.

## Acceptance and release

The final moving-strip build passed `pnpm cf:build`, approved homepage baseline verification, 420-page SEO comparisons (title/H1/description/canonical preserved, sitemap byte-identical), and 24 language/viewport/theme combinations. All badge images loaded. A separate interaction check passed: badge below copyright, horizontal movement, hover/focus pause, reduced-motion stop, and no horizontal overflow. Desktop/mobile screenshots were visually reviewed. TypeScript passed; security scanning reported zero high findings and two pre-existing large audit-image warnings.

Deployed final version `03135a6c-ed52-42e3-82b3-8b319b3e6aeb` to the approved Seedream Worker/domain. All four live homepages contain the footer strip and owner-supplied link attributes. No database migration or payment occurred.

LaunchBuff verification returned: “Badge verified — your listing is now live.” Public product page verified at https://launchbuff.com/products/seedream-5-5-wj88vk with Seedream title, description, features and links. Its Visit Site href is https://seedream55ai.com/?ref=launchbuff and rel is `nofollow ugc noopener noreferrer`. The Black Friday deal was submitted separately and remains subject to platform review.
