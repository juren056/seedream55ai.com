# Three model landing pages — implementation status

Requested on 2026-12-03. The complete latest task brief was read from the owner's
linked ChatGPT conversation. This document distinguishes completed preview work
from production integration; it is not a claim of successful live generation.

## Scope and search protection

- New English-only routes: `/gpt-image-2-6`, `/nano-banana-3`, `/magi-2`.
- Preview pages use self canonicals and `noindex, follow`. Other locales redirect
  to English. They are not added to sitemap, prerender publication lists or menus.
- No existing page title, H1, canonical, hreflang, URL or homepage composition was
  edited. Existing generators, account/payment behavior and retention triggers
  remain unchanged. New isolated workflows reuse the shared task/credit ledger.
- The retired-path matcher now exempts only the exact new `/nano-banana-3`
  route (including locale prefixes). Other retired Nano Banana paths remain 410.
- No misleading Free title or claim of working generation is published.
- Prompt preparation/copying is functional. It does not call an inference API,
  create a task, upload a private image or debit credits.

## Completed preview content

GPT Image 2.6 has seven official output examples: three complexity outputs, one
annotated-reference edit, two SVG outputs and one animated GIF. SVG zoom and direct
file download are available; GIF playback is opt-in and stopping it restores a
static first-frame poster. Reference/result comparison is an explicit toggle.
The GIF was decoded and verified as 9 frames at 200 ms each (1.8 seconds).
SVGs were checked for scripts, event handlers, embedded raster images, external
resources and foreignObject elements before being included as image assets.

MAGI-2 has four official video demonstrations. Players use `preload="none"`,
native controls and no autoplay. Audio is user-controlled. These are not represented
as this site's generated outputs; incomplete source settings are explicitly labeled.

Nano Banana 3 has eight original prompt suggestions and an explicit availability
notice, not mislabeled images from another model. Existing model and prompt
workspaces remain linked as explicit alternatives.

Original prompt suggestions are distinguished from the source demonstrations.
Source links are retained outside the imagery. No watermarks or origin marks were
removed. Media redistribution permission is not independently established by an
API documentation page; publication approval/rights remain a release gate.

## Official evidence and integration boundaries

Checked 2026-12-03:

- OpenAI model: https://developers.openai.com/api/docs/models/gpt-image-2.6-flare
- Formats/examples: https://developers.openai.com/api/docs/guides/image-generation
- Fal contract: https://fal.ai/models/openai/gpt-image-2.6/flare/text-to-image/api
- Google model catalogue: https://aistudio.google.com/docs/models
- Sand release and videos: https://sand.ai/blog/magi-2/
- Sand creation: https://platform.sand.ai/docs/create-generation/
- Sand retrieval: https://platform.sand.ai/docs/api-reference

### GPT Image 2.6

Fal lists distinct Flare/Sunburst generate/edit endpoints under
`openai/gpt-image-2.6/`. Do not silently reuse 2.5. The current site registry contains
2.5, not 2.6. Existing validation only permits png/jpeg/webp, so merely adding
GIF/SVG to a dropdown would be incorrect.

Required before activation: independent registry entries, published site tariff,
server format validation, signed quote parameters, task/result persistence,
download MIME/extension handling and protected SVG delivery. SVG requires a
single output and generation mode; it is not supported by the edit endpoint.
GIF requires frame-count/duration validation and a request pixel budget.
Fal also bills SVG's authoring step, so an ordinary raster quote cannot be reused.

No paid live call was made, as instructed. A mock contract test cannot prove account
permission, actual output or final supplier cost. The new pages remain preview-only.

### Nano Banana 3

The checked Google catalogue lists Nano Banana 2.1, 2, 2 Lite and Pro, but no distinct
Nano Banana 3 model. No model ID or runtime alias was invented. A genuine model
mapping is needed before enabling this name or claiming corresponding examples.

### MAGI-2

Sand documents POST `/v2/generations` with `model: magi-2`, `parts`, integer duration,
aspectRatio, resolution and generateAudio. The returned string ID is polled through
GET `/v2/generations/{id}`. Creation is explicitly not idempotent: blindly retrying a
timed-out POST can create another billable task. A provider adapter must preserve
known IDs and distinguish uncertain submission from a confirmed failure.

Kie's official MAGI-2 product documentation also lists `magi-2/text-to-video`,
`magi-2/image-to-video` and `magi-2/reference-to-video` through its existing
`/api/v1/jobs/createTask` and `recordInfo` endpoints. An additional Sand/Higgsfield
account is therefore not necessarily needed. The earlier account question was
withdrawn after this discovery. The existing Kie video adapter sends generic
`n_frames`/`size` fields; MAGI-2 needs its own `duration`, `generate_audio` and
first/last-frame mapping. Merely changing the model ID is not a valid integration.
No provider secret was read or changed, and no task was created.
Before activation: private provider configuration, separately priced video tasks,
reference upload, polling/recovery, moderation, durable storage/download, and
transaction-safe reconciliation with the site's shared credit ledger.

