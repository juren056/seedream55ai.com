# Free image tools — 2026-12-03

Source brief: owner-linked ChatGPT conversation
`https://chatgpt.com/c/6b103d9d-4740-83ee-ba83-402ab9647cb8`.
Read the latest answer, which narrows the initial work to ordinary client-side
tools before optional local AI. The 30-tool list is a roadmap, not a claim that
30 tools have shipped.

## First batch

`/free-tools` is the four-language hub, linked from the existing `/tools`
directory without changing that directory's title or metadata. Eight independent
functional routes:

- `/image-combiner`: horizontal/vertical composition and ordering.
- `/image-compressor`: quality, width and PNG/JPEG/WebP output.
- `/compress-image-to-100kb`: user-selectable byte limit; JPEG quality search and
  progressive dimension reduction, with actual size shown.
- `/image-converter`: static PNG/JPEG/WebP conversion and batch download.
- `/photo-collage-maker`: fit-to-cell grid without cropping subjects.
- `/image-overlay`: two-image composition, position, size and opacity.
- `/image-splitter`: numbered grid tiles, preserving remainder pixels.
- `/add-outline-to-image`: alpha-mask outline; no claim of background removal.

All processing and ZIP construction run in the browser. No account checks,
credits, provider API, image upload, R2 write, or download watermark. Existing
paid tools and their behavior are unchanged. Static hosting and optional existing
analytics remain ordinary site operating costs; this is zero inference-API cost,
not a claim of zero hosting cost.

The image engine uses native Canvas/createImageBitmap; ZIP STORE/CRC32 is local
code with no additional external dependency. Inputs are limited to 12 PNG/JPG/WebP
files, 20 MB each/80 MB total. Output canvases are capped at 16 megapixels, input
bitmaps at 32 megapixels and compositions at 48 megapixels total. Image bytes
are signature checked. SVG/HEIC input and animated output are not advertised.
Large-device-memory performance remains dependent on the user's browser/device.

## SEO and UI boundaries

No homepage composition, protected generator baseline, existing URL, payment,
popup, retention or provider setting changed. New pages are translated across
en/zh/ja/es with canonical/hreflang, visible breadcrumbs and sitemap entries.
Do not create hundreds of target-size or format variants. This batch deliberately
uses one configurable target-size page and one multi-format converter.

Existing tools labeled 0 credits are not automatically advertised as anonymous
free tools: their authentication/upload/export flows need separate acceptance.
Local AI background removal and HEIC/WASM features remain later-phase work.

## Evidence and tests

- Squoosh reference: https://github.com/GoogleChromeLabs/squoosh — local processing.
- Encoding contract: https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob
  — actual MIME is checked; JPEG transparency uses a chosen solid background.
- Original synthetic color fixtures are used for engine tests, not represented
  as model outputs. No paid image generation and no scraped artwork were needed.
- Browser engine checks cover pixel order, horizontal/vertical dimensions,
  collage, opacity, outline alpha, PNG/JPEG/WebP, target bytes, uneven split grids,
  invalid input/count and cancellation. ZIP CRC and six extracted entries passed.
- Optional analytics only send tool ID, count and format for view/start/success/
  download/AI-link clicks. No file names, images, prompts, email or generated URLs.
- Impeccable mechanical detector: no findings on new UI files.
- Production `pnpm cf:build` and TypeScript checks passed. Protected homepage
  source and built breadcrumb policy checks passed.
- Browser UI: 104 layout/processing records across four locales and 48 additional
  light/dark responsive checks passed. Mobile and desktop screenshots inspected.
  The browser's desktop 90% zoom was compensated to test actual CSS viewport widths.
- Existing 424 HTML pages retained title/H1/description/robots/canonical/hreflang;
  36 new localized pages passed metadata and sitemap checks.
- Network inspection of all 32 localized tool runs: 143 requests, all local blob
  reads except three existing Clarity analytics requests. No image uploads or
  provider/payment calls. ZIP files passed CRC/extraction checks.
- Security scan: zero HIGH findings; two existing large audit-PNG warnings.
- Performance scope: static prerender, native browser codecs, bounded pixel/file
  limits, no new dependencies or paid generation. No field CWV claim is made.
- Published immutable release `d828c51acfba`, Worker version
  `6bb49360-9aa3-4754-8681-0b79ef60e7fd`. Previous production version
  `af5c041a-b607-48a2-8997-c7e2efe8722f` remains the rollback reference.
- Live smoke check: 42 pages returned 200 with expected titles/canonicals; all
  36 new localized sitemap URLs present. Anonymous live Chinese image-combiner
  accepted two fixtures and produced a local downloadable PNG successfully.
- Deployment's existing IndexNow hook returned HTTP 200 for its 40 submitted
  changed URLs. This is submission acceptance, not a guarantee of indexing.

Artifacts: `.artifacts/free-tools-*` (test fixtures, scripts, results and logs).
