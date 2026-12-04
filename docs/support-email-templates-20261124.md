# Customer service email templates — 2026-11-24

Owner requested common mail templates and a clearer administrator support-email layout.

Seven categories: account restoration/restriction, purchase confirmation, subscription update, credit refund, support reply and feedback review. Each has a localized subject and fact-entry guidance; salutation, reply text and signature form an editable draft. Four email languages independent of administrator UI language.

Desktop template panel/editor columns; mobile stacked layout; original history table retained. Require nonempty verified details; preserve recipient and confirm before replacing an existing subject/body. Existing send review, idempotency, permissions, configuration and records unchanged. No actual customer email sent in testing. No migration.

Evidence: `.artifacts/support-templates-20261124/`.

Validation: production build, protected homepage baseline, final TypeScript and security scan passed (zero high findings; two pre-existing image-size warnings). Browser tests on 390/1440px with isolated login and mocked administrator read endpoints verified seven category selections, four language draft wrappers, overwrite cancellation/confirmation, preserved recipient, review dialog and no horizontal overflow. No send action executed. Screenshots reviewed. User-entered facts are not automatically translated.

Deployed to seedream55ai.com on 2026-11-24, Worker version `02633c98-72c8-4499-a51b-0511e994e68d`. Administrator support-email page request returned HTTP 200.
