> UTC: 2026-11-18T01:30:35.307818+00:00
> HEAD: `81f3316f1fade2a52989432d259f8d1b9230b3d0` **plus dirty working tree; not a production source SHA**
> Environment: Windows local source, in-memory SQLite/D1 adapter, fixture browser; production public reads only.
> Scope: seedream55ai.com only. Evidence: code + local tests; no paid inference, live payment, migration or deployment.

# Provider contract

Source checked 2026-11-18: [fal edit API](https://fal.ai/models/bytedance/seedream/v5.5/edit/api), [fal Layerize API](https://fal.ai/models/bytedance/seedream/v5.5/layerize/api), [fal text API](https://fal.ai/models/bytedance/seedream/v5.5/text-to-image/api). Runtime contract version `fal-2026-11-18`.

Text/edit endpoints stay separate from BytePlus. Site output cap is 4; edit references 1–10, HTTPS and ordered. The site rejects 11 rather than accepting the provider's truncation behavior. Safety cannot be disabled. Transparent requires PNG. Layerize public schema allows max_images 6/15 including base, OCR boolean, PNG and safety=true. 30/100 are rejected; no public Layerize submission is enabled.

Images and layer order are checked together. Base z_index must be zero. Absolute and normalized boxes, unknown rich-text style fields and OCR runs survive parsing. Invalid coordinates render no layer rather than guessing input dimensions. Provider original result remains alongside normalized durable URLs.

Quote: existing /api/studio/quote accepts clientIntentId and signs user, ordered request hash, credit snapshot, pricing version and five-minute expiry. /api/studio/run verifies signature, account, intent, expiry and hash when supplied; v2 flag requires it. Existing task PK is deterministic SHA256(user,intent), with stored hash conflict checking. API compatibility for non-Studio legacy endpoints is retained; those endpoints are not certified as fully migrated to signed intents.

Layerize tariff/reservation flow, provider-request unique association migration and durable partial-storage retry journal remain unverified/unimplemented. No claim of a complete Layerize paid contract is made.

## Request examples (contract examples, NOT executed provider jobs)

`bytedance/seedream/v5.5/text-to-image`:

```json
{
  "prompt": "Original translucent glass object. Transparent background.",
  "image_size": "auto_1K",
  "num_images": 1,
  "output_format": "png",
  "background": "transparent",
  "enable_safety_checker": true
}
```

`bytedance/seedream/v5.5/edit`:

```json
{
  "prompt": "Change the ribbon to blue; preserve the product shape.",
  "image_urls": ["https://fixtures.invalid/parent.png"],
  "image_size": "auto_1.5K",
  "num_images": 1,
  "output_format": "png",
  "background": "opaque",
  "enable_safety_checker": true
}
```

`bytedance/seedream/v5.5/layerize` (public submit disabled):

```json
{
  "image_url": "https://fixtures.invalid/poster.png",
  "image_size": "auto",
  "max_images": 6,
  "enable_text_recognition": true,
  "output_format": "png",
  "enable_safety_checker": true
}
```

Normalized layer fixture shape (output base 200 × 100):

```json
{
  "image": {
    "url": "https://fixtures.invalid/text.png",
    "width": 100,
    "height": 40
  },
  "z_index": 1,
  "bounding_box": {
    "absolute": [10, 20, 110, 60],
    "normalized": [0.05, 0.2, 0.55, 0.6]
  },
  "text_recognition": {
    "text": "Sample",
    "lines": [
      {
        "bounding_box": {
          "absolute": [10, 20, 110, 60],
          "normalized": [0.05, 0.2, 0.55, 0.6]
        },
        "runs": [
          {
            "text": "Sample",
            "style": { "bold": true, "foreground_color": "#112233" }
          }
        ]
      }
    ]
  }
}
```

The coordinates must be checked against the actual output base; this illustrative structure is not a real accepted response. Test fixture files preserve complete original style fields. No provider request ID is fabricated.

## Private media access contract

GET/HEAD `/api/studio/assets/:id` requires the owner session or an unexpired five-minute HMAC capability issued after owner validation. DELETE requires owner session plus same-origin write checks. Unknown/foreign IDs are not exposed. No general public R2 upload URL is returned for v2 private assets. Provider capabilities are transient request inputs; saved task options retain stable authenticated URLs. R2 is mocked in this acceptance round; real-provider download timing against five-minute expiry remains unverified.

Per-file persistence precedes SUCCESS. STORAGE_FAILED remains reconciling and retries persistence from the accepted provider result, not inference. Layer/image count is bounded to the requested count. PNG validation is fail-closed: current bounded decoder supports non-interlaced 8-bit RGB/RGBA up to five million pixels, so larger or unsupported valid PNG encodings are not accepted by this path yet. JPEG/WebP use signature/dimension validation, not full pixel decoding.

Continuation recorded UTC: 2026-11-18T10:24:09.932114+00:00.

## Local additions: edit-workspace and layer state

`GET /api/studio/edit-workspace` returns the authenticated user's `{revision,state}`. `POST` requires same-origin, current `userId`, revision and bounded state. Server validates parent output ownership, derives round from the parent, and performs compare-and-swap; stale revision returns 409. Account mismatch returns 403. No model or credit action occurs in either route.
Layer review state now includes bounded `transforms` and `order`, with defaults for legacy projects. Product child records may include `parentAssetId` and `referenceSetId`; private uploads create an owned Product Reference Set in the existing project. No migration.
