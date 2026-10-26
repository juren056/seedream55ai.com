# Live model enablement

Owner authorization (2026-10-26): directly open generation and add Nano Banana models. This supersedes the previously pending global production switch for the existing priced models only.

## Production settings

Set the independent Seedream D1 config `creative_paid_models_enabled=true` and `creative_enabled_model_ids=seedream-5-pro,flux-2-pro,nano-banana-2.1,nano-banana-2,nano-banana-pro,nano-banana-2-lite`. A subsequent public `/api/studio/models` read confirmed exactly these six enabled with credentials configured. No keys, schema, prices, balances or payment settings changed. Config cache refresh is at most 60 seconds.

Models without endpoints or credit rules remain disabled. In particular 5.5 is not relabelled or substituted at the provider level. Flash, Lite, 4.5, 4 and 3 retain their pending quotes/production flags. No new fees were invented.

## UI and task behavior

- Homepage and signed-in generator expose the four existing Nano Banana variants with accurate names and practical bilingual descriptions.
- New homepage tasks and all fifteen editorial scene handoffs default to actual Seedream 5.0 Pro.
- Old automatic homepage drafts pointing to unavailable 5.5 keep the prompt and move to the visible Pro selection. Explicit query/handoff selections and active task restoration remain authoritative; explicit 5.5 remains unavailable rather than silently sent to another model.
- Existing model IDs, provider endpoints, credit rates, resolutions, batch cost multiplication, authentication, safety/moderation, ledger and failure refunds remain unchanged.
- The original background and retained gradient hero are unchanged; Nano names are scoped to real model choices, not a return of retired marketing pages or a site rebrand.

## Acceptance and limits

Production build/prerender and TypeScript passed. No-cost scenario, creative registry, generator-entry and official Seedream schema suites passed. English/Chinese desktop/mobile dark/light browser cases verify twelve choices, six live eligibility states, default Pro, model changes, prompt preservation and explicit 5.5 preservation. Local UI uses a snapshot of the actual public production availability response; production UI is checked separately without that fixture. No generation, upload or checkout POST is sent during these UI tests.

The public artifact audit retains all 170 canonical/hreflang/indexability comparisons. Readiness switches and user-visible eligibility are verified; this does not claim completed paid fal generation or SeeAPI moderation. Opening was explicitly requested without inventing a paid test budget. Real provider execution can still return provider-side account, quota or moderation errors, handled by the existing failure/refund flow.

Evidence: `.artifacts/seedream-open-models/`, including before/after public availability, SQL limited to the two non-secret config keys, regression logs and browser screenshots. Concurrent verification work remains preserved and excluded from this release artifact.
