# Model picker: capabilities instead of provider labels

Owner request (2026-10-26): remove FAL from the homepage model display and choose useful model-feature descriptions.

The selected model and its options now use localized creative-use descriptions: portraits/products/visual ideas for 5.5, design/reference editing for Pro, everyday image creation/editing for Flash, reference-based idea exploration for Lite, multiple references/editing for 4.5, text-to-image/reference editing for 4, and text-to-image only for 3. The FLUX option displays FLUX.2 [pro] without its provider suffix. Actual provider identifiers, registered labels, endpoints, billing, availability and model selection values are unchanged. These are use-case descriptions, not speed/quality benchmarks or availability claims.

Copy remains in both message files and is passed by the shared generator blocks; no translation reads were introduced into the component. Historical private Nano summaries retain their actual names.

Acceptance: production build and 170-page prerender passed; TypeScript passed. Four browser cases (English desktop and Chinese mobile, dark/light) verify eight model descriptions, selection ID preservation, generation-only mode for Seedream 3, no FAL/BFL labels in either picker or selected control, no horizontal overflow, no page errors and no paid requests. The public artifact audit retains all 170 canonical/hreflang/indexability comparisons. Only the three reviewed UI/block hashes and nine bilingual copy entries were added/refreshed in the homepage baseline.

Evidence: `.artifacts/seedream-model-copy/review/`, `qa.log` and `public-brand-audit.json`. Concurrent verification files are preserved and excluded from this UI-only release artifact.
