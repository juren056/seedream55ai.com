# UI/UX and SEO production release — 2026-11-21

- Production: https://seedream55ai.com
- Worker: `seedream55ai-com`
- Version: `d2d32701-c053-4603-be31-303746d3d8ef`
- Previous version: `78029072-4c9b-4ee9-945f-59eb84e9b292`
- Release directory: `.artifacts/studio-redesign/release-cc55c7079fd3`
- Deployment: `pnpm cf:deploy --prebuilt --release-config <release>/wrangler.json`

## Scope and release gates

Published the completed SEO and UI/UX refinements documented in `docs/uiux-completion-20261121.md`. Preserved the approved homepage composition and protected business functionality. No database migrations, credential changes, paid generations or payment transactions were performed.

The checked production build was reused from `.artifacts/uiux-completion-20261121/output-cf`. Production deployment reran the source/copy/image baseline checks successfully. Prior production build, TypeScript and UI regression results are recorded in the completion report. Security worktree scan found zero HIGH findings; two MEDIUM findings concern large local audit screenshots, which are not included in the public release.

The historical packaging helper referenced a missing local directory. A release configuration was instead prepared from the verified generated Worker configuration and matched against the production identity. 269 assets referenced by the previous live pages were retained for existing browser tabs; all 283 discovered asset checks succeeded. Deployment uploaded 407 changed files and reused 4,116 existing files.

## Live verification evidence

Evidence is stored in `.artifacts/release-uiux-20261121/`:

- `deploy.log`: successful upload and domain activation, with production version ID.
- `live-http.json`: homepage, Chinese/Japanese homepages, pricing, prompts, robots, sitemap, public config and model endpoints; representative canonical and description checks; 279 unique sitemap entries.
- `live-routing.json`: English/Japanese untranslated how-to aliases redirect to the Chinese guide; unauthenticated admin users API rejects access in its JSON envelope.
- `live-browser.json`: desktop/mobile, Chinese/Japanese and light theme interactive checks; prompt visibility, no horizontal overflow, no automatic reward dialog, working three-way pricing selection, no uncaught page exceptions.
- `live-*.png`: screenshots of the deployed site.

These checks do not constitute live payment or paid generation transactions, or field Core Web Vitals measurements.
