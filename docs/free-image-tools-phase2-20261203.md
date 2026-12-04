# Free image tools — second incremental batch

## Implemented scope

Five additional browser-local tools in English, Simplified Chinese, Japanese and
Spanish: image color picker, dominant palette extraction, sticker outline maker,
WebP-to-JPG and circular crop. Reuses the existing free-tools workspace and
directory; no homepage, provider, payment, credit, popup or retention change.

Pixel picker reads the selected source pixel, includes alpha and supports HEX
copy. Batch selection uses the same relative position for each file. Palette
extraction samples at up to 512px width, groups RGB bins and returns up to six
dominant colors; highly transparent pixels are ignored. This is an approximate
palette, not an exhaustive color inventory.

Sticker export uses the existing alpha-outline engine with PNG output. It does
not perform segmentation or messaging-app pack creation. Circle crop outputs a
square PNG with transparent corners, adjustable crop area and position. WebP
conversion always produces JPEG and flattens transparency with the chosen color.
Animated input is exported as a still image; metadata is not preserved.

## Remaining roadmap items

HEIC and local AI background removal are not advertised as available. These need
a separate decoder/model integration and real-device acceptance before release.
No placeholder URLs or thin indexable pages were created for them.

Research evidence (not legal advice or a completed license audit):

- https://github.com/alexcorvi/heic2any — MIT wrapper, browser-only conversion;
  explicitly documents metadata/animation limitations.
- https://github.com/strukturag/libheif — native decoder dependencies and codec
  integration must also be reviewed, not only the JavaScript wrapper license.
- https://github.com/imgly/background-removal-js — AGPL distribution; do not
  silently add it to this proprietary site without resolving obligations.
- https://github.com/ZHKKKe/MODNet/issues/25 — upstream license clarification
  raises commercial-use restrictions for the pretrained model in that discussion.

The current batch adds no third-party dependency or pretrained model, performs
no paid generation, and does not upload image bytes.

## Acceptance

- Eight new engine assertions passed: exact pixel, palette colors, circle alpha,
  forced PNG sticker, forced JPEG conversion, WebP-only input, fully transparent
  palette rejection, transparent pixel opacity.
- Existing eight-tool engine regression passed.
- Production `pnpm cf:build`, TypeScript and protected homepage/breadcrumb checks
  passed. Security scan: zero HIGH, two pre-existing large audit-image warnings.
- 164 browser layout/processing records across all 13 tools/four locales passed;
  72 light/dark and phone/tablet/desktop checks passed. Representative screenshots
  reviewed. Synthesized mobile touch selected the expected 80%/30% position;
  desktop host zoom was compensated for CDP input coordinates. Physical devices
  were not used in this acceptance run.
- 460 previous HTML files retained core SEO metadata; all 56 free-tool localized
  pages passed canonical/hreflang/sitemap checks.
- Network evidence: 232 observed requests; non-blob traffic was existing Clarity,
  badge images and browser extensions. No image upload or inference/payment call.
- Published immutable release `42f763177850`, Worker version
  `dd2dbcc2-8707-45c1-9d84-9551762a71af`. Prior version
  `6bb49360-9aa3-4754-8681-0b79ef60e7fd` is the rollback reference.
- Live verification: 62 pages returned 200 with expected title/canonical; all
  56 localized free-tool sitemap URLs are present. Each of the five new tools
  processed a fixture anonymously on production and produced a local download.
- Existing IndexNow release hook accepted 56 URLs with HTTP 200. This does not
  assert Google/Bing indexing or organic traffic gains.

Artifacts: `.artifacts/free-tools-phase2-*`.
