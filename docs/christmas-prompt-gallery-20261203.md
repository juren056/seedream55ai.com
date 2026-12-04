# Christmas prompt gallery — 2026-12-03

## Scope

Owner changed the seasonal plan to a new `/christmas-ai-prompts` page and requested existing images rather than paid generation. The English gallery contains three published image examples with adapted prompts, linked to the existing Christmas generator. `/prompts` receives localized discovery copy in English, Chinese, Japanese and Spanish. Existing URLs, homepage, billing, safety, provider routing and retention rules are unchanged.

## Image provenance

All images are served locally as WebP, resized proportionally without cropping or watermark removal. Example model labels describe the source's published model, not independently verified runs. Adapted prompts prepare Seedream 5.5 and are explicitly not exact reproductions. No image API or paid generation was used.

| Asset          | Source and credit                                                                                                                                                              | Source-declared reuse evidence                                                                                                                                                                                                                                                                                                             |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `cocoa.webp`   | Jared Liu, curated by YouMind OpenLab; [pinned example](https://github.com/YouMind-OpenLab/awesome-seedream-4.5/blob/fd21eb654b096b37ec221240bbfc0299fd714773/README.md#L1819) | [Pinned CC BY 4.0 license](https://github.com/YouMind-OpenLab/awesome-seedream-4.5/blob/fd21eb654b096b37ec221240bbfc0299fd714773/LICENSE), copyright 2025 YouMind OpenLab. Downloaded through the ShakeLv archive with matching paired preview.                                                                                            |
| `product.webp` | [YepShot — Christmas Pine and Warm Bokeh](https://yepshot.com/explore/seasonal-christmas-pine-bokeh)                                                                           | [Archive](https://github.com/ShakeLv/awesome-image-prompt) explicitly declares CC BY 4.0 for this individual entry, copyright 2026 YepShot. Primary page confirms the paired prompt/model but does not repeat the archive's grant. Attribution retained; archive license evidence is not independent proof of the contributor's authority. |
| `chair.webp`   | [aimikoda — Wrapped Chair Prank Gift](https://github.com/aimikoda/nano-banana-pro-prompts#102-wrapped-chair-prank-gift), image 01                                              | Creator's README identifies all examples as their creations and declares CC BY 4.0.                                                                                                                                                                                                                                                        |

Image-source files, paired prompts and downloaded originals are retained in `.artifacts/prompt-keywords-20261203/`. Nicklaunches gallery thumbnails were excluded because its license applies only to text, not images. No outside images are labeled as this site's own results.

## Functional contract

Copy copies the visible adapted prompt. Use prompt navigates to the existing generator with an explicit Seedream 5.5 / 1K / one-output selection. Text examples clear stale references. The product example selects edit mode with no reference attached, requiring the user's product photo. No automatic submission. Source links use `noopener noreferrer`.

## Verification

Evidence and final release status are recorded after build and browser checks in the task artifact directory. New gallery is English-only with self-canonical and one sitemap entry; the other three locale URLs redirect to English rather than publishing untranslated duplicate pages.

Pre-release checks passed:

- `pnpm typecheck`, four-locale validation (4,994 keys each, no missing/extra/placeholder mismatches).
- `scripts/tests/christmas-gallery.test.ts` and existing seasonal/analytics checks; no provider or payment requests.
- `pnpm cf:build`, homepage baseline and breadcrumb policy (422 public routes).
- Metadata comparison against 423 existing HTML records: only the four `/prompts` pages changed title/H1/description; canonical, robots and hreflang remained unchanged.
- Gallery at exact 390/768/1440 CSS pixels in dark/light themes: no horizontal overflow. Four localized prompt pages checked at phone and desktop widths.
- Browser copy and all three prompt handoffs. Found and repaired missing `tool-generator` anchor on the existing seasonal page. Final click lands with the generator about 96px below the viewport top and the expected prompt populated.
- Worktree security scanner: zero HIGH findings. Two existing MEDIUM findings concern old 6–7 MB UI-audit PNG files; neither is a new public asset or introduced by this task. No commit was made.

Browser artifacts: `.artifacts/prompt-keywords-20261203/`. Preview rejects write APIs; its expected acquisition POST 403 is not a production error. Existing bundle-size and deprecated validator warnings remain.

## Release

Published release `61152510c72e`, Cloudflare version `d401cf53-b802-49a7-8dac-8d8044055fa4`, to the existing Seedream Worker/domain on 2026-12-03. Production checks passed: gallery and generator plus all four prompt-library URLs return 200; three localized gallery URLs return 302 to English; all three deployed WebP files match local SHA-256; sitemap contains the new page. Production browser checks at 390/1440 pixels show all three examples without overflow. IndexNow accepted six updated URLs (HTTP 200; not a guarantee of indexing).
