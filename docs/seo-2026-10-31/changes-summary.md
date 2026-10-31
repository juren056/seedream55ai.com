# SEO execution — 2026-10-31

Owner scope: execute the two supplied SEO documents, then preserve existing model identity/status exactly, as explicitly clarified during execution. Work on `codex/seo-seedream-2026-10-31`. No production DB migration, provider routing, credentials, prices, grants, payment or auth changes.

## Implemented scope

- Upgrade existing `/prompts/poster`, `/prompts/product`, `/prompts/typography`, `/prompts/infographic`, `/prompts/ecommerce`: distinct metadata and intent, six complete server-rendered briefs each, visible prompts, ratios, review criteria, evidence labels, copy/apply actions, related links and FAQs.
- Reuse exact documented inputs for existing Pro edit records. New own-photo briefs carry no invented input: users upload their own reference. Shared handoff validation retains the actual supported size, operation, model and explicit output count; selecting a brief never submits generation.
- Remove the obsolete “2.1 outputs” wording from the general prompt guide and replace the irrelevant banana-shaped logo brief in active English/Japanese catalogs. Preserve supported Nano Banana models and named-model historical evidence.
- Clarify `/editor` as a briefing guide/workspace and link the operational `/ai-image-editor`; preserve both URLs. Add an explicitly illustrative identity checklist to `/blog/consistent-characters` and an evidence boundary to the existing figurine article. Add direct product/poster category links from corresponding tools and distinguish Chinese templates from the bilingual tutorial.
- Prioritize core image workflows in `/tools` and Seedream choices in `/models`, without changing model names or enablement.
- Add a catalog-derived Mini Pack unit-credit and quoted-task cost explanation to the pricing page. No amount or credit rule changed.
- Reuse nineteen existing responsive image sets on article covers. No homepage image, layout, typography, icon or animation changes.
- Add privacy-filtered `prompt_copy`, `prompt_apply`, `model_status_ready`, `quote_view` event coverage. Keep existing signup/generation/purchase event names and purchase deduplication.

## Deferred under the owner's later scope

No model labels, default, ready/unavailable behavior, summaries, aliases, machine-readable model explanations or provider mappings are changed. Draft model-status and version-comparison pages were withdrawn before build/publication. `/seedream-5-5-release-date` and `/compare/seedream-5-5-vs-5-0-pro` are therefore not added to routes, sitemap or internal links. The conditional Nano Banana comparison is not published without matched real tests.

## Image and model evidence

- Existing four Pro edit records: `public/evidence/text-editing-20261029.json`; actual endpoint and original files retained. Their prompts are reused verbatim.
- Original editorial artwork: existing `docs/seedream55-image-provenance.json` and `docs/seedream55-scene-provenance.json`; public selected source information in `/evidence/editorial-concepts.json`. These are built-in image-generation illustrations, not Seedream test results. Exact underlying model identifier is unavailable in those historic records: **[NEEDS VERIFICATION]**. No identifier is invented.
- Six original SVG input diagrams are authored in code and labeled as editorial input diagrams, not model outputs. No fabricated experimental or business metrics appear in them.
- New brief variations do not claim to be the exact generation prompt of an illustration. Each case separates illustration origin from suggested execution model and links the relevant record.
- fal catalog checked on 2026-10-31: 13 Seedream endpoints, no 5.5 endpoint in that bounded result; v3 marked deprecated. Registry inspection confirms the existing site alias routes to Pro. This is recorded as an audit observation; changes to that system were explicitly excluded by the owner.

Sources checked: [Dreamina](https://dreamina.capcut.com/seedream/seedream-5-5), [ModelArk](https://ai.byteplus.com/ark/region%3Aap-southeast-1/docs/model-list), [fal catalog](https://api.fal.ai/v1/models?q=seedream&limit=100), [fal Pro schema](https://fal.ai/models/bytedance/seedream/v5/pro/text-to-image/api). Catalog absence does not prove absence from every private or regional offering. No release date, quality winner or API availability guarantee is inferred.

## Analytics contract

| Requested meaning            | Existing/new canonical event                                | Boundary                                                                                                |
| ---------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Copy / apply prompt          | `prompt_copy`, `prompt_apply`                               | Recipe/category identifiers only; no prompt or image URL                                                |
| Model loaded ready           | `model_status_ready`                                        | Once per selected model per mount, only after actual availability is ready                              |
| Quote viewed                 | `quote_view`                                                | At least 50% of quote visible; deduplicated model/operation/settings/count/credit tuple; not a purchase |
| Signup complete              | existing `signup_success` / `auth_completed`                | Preserve existing auth deduplication; do not emit an alias twice                                        |
| Generation start / success   | existing `generate_started`, `generate_success`             | Accepted-task and completed-task behavior retained                                                      |
| Pack / subscription purchase | existing `purchase_success` plus GA4 `purchase`             | Product class derived from product ID; preserve transaction deduplication; no second revenue event      |
| Other CTA intent             | existing `lab_to_generator`, `offer_product_selected`, etc. | Preserve established dashboard semantics rather than duplicate every click                              |

No GSC ranking, indexed URL count, conversion rate, future traffic uplift or revenue increase is promised. See the audit and QA report for measured scope and remaining verification.
