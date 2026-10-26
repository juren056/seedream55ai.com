# Seedream per-output pricing — 2026-10-26

Subsequent owner instruction enables the 5.5 site selection through Pro routing at 8/10 credits; see [routing decision](seedream-55-pro-routing.md). The disabled 5.5 status recorded below describes this pricing release before that follow-up.

Owner instruction: “进行定价”, after requesting generation be opened.

| Model              | fal USD/output | Generation credits | Editing credits |
| ------------------ | -------------: | -----------------: | --------------: |
| Seedream 5.0 Flash |          0.027 |                  4 |               4 |
| Seedream 5.0 Lite  |          0.035 |                  5 |               5 |
| Seedream 4.5       |          0.040 |                  6 |               6 |
| Seedream 4.0       |          0.030 |                  4 |               4 |
| Seedream 3.0       |          0.030 |                  4 |     unsupported |

Official generation and editing model pages verified on 2026-10-26:

- https://fal.ai/models/bytedance/seedream/v5/flash/text-to-image
- https://fal.ai/models/bytedance/seedream/v5/flash/edit
- https://fal.ai/models/bytedance/seedream/v5/lite/text-to-image
- https://fal.ai/models/bytedance/seedream/v5/lite/edit
- https://fal.ai/models/fal-ai/bytedance/seedream/v4.5/text-to-image
- https://fal.ai/models/fal-ai/bytedance/seedream/v4.5/edit
- https://fal.ai/models/fal-ai/bytedance/seedream/v4/text-to-image
- https://fal.ai/models/fal-ai/bytedance/seedream/v4/edit
- https://fal.ai/models/fal-ai/bytedance/seedream/v3/text-to-image

The cheapest currently purchasable credit is Pro monthly: $44.99/2800 = $0.016068. Annual checkout remains disabled. At that rate, output revenue is $0.06427 (4 credits), $0.08034 (5), or $0.09641 (6). Inference-only contribution margin is approximately 53–59%, before payment fees, moderation, storage, tax, overhead and free-credit usage. This is not net profit; promotional credits do not generate corresponding revenue. Provider price changes require review.

All supported size presets use the flat per-output tariff. The existing adapter caps outputCount and num_images at one and, where supported, max_images at one. Layerize is not enabled. The authoritative registry supplies browser estimates and server debits; client-supplied credits are ignored. All supported editing aliases carry the edit tariff. Auth, safety, atomic debit and failure refunds are preserved.

Seedream 5.0 Pro remains 8 generation / 10 editing. Nano Banana, FLUX, credit packages and Stripe products remain unchanged. Seedream 5.5 retains no endpoint, no tariff and disabled status. The five newly priced models additionally require the production switch and explicit allowlist.

Validation includes 94 official-schema payload checks and server tariff checks across every supported size and operation, client-price override rejection, output-count bounds and v3 editing rejection. Build, typecheck and browser evidence are kept in `.artifacts/seedream-pricing/`. No actual paid provider generation or Stripe purchase is claimed.
