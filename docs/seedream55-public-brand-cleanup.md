> Historical source-project record. This is not a current Seedream deployment instruction. Use `wrangler.production.json` for production identity.

# Seedream public-brand cleanup — 2026-10-26

The owner requested a thorough audit and replacement of legacy Nano Banana branding, preserving Seedream SEO/GEO and existing business functions. Automatic deployment is authorized by the owner's standing instruction.

## Scope and identity

Deploy only Worker `seedream55ai-com`, domain `https://seedream55ai.com`, D1 `seedream55ai-db` (`ba2b4deb-0d46-468a-b9e9-287872b387de`) and R2 `seedream55ai-uploads`. No migration, secret rotation, account grant or original-site deployment is part of this change.

The initial rendered audit found legacy text, metadata or links on 29 English public routes. The correction covers active translations, model discovery, fresh generator/composer defaults, prompt handoffs, community presentation, API/MCP guidance, About, evaluation methodology, social-image metadata and indexing/discovery documents. The fifteen homepage scenes, existing layout, double-leaf icons and all 1,488 community images remain.

## Search and evidence rules

- Current Seedream URLs retain their canonical, hreflang and indexability behavior. Do not rename current articles or redirect unrelated legacy pages to the homepage.
- `src/config/retired-public-paths.json` lists obsolete branded content and aliases. The Worker returns HTTP 410 with `X-Robots-Tag: noindex, follow`; locale, trailing-slash, encoded and `.html` variants are covered. Their 126 prerendered locale files leave the public release and their URLs leave the sitemap and recommendations.
- The public model directory and new model choices omit the legacy family. Model identities are never relabeled as Seedream. New generic tasks use the actual Seedream 5.0 Pro configuration; the homepage retains the Seedream 5.5 product identity and its real availability checks.
- Older private drafts and task history retain their original identities, endpoints and prices. Provider IDs, billing tables and real API adapters remain compatible.
- Community cards use neutral reference labels. Prompts may be adapted for a new Seedream task, while raw source catalogs, authors, licenses and original prompt text remain intact. `/data/*` and `/evidence/*` receive noindex headers; they remain accessible for attribution and historical verification.
- Evaluation methodology is a Seedream testing protocol, not a claim that old outputs were Seedream tests. API guidance is a non-executable integration checklist with no guessed model endpoint or fabricated benchmark.

## Acceptance and evidence

Evidence is stored under `.artifacts/brand-residue/` (not committed because it contains large build and browser artifacts).

- `scripts/verify-public-brand-policy.ts`: retirement variants, active-route safety, Seedream discovery and truthful source attribution.
- `scripts/verify-public-brand-html.py`: all rendered content, accessible labels, metadata, links, JSON-LD, search/AI documents; compares surviving canonical, hreflang and robots values against the prior production artifact. Search-engine ownership-token HTML is explicitly excluded from the content-page count.
- `browser-local.log`, `deep-local.log`, `local/report.json`, `local/deep-brand-report.json`: desktop/mobile, dark/light, 15 scenario handoffs, twelve English/Chinese article pages, prices/checkout confirmation, deep branding, chooser keyboard behavior and community prompt handoff. Browser actions do not submit a generation or payment.
- `pricing-hydration-local.log`: immediate cached-config regression for English desktop and Chinese mobile pricing/auth navigation.
- `startup-js.log`: compiled initial module sizes against existing page budgets; the retired comparison fixture is replaced with the current Seedream family guide.
- `business-integrity.json`: 35 payment, credit, auth, configuration and provider/API files match the pre-change hashes.
- Type checking, full production build, prerender, i18n validation, credit ledger, prepaid membership, creative registry, model catalog, auth navigation, homepage carousel/scenarios, public routes, brand and agent-discovery checks are required before release.
- Worktree and staged security scans plus manual diff review are required before each commit. No new SQL, HTML injection, raw component fetches, credential exposure or paid-request bypass is introduced.

Production receipts and final acceptance are recorded below after release verification.

## Final local acceptance

Production build, all 1,418 prerendered pages and TypeScript checking passed. All thirteen recorded unit/registry/i18n checks returned exit 0. The final rendered scan found no legacy branding in public text, accessible labels, metadata, links, JSON-LD or the ten discovery documents; 1,418 canonical, hreflang and robots comparisons were unchanged.

Browser acceptance passed in dark English at 1440px, dark Chinese at 390px, light English at 768px and light Chinese at 390px. All fifteen scenario handoffs, twelve English/Chinese article views, prices, checkout confirmation and cached-config hydration passed without JavaScript errors or paid task submissions. The separate deep review passed thirty route visits, public model chooser checks, Enter-key selection retention, source-attribution dialogs, Seedream prompt handoffs, retired URL responses and raw-source noindex headers. The Chinese poster share-image metadata matches its actual 1279 × 853 dimensions.

