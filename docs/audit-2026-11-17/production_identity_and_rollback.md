# Production identity and rollback

Domain: seedream55ai.com. Cloudflare Worker seedream55ai-com; D1 seedream55ai-db (ba2b4deb-0d46-468a-b9e9-287872b387de); R2 seedream55ai-uploads.
Local source: E:/GitHub/seedream55ai.com, branch codex/seo-seedream-2026-10-31, HEAD 81f3316f1fade2a52989432d259f8d1b9230b3d0 with substantial uncommitted source. HEAD alone is NOT a reproducible production snapshot. Previous release APP_BUILD_VERSION 57ab632 differs from HEAD; use actual artifact and Cloudflare version as deployment identity.
Current confirmed release: 1ecd7d78-8f5f-4fee-bb48-a7c5f53bbf5c, generated from .artifacts/purchase-demo-release-output after removal of demo assets. Previous a948eb55-2170-43e4-941b-07b2403691d3 includes withdrawn demo: do not restore it wholesale.
Rollback requires owner authorization and scoped artifact inspection. Preserve current release assets and deployment logs under .artifacts/purchase-demo-200. No database or payment rollback executed. No old GitHub main deployment allowed.
