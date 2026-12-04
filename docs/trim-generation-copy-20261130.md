# Trim generation quote copy — 2026-11-30

Owner requested removing redundant prose from the displayed generation-cost block. Removed the Mini-pack USD-equivalent line, the reference-only/no-extra-charge sentence, and the instruction about checking the task and recommending the smallest pack. The shared generator change applies to all four locales and focused/regular layouts.

Retained actual task cost, account balance, projected remaining balance, useful batch unit-cost math and purchased-image-pack balance. Cost calculation, server preflight, insufficient-credit detection on submission, the combined purchase dialog, saved generation intent and payment resume are unchanged. Unused display-only estimate imports/derived values were removed; translation entries remain available to other callers.

Only the protected generator source hash is refreshed for this explicit copy-removal request. The newest prepared build is `.artifacts/trim-generation-copy-20261130/output`; it also includes the previously completed combined purchase dialog. Neither pending UI change has been deployed yet.

Validation: full Cloudflare production build passed, generating 420 public pages. Approved homepage source/copy/image and four-language breadcrumb gates passed. No additional tests were added for this display-only deletion.