The deep browser review waits for page load and asserts actual UI behavior; it does not require unrelated external connections to become globally idle. The startup JavaScript measurements remain within the existing page budgets. This is not a paid generation, completed payment or OAuth-provider sign-in test.

## Changed files

- `docs/homepage-baseline.json`
- `docs/homepage-restoration.md`
- `docs/seedream55-public-brand-cleanup.md`
- `messages/ar.json`
- `messages/de.json`
- `messages/en.json`
- `messages/es.json`
- `messages/fr.json`
- `messages/hu.json`
- `messages/it.json`
- `messages/ja.json`
- `messages/ko.json`
- `messages/nl.json`
- `messages/pl.json`
- `messages/pt.json`
- `messages/ru.json`
- `messages/th.json`
- `messages/tr.json`
- `messages/vi.json`
- `messages/zh-TW.json`
- `messages/zh.json`
- `package.json`
- `public/_redirects`
- `scripts/prerender-public.mjs`
- `scripts/verify-agent-discovery.ts`
- `scripts/verify-client-startup.mjs`
- `scripts/verify-public-brand-html.py`
- `scripts/verify-public-brand-policy.ts`
- `scripts/verify-public-creative-pages.ts`
- `src/blocks/banana-home.tsx`
- `src/blocks/credit-pack-offer.tsx`
- `src/blocks/free-experience.tsx`
- `src/blocks/nano-site.tsx`
- `src/blocks/prompt-directory.tsx`
- `src/blocks/prompt-library.tsx`
- `src/blocks/seo-editorial.tsx`
- `src/blocks/verified-examples.tsx`
- `src/components/banana-composer.tsx`
- `src/components/banana-generator.tsx`
- `src/components/banana-prompt-library.tsx`
- `src/components/banana-scene-workbench.tsx`
- `src/components/banana-workflow-library.tsx`
- `src/components/creative-studio-workspace.tsx`
- `src/components/dedicated-tool-workspace.tsx`
- `src/components/homepage-showcase-carousel.tsx`
- `src/components/model-picker.tsx`
- `src/config/nano-site.ts`
- `src/config/public-creative.ts`
- `src/config/public-prerender-paths.json`
- `src/config/retired-public-paths.json`
- `src/config/search-indexing.ts`
- `src/content/pages/about.en.mdx`
- `src/content/pages/about.zh.mdx`
- `src/content/pages/evaluation-method.en.mdx`
- `src/content/pages/evaluation-method.zh.mdx`
- `src/lib/generator-entry.ts`
- `src/lib/prompt-library.ts`
- `src/lib/public-brand.ts`
- `src/routes/prompts/$category.tsx`
- `src/server.ts`

## Production release and acceptance

- Application source: `4e68b29697f88d6c62c00917eeb90d371ee3d548`.
- Cloudflare version: `eba4b648-fe74-4c88-a706-9f46ce53e144` on `https://seedream55ai.com`.
- Production identity/baseline guards, server minification and dry run passed. Worker upload measured 15,800.06 KiB raw / 3,647.30 KiB gzip. Deployment uploaded 1,619 changed assets; 3,329 existing assets were reused.
- `online-http-report.json`: ten current pages, eight retired URL variants, three raw-source noindex checks, ten discovery documents, two anonymous paid-action guards and the anonymous admin guard passed. The API release header is `4e68b29697f8`. Fifty-nine scene/auth/icon files matched local hashes. WWW redirects preserve the path and query.
- `online/report.json` and `online/deep-brand-report.json`: the four viewport/theme reviews, twelve article views and thirty deep-route visits passed. Model choosers, keyboard selection, source attribution and Seedream prompt handoff passed. The online cached-config hydration regression passed in both tested locales without JavaScript errors.
- Original Worker `legacy-source-com` remains at `24f9d8b3-ed60-4482-87b0-fe7141246b54`. Secret names remain `AUTH_SECRET` and `CONFIG_ENCRYPTION_KEY`; no secret update command or database migration was run. The 35 business-source hashes remain unchanged.
- Security scans of all 60 changed files and manual diff review passed before the application commit. The worktree was clean after that commit and deployment; this final update records evidence only and does not change the running application.

Screenshots are in `.artifacts/brand-residue/online/`, including `homepage-dark-en-1440.png`, `homepage-light-zh-390.png`, `brand-models-en-1440.png`, `brand-api-en-1440.png`, `prompt-source-zh-390.png` and the pricing/auth/article views. This acceptance verifies public presentation, navigation, quotes and access guards; it does not claim a completed real payment or paid generation.
