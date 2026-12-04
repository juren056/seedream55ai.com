# Generator-first Christmas page

Owner request: move the seasonal page's generator ahead of the templates and reconsider the layout.

`src/blocks/christmas-generator.tsx` now renders a compact introduction followed immediately by the existing generator, then templates, the published model example, practical guidance and FAQ. The tall hero image becomes a smaller, lazy-loaded example below the templates. The previous numbered steps and duplicate workspace introduction are removed. The main title text, metadata, route, generator props, selection/copy handlers and billing/retention behavior are preserved.

`#tool-generator` and `#christmas-templates` are retained: Browse templates moves down; Use template prepares the existing generator and returns up. The work changes only this block; the separate image/prompt gallery remains unchanged.

Validation evidence: `.artifacts/prompt-keywords-20261203/layout-*`. SEO comparison uses the preceding immutable production release `61152510c72e` as baseline, not a redefined snapshot.

Verified: full Cloudflare build, homepage baseline and breadcrumb policy; all 424 existing HTML records retain title/H1/description/canonical/robots/hreflang; 12 seasonal and three gallery handoff tests pass. Browser checks at 390/768/1440 CSS pixels in both themes show no overflow and the generator beginning around 446–502px from the page top. Browse templates moves down; selecting a portrait template returns the workspace to about 96px from the viewport top with edit mode and prompt correctly prepared. No paid request was submitted.

Published release `ed7d2705ed0f`, Cloudflare version `6820f245-84f6-49c5-bed7-9647a13eeddc`. Production desktop/mobile checks confirm the generator precedes templates, remains within the initial viewport, and has no horizontal overflow. IndexNow accepted the one changed page. Security scan found no HIGH issues; two pre-existing large audit PNG warnings remain outside this change.
