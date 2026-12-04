> UTC: 2026-11-18T01:30:35.307818+00:00
> HEAD: `81f3316f1fade2a52989432d259f8d1b9230b3d0` **plus dirty working tree; not a production source SHA**
> Environment: Windows local source, in-memory SQLite/D1 adapter, fixture browser; production public reads only.
> Scope: seedream55ai.com only. Evidence: code + local tests; no paid inference, live payment, migration or deployment.

# Production identity — BLOCKED for exact source SHA

| Identity                   | Read-only finding                                                        |
| -------------------------- | ------------------------------------------------------------------------ |
| Worker                     | seedream55ai-com                                                         |
| Domain                     | seedream55ai.com                                                         |
| D1                         | seedream55ai-db / ba2b4deb-0d46-468a-b9e9-287872b387de                   |
| R2                         | seedream55ai-uploads                                                     |
| Current Cloudflare version | dc34e343-44ad-4d72-b67d-f8023d42b81c, 100%, created 2026-11-17T16:24:49Z |
| Release artifact           | .artifacts/official-release-output                                       |
| Working branch             | codex/seo-seedream-2026-10-31                                            |
| Local origin/main          | 3b271eb4c5d5e3377e6df382442a9219f4b332f4, 2026-10-23T21:38:48+08:00      |
| Previous scoped release    | 1ecd7d78-8f5f-4fee-bb48-a7c5f53bbf5c                                     |

The production release contains November features absent from old main (official video galleries, targeted notices, acquisition/country records, offers, payment and generation fixes). Local HEAD alone is not the release: substantial uncommitted work and the historical build marker `57ab632` prevent a clean commit-only reconstruction. Release version/artifact provenance is known; an immutable complete source snapshot for that release remains a release blocker. Do not deploy old main or describe HEAD as exact production source.

Evidence: `.artifacts/seedream55-v2/production-deployments.log`, `baseline-public.json`, `sitemap.xml`; prior release `.artifacts/official-showcase/release-build.log` and `release-deploy.log`. Raw deployment logs may include account identifiers; do not publish them. No production data was mutated. Public prices/config were snapshotted read-only.
