# Seedream 5.5 site selection — Pro routing

Owner request on 2026-10-26: use the existing Pro API behind the 5.5 selection, with Pro pricing and available status; do not show interface-alias wording.

The displayed option remains Seedream 5.5 with a localized creative-use summary. Internally backendModelId is seedream-5-pro. Both definitions share SEEDREAM_PRO_MODEL, including real provider endpoints, operations, sizes, reference limit and tariffs. Generation costs 8 credits; all supported editing operations cost 10. Only one output per request is supported. Layerize is not enabled. This is a site routing decision, not evidence of an official 5.5 API release.

seedreamProviderSpec maps this alias to the Pro schema for safety and format validation. WebP is rejected consistently; the safety checker remains enabled. Server validation and generated payloads are tested across all sizes and supported operations against Pro equivalence. Runtime availability still requires the existing switch and explicit allowlist. Existing users, balances, payments, refunds, other model prices, homepage defaults and visual design remain unchanged.

Release evidence lives in .artifacts/seedream-55-pro-alias/. No paid generation or purchase is claimed by offline/browser checks.
