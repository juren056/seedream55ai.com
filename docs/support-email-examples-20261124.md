# Complete email examples — 2026-11-24

Owner clarified templates must be readable full example messages that can be quoted and edited, rather than only fact-entry guidance.

Replaced name/details form with full localized example preview and Use template action. Seven message categories each have complete copy in Chinese, English, Japanese and Spanish. Placeholder brackets mark facts needing replacement; no fabricated customer/order facts. Applying copies the selected subject/body into the existing editor and keeps the recipient. Existing-draft replacement requires confirmation.

The editor blocks opening the send review while template placeholders remain. Original send review, send handler, idempotency and history unchanged. No production mail is sent during testing. No migration.

Evidence: `.artifacts/support-examples-20261124/`.

Validation: production build, homepage baseline and TypeScript passed. Security scan: zero high findings, two pre-existing image-size warnings. Browser tests at 390/1440px with isolated login and mocked administrator reads passed seven template selections, four languages, preview/reference, overwrite cancel/confirm, recipient preservation, placeholder blocking and edited-draft review. No send action executed. Screenshots reviewed.

Deployed to seedream55ai.com on 2026-11-24, version `1f56379c-9c2e-4dba-990a-f48130740f6a`. Support-email route returned HTTP 200.