## Pending release gates

1. Confirm genuine model access using the existing Fal/Kie configuration where supported.
2. Exercise the isolated adapters against existing successful owner tasks or a
   supplier-provided free test entitlement; implementation is present, live
   acceptance is not complete.
3. Validate real outputs without violating the owner's no-paid-generation constraint
   (for example existing owner task evidence or supplier-provided test entitlement).
4. Confirm reuse rights for externally sourced media before public redistribution.
5. Only then enable working generation, finalize Free claims if eligible, and add
   ready pages to sitemap/navigation. Do not change old page SEO to force readiness.

Local verification artifacts: `.artifacts/model-pages-20261203/`.

## Continued implementation — 2026-12-03

Added isolated `gpt26` and `magi2` contracts, `/api/model-launch` quote/run/status
routes and a new workspace. No protected homepage registry/service was changed.
GPT uses the real Fal 2.6 Flare/Sunburst endpoints, one PNG, generate or edit with
up to four references. MAGI uses a dedicated Kie adapter (4–30 seconds, 1080p,
optional audio, text or first/last frame inputs), rather than generic Sora fields.

The new site tariff is 8/12/20 credits for GPT low/medium/high plus 4 per reference;
MAGI is 12 credits per second. These are site credits, not a claim that provider
token costs are constant. Signed quotes bind the model-specific inputs. Existing
model tariffs and defaults are unchanged.

Tasks use signed-intent IDs, a conditional submission lease, the existing shared
credit ledger, durable R2 output persistence and authenticated download checks.
Uncertain submission is retained for reconciliation instead of blindly retried.
Known task IDs are saved locally and recovered on return; a lost initial HTTP
response before receiving the task ID still needs dedicated recovery acceptance.
Transient polling/storage errors do not incorrectly refund a still-running task.

Activation remains gated by existing `creative_paid_models_enabled` and explicit
IDs in `creative_enabled_model_ids`: `gpt-image-2.6-flare`,
`gpt-image-2.6-sunburst`, `magi-2`. No production settings were changed.
GIF and SVG are interactive official examples, not enabled generation formats.
Nano Banana 3 remains a preparation page until its exact official model is verified.

Contract and mocked-provider tests passed without live inference. TypeScript
passed. The existing creative-studio regression test passed after correcting its
fixture to use the canonical provider option builder. UTF-8 security scan reports
0 high findings and two pre-existing oversized audit PNG warnings. Fresh full
build, final typecheck and post-build browser checks passed. These checks do not
establish live supplier generation acceptance.

## Verification completed

Production publication completed on 2026-12-03 (Asia/Shanghai), after the owner's
explicit deployment instruction. Immutable release: `99e7e504f1f3`;
Cloudflare active version: `af5c041a-b607-48a2-8997-c7e2efe8722f`.
Previous version: `6820f245-84f6-49c5-bed7-9647a13eeddc`.
Published with `pnpm cf:deploy --prebuilt --release-config ...`, retaining old
browser assets. No database migration, provider setting or model activation.

Live verification passed: three routes HTTP 200, noindex/self canonical/one H1,
nine localized redirects, homepage/four-language entries/pricing/sitemap/robots
and public configuration HTTP 200. New model availability reports all three IDs
disabled. Anonymous task/video-download requests return 401. GIF/SVG assets return
200 with the correct MIME types. New routes remain absent from sitemap. No paid
inference or checkout was performed. Evidence: `live-verification.json` and
`deployments-after.log` in the task artifact directory.

- `pnpm cf:build`: passed, including source/built homepage protection and the
  four-locale breadcrumb policy. Deployment subsequently completed as above.
- Compared 424 existing prerendered HTML records against release
  `ed7d2705ed0f`: title, H1, description, robots, canonical and hreflang unchanged.
- All three new routes return HTTP 200 with one H1, self canonical and noindex.
  Their zh/ja/es variants redirect to English; none entered the publication list.
- Route/model-identity regression test passed; 17 media checks passed.
- All three pages passed light/dark width checks at 390, 768 and 1440 pixels
  (18 cases), with no horizontal overflow. Prompt prefill, GIF play/pause, SVG
  zoom, GPT edit-mode upload guidance and MAGI text/frame mode controls passed.
  Clipboard permission-dependent copying was excluded from this final run.
- Local GIF decoding verifies 9 frames / 1.8 seconds; both SVGs passed static
  active-content checks. These checks do not prove live model API generation.
