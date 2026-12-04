# Prompt research and conservative SEO scope

Owner requested public recommended prompts as well as the existing optimization plan. No model-generation API was called. Screenshot's Nano Banana 3 / GPT Image 2.6 task is excluded.

## Sources reviewed

- [BytePlus Seedream 5.5 documentation](https://docs.byteplus.com/en/docs/ModelArk/seedream-5-5): preserve/change instructions and actual output options.
- [Pika model prompting guide](https://creation.pika.art/learn/seedream-5-5-prompt-guide): explicit composition and subject preservation.
- [each::labs tested prompts](https://www.eachlabs.ai/blog/seedream-5-5-prompts): transparency and unwanted text failure cases. Its stated test results are not our tests.
- [Igly Christmas collection](https://igly.ai/prompts/christmas-ai-photos): public search-index excerpt; identity, group placement and short card greetings. Its examples use GPT Image 2, so they were NOT relabeled as Seedream output.
- [Community pet Christmas prompts](https://www.reddit.com/r/nanobanana/comments/1otqfl3/ai_pet_portraits_how_to_create_ai_christmas_pet/): scene inspiration only, not evidence of Seedream capability or popularity ranking.
- [Photoroom seasonal product workflow](https://www.photoroom.com/blog/how-to-scale-product-images-peak-season): keep the existing product accurate while changing the setting.
- [Adobe Christmas card workflow](https://www.adobe.com/uk/products/firefly/features/ai-graphic-design-generator/custom-christmas-cards.html): card layout inspiration, not Seedream output evidence.

## Per-template review

| Template        | Research application                               | Local safeguards                                            |
| --------------- | -------------------------------------------------- | ----------------------------------------------------------- |
| santa-portrait  | Explicit facial preservation; uncluttered portrait | One uploaded image, square, no extra text                   |
| fireside        | Specified lighting and natural material            | Preserve facial features; cream sweater and background only |
| snowy-street    | Separate subject and ambient light                 | Snow behind the face; natural proportions                   |
| santa-cat       | Eye-level pet photography                          | Preserve fur, eyes and whiskers                             |
| reindeer-dog    | Holiday accessories around original pet            | No breed/marking changes; modest accessory                  |
| pet-gift        | Product-like composition with single subject       | One pet, no duplicate limbs, supporting props               |
| couple-snow     | Preserve group placement                           | One existing couple photo, no identity merging promise      |
| family-sweaters | Same number and arrangement of subjects            | Clear faces; existing group photo                           |
| vintage-card    | Clear hierarchy and restrained palette             | One quoted short greeting; no additional lettering          |
| photo-card      | Reserve space around faces                         | One short quoted greeting below photo                       |
| pet-stickers    | Separate shapes, padding and genuine transparency  | No baked checkerboard/shadow; inspect PNG                   |
| product-gift    | Accurate original product with seasonal setting    | Preserve shape, packaging and labels; light direction       |

These are newly written adaptations, not copied paid prompts. No paid prompt purchase or paid generation was used. Recommendations found online are not proof of search volume or output reliability. The templates are presented as starting prompts, not tested outcomes.

## Image provenance

- `public/imgs/model-examples/christmas-vinyl.webp`: public Seedream 5.5 text-to-RGBA output from the BytePlus documentation, original `https://arkdocs-en.tos-ap-southeast-1.volces.com/images/image-generation/seedream-5-5-text-to-image-output.png`. Converted/resized without cropping, removing marks or replacing content. Alpha channel retained. The composition prompt is adapted, not the original generation record.
- `public/imgs/model-examples/street-portrait.webp`: image 009 on `https://seed.bytedance.com/en/seedream5_5`, downloaded from its public media URL recorded in `.artifacts/seo-plan-20261202/asset-sources.json`. No branding overlay removed. This is a published model example, not an onsite measurement.
- Rejected the portrait-edit pair with Seedream lettering on the clothing and the sticker sheet with visible third-party branding to match the owner's visual constraint. No marks were erased.

## Measurement boundaries

`generation_outcome` is the canonical browser-observed terminal event; `generation_failed` remains a diagnostic event and must not be added to it. Canceled tasks are separate. Browser storage prevents repeat observations in the same browser; clearing storage or using another device can produce another observation. Server conversion/order records remain authoritative.

Purchase observation reads only the signed-in user's paid order identified by the return receipt cookie. Value/currency come from recorded payment values. Known owner test identities and explicit provider test-mode payments are excluded. Browser-only GA4 collection cannot count a purchase if the customer never returns or blocks analytics. GA4 deduplicates transaction IDs; this does not backfill historical purchases or activate account-level filters.

Core URL/title/H1/description/canonical/hreflang preservation is checked against the pre-change build. One English seasonal page only; no mass title updates, redirects of existing pages, language expansion or new model pages. Existing popup/retention/payment/credit rules remain unchanged.
