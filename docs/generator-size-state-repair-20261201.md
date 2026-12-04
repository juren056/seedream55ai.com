# Generator size and canceled-state repair — 2026-12-01

Owner approved the repair plan after [the generator audit](generator-audit-20261201.md), reviewed the local result and then requested deployment. Released on 2026-12-01 01:39 Asia/Shanghai as Worker version `8f260180-1489-4033-a8dd-cb796c85985e`, at 100% traffic. No database migration, real test order, customer credit mutation or paid test inference was performed.

## Entry and independent selectors

`promptHandoff` now derives the closest supported shape from actual example width/height, retaining portrait/landscape orientation instead of writing 1:1 for every item. The supplied dragon/fashion example (896×1200) becomes 3:4. New community selections start at 1K. Existing recipes or saved drafts that explicitly request a supported tier retain it, including templates whose 2K setting was previously discarded.

Seedream 5.5 uses separate draft fields for aspect ratio (auto, 1:1, 3:4, 4:3, 9:16, 16:9) and resolution (1K, 1.5K, 2K). Changing shape preserves the selected tier. Compatible model changes retain it; incompatible changes show a localized explanation and the selected model's supported/default tier. Pointer and keyboard selections share this behavior. Unsupported request sizes/resolutions are rejected by the server; quote, preflight and run no longer disagree by silently dropping malformed size input.

Legacy preset names and `nano-site:draft:v2` remain readable. Auto-tier presets recover their tier; named shape presets recover their shape and an explicit 1K tier. Draft restoration, login handoff and active task journals use this normalization. New task records store public shape/resolution strings alongside native options; those metadata fields are not sent to Fal. Asset reuse falls back to historical image_size when older records lack aspect_ratio. Editing a completed result restores its recorded size tier where known.

## Native request and billing contract

`src/config/seedream55-size.ts` is the shared conversion contract. Automatic shape uses the native auto_1K/auto_1.5K/auto_2K preset. Fixed shapes use validated custom width/height at the chosen tier. Their area stays within 921,600–4,624,220 pixels and the documented aspect limits. This follows the [official Fal input schema](https://fal.ai/models/bytedance/seedream/v5.5/text-to-image/api). The site sends image_size, not an unsupported independent resolution field, to the v5.5 provider.

Existing website tariffs remain 12/12/24 credits for generation at 1K/1.5K/2K; editing/reference adjustments and output multiplication are unchanged. The shared helper determines the quote, displayed amount and provider conversion. Pricing version is now `2026-12-01-size-state-v3`; historical ledgers/orders are unchanged. Dedicated image-pack redemption recognizes supported low-tier custom dimensions, remains unavailable for editing and 2K, and does not interfere with other models such as Nano Banana 4K.

## Canceled state

Current or selected canceled tasks render an explicit localized canceled preview instead of starter examples. The current prompt and controls remain in place. “Prepare to generate again” returns focus to the form; it does not automatically create a task or spend credits. Existing queue, delay, eligibility, moderation, refunds, retention triggers and purchase actions are unchanged.

## Verification

Evidence: `.artifacts/generator-repair-20261201/`, and the repository test scripts.

- `generator-size-state.test.ts`: 72 shape/tier/operation/batch combinations, strict native schemas, billing areas, exact shape ratios, pack eligibility for canonical and provider values, model compatibility, invalid-input rejection, old drafts/task journals and all 1488 community handoffs.
- `verify-generator-parameters.ts`: 356 payloads against 27 checked-in model contracts. Custom dimensions use the strict native union schema rather than an enum-only assertion. These checks do not claim a real paid model-quality acceptance run.
- Entry, resolution, batch and auth handoff regressions pass. Pricing v2 regressions, image-pack funding/Stripe mock payload/refund tests and signed client-intent/concurrent-submit guards pass.
- Actual D1/ledger execution against isolated SQLite verifies one debit/one submission for concurrent intents and refund idempotency. A new actual runCreativeImage case submits 1512×2688 for 9:16 + 2K, sends no unsupported resolution provider field, debits 24, stores both selectors, refunds 24 on failure, and rejects malformed size before dispatch.
- Native v2 contract/alpha checks and batch partial/full/empty/canceled/duplicate/oversized/atomic settlement regressions pass with network fixtures.
- Browser acceptance covers both layouts, four languages and 390/1440 pixels: example orientation, no HD/standard controls for v5.5, 2K retained across multiple shapes/model changes/reload, explicit unsupported 4K feedback, quote and submitted snapshot match, local/provider queue, processing, success, failure, canceled state and deliberate retry without auto-submission. No overflow or page errors.
- TypeScript final check passed (`typecheck-final.exit=0`); an earlier parallel check exhausted its smaller heap and is not passing evidence. The isolated exact-source `pnpm build` passed client/SSR/Nitro (`build.exit=0`). Homepage protected source/copy/image baseline passed; only the eight authorized source hashes were refreshed. Mechanical UI detector returned no findings.

The local harness initially needed its existing ratio disclosure opened, the accepted-task journal awaited before asserting network completion, and a restart after adding compiled message keys. These were test/harness corrections, not ignored production failures. Final acceptance uses the current components and actual source validation in an isolated local API; it does not forward to production, Fal, Stripe or email.

Local preview: http://127.0.0.1:3258/?locale=zh . It opens the selected community example with the repaired selectors. The toolbar can display a canceled task and a simulated finished sample. API responses and accounts are explicitly simulated; the generator UI and validation/conversion logic are actual source. Preview controls are artifact-only and do not ship.

## Production release verification

Cloudflare-specific build passed in separate build/output directories, with 420 public pages, sitemap, robots, eight agent documents, protected homepage checks and the four-language breadcrumb policy. The identity-guarded deploy succeeded without a migration; the previous version was `00e68d85-de3e-4cbe-978e-ef4575b2cb6e`. Existing live badges were preserved.

`live-acceptance.json` verifies 12 actual live critical pages match release script assets, title, description, canonical and hreflang. Anonymous download/claim/preflight attempts are rejected. Eight real-deployed-asset browser cases use mocked account/task/payment APIs to verify 2K + 9:16, matching request snapshots, final-seconds countdown, no zero-people label and localized canceled state, with no overflow/page errors and no paid calls. The browser test waits for hydration/draft readiness before exercising controls; its first earlier attempt clicked the server-rendered controls too soon. No application change was needed for that harness correction.
