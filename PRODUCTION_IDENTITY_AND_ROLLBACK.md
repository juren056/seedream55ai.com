# Seedream55AI production identity and rollback

Verified read-only on 2026-11-16, Asia/Shanghai.

| Item                                  | Evidence                                                                                                                                                                                                                            |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Host and authoritative DNS            | `https://seedream55ai.com`, Cloudflare custom domain; `thomas.ns.cloudflare.com`, `sandy.ns.cloudflare.com`                                                                                                                         |
| Worker                                | `seedream55ai-com`                                                                                                                                                                                                                  |
| Active deployment                     | `1f385466-b719-4ab5-9d26-fc858e6fc293`                                                                                                                                                                                              |
| Active Worker version                 | `a0118bc8-fa22-49d4-90cc-14d1a1b9476a`, 100% traffic, deployed 2026-11-16 12:44 Shanghai                                                                                                                                            |
| Local artifact for the active version | `.artifacts/acceptance-20261116-final-output` and `.artifacts/acceptance-20261116-final-deploy.log`                                                                                                                                 |
| Previous production version           | `b7f739ee-87a4-41ef-8502-cd0f1b2acdd2`, deployment `3dbc347c-9dad-4543-b079-c463e88b9741`                                                                                                                                           |
| Source repository and branch          | `juren056/seedream55ai.com`, `codex/seo-seedream-2026-10-31`; HEAD `81f3316f1fade2a52989432d259f8d1b9230b3d0` plus working-tree changes                                                                                             |
| Remote main                           | `3b271eb4c5d5e3377e6df382442a9219f4b332f4`, live `git ls-remote`                                                                                                                                                                    |
| Build marker                          | `APP_BUILD_VERSION=57ab632` is static and does not identify the working-tree build. The live artifact does not have an exact Git commit SHA.                                                                                        |
| Data resources                        | D1 `seedream55ai-db`, binding `DB`, ID `ba2b4deb-0d46-468a-b9e9-287872b387de`; R2 `seedream55ai-uploads`, binding `IMAGE_BUCKET`; `ASSETS` Worker static assets                                                                     |
| Scheduled job                         | `17 * * * *` UTC                                                                                                                                                                                                                    |
| Actual release commands               | `pnpm build` with Cloudflare preset, then `pnpm cf:ci:build --prebuilt` and `pnpm cf:deploy --prebuilt --release-config <artifact>/server/wrangler.json`. Cloudflare recorded the upload; remote main is not the deployed revision. |
| Artifact checksums                    | sitemap SHA-256 `02bbff602b7fae221961844afd293220b9316a8157883c14faceaa74227fd0b6`; generated Wrangler config SHA-256 `6516ab4401fa719ea01ff4bae802ff0471e7d33384ab56c42a6c4299b2b0a25e`                                            |

The verified live sitemap contains 279 URLs. Runtime reports Stripe ready and Mini at 100 credits for USD 2.99, Flex at 450 for USD 10.99 and Power at 1,200 for USD 25.99.

## Rollback

To restore the verified pre-acceptance version after a later release, first check live traffic and version, then use the pinned Worker version.

```powershell
pnpm exec wrangler deployments status --config wrangler.production.json --json
pnpm exec wrangler rollback b7f739ee-87a4-41ef-8502-cd0f1b2acdd2 --config wrangler.production.json
```

If reverting the Mini Pack release itself, the immediately preceding verified target is `a599fe27-4386-4179-ae7c-66024c3e24df`. Verify the pinned version serves 100% traffic and `/`, `/pricing`, `/sitemap.xml`, `/api/config/public` and `/api/payment/products` respond correctly. Worker rollback does not rewind D1 orders, credits, or subscriptions. Avoid rebuilding from remote main.
