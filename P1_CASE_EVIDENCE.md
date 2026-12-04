# Seedream 5.5 case evidence

Scope checked 2026-11-16. No controlled real-provider output was produced in this round. Provider documentation establishes API contracts. Local fixtures establish application behavior. Public editorial samples keep their existing attribution.

| Target               | Verified evidence                                                                                                                                                                   | Missing run evidence                                                                                                                         |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Transparent PNG      | Current page offers checkerboard, white and black previews. Fal native generate/edit accept PNG with transparent background. Local queue contract exercises native request options. | Saved native PNG, decoded alpha histogram, runtime duration, download verification and charge                                                |
| Multi-turn           | Existing editor and round-view workflow. The comparison checklist specifies five single-variable rounds using the prior output as input.                                            | Original and five retained real results, run settings, costs and failures                                                                    |
| Product photo        | Existing editorial cases have attributed images.                                                                                                                                    | Three to six original SKU references and paired native results, packaging and logo inspection                                                |
| Poster               | Existing Poster Text Proof workflow. A repeatable exact-string target is FIELD NOTES / VOL. 02 / 18:45.                                                                             | Real native result, enlarged crop and recorded manual or OCR transcription error count                                                       |
| Ecommerce main image | Candidate adds a square main-image workflow, clearance and checklist for SKU/color/labels/accessories and distinct gallery deliverables.                                            | Controlled real outputs and platform-specific acceptance evidence                                                                            |
| Model comparisons    | Localized six-case protocol and separate model entry points. Results are labeled pending.                                                                                           | Paired real outputs on the same inputs, failures, credits, latency and objective scoring                                                     |
| Layerize + OCR       | Fal publishes native `bytedance/seedream/v5.5/layerize`, base image, PNG layers and optional OCR. Production specialized URL currently returns 404.                                 | Account-level invocation, actual output limits and cost, composite match, ZIP/manifest/OCR downloads. Public route stays gated until tested. |

Use original still-life assets and self-created designs. In each run retain asset provenance and hash, exact request and endpoint, upstream status, elapsed time, credit debit and reversal, provider charge where available, and image bytes or hash. The two-model tests use the same prompt, reference, aspect ratio and output count where both models support it. Preserve unsuccessful attempts. Compare alpha after decoding; an RGBA container alone is insufficient.

Published Fal Layerize rates on the audit date are USD 0.012 input plus USD 0.030 per returned image at 1K/1.5K and USD 0.0405 at 2K, including the base image. A typical base plus two layers is USD 0.102 or USD 0.1335 respectively. Availability in the public documentation does not verify availability with this site's test account.

- [Fal native 5.5 image generation](https://fal.ai/models/bytedance/seedream/v5.5/text-to-image/api)
- [Fal native 5.5 image edit](https://fal.ai/models/bytedance/seedream/v5.5/edit/api)
- [Fal Layerize schema and pricing](https://fal.ai/models/bytedance/seedream/v5.5/layerize)

## Layerize contract and multi-turn provenance

Fal's schema defines the required `image_url`, resolution tier `image_size`, capped `max_images` including the base, `enable_text_recognition`, PNG format and provider safety checker. The response returns ordered `layers` with `z_index`, layer image and bounding box; OCR is present on supported text layers. A first isolated call can cap `max_images` at 4 and use `auto_1K`, for a documented direct cost of up to USD 0.132 before any other charges. Record actual billed output count. Package local copies, a normalized manifest and OCR JSON, then inspect the composite and validate ZIP contents.

ByteDance's 100-round demonstration is an official research example, distinct from the site's planned five-round isolated benchmark. [ByteDance Seed release](https://seed.bytedance.com/en/blog/more-realistic-images-more-stable-editing-across-100-rounds-introducing-seedream-5-5/) · [Fal Layerize API schema](https://fal.ai/models/bytedance/seedream/v5.5/layerize/api)

## Prepared isolated runner

`.artifacts/seedream55-isolated-acceptance.py` reads an explicitly separate `FAL_TEST_KEY`. It records one 1K text-to-image, one edit using the first output, and one transparent PNG, with no automatic retries. An optional Layerize case uses an original programmatic PNG and a maximum of four outputs. It writes image hashes, decoded alpha counts, elapsed times, manifest, OCR, composite and ZIP files. Actual provider invoice figures still need reconciliation.

```powershell
python .artifacts/seedream55-isolated-acceptance.py --output .artifacts/seedream55-verified-test-run --layerize
```
