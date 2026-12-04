# Support email voice and destinations — 2026-11-24

Owner requested professional, official and humble wording informed by established services.

References reviewed: Mailchimp transactional-email examples and descriptive call-to-action guidance:

- https://mailchimp.com/resources/transactional-email-examples/
- https://templates.mailchimp.com/design/calls-to-action/

Refined templates to lead with the outcome, show concise facts, provide a helpful next step and invite clarification. Restriction copy remains neutral and allows review; restoration/refund copy acknowledges inconvenience. English/Chinese copy revised in full; Japanese/Spanish politeness refined. No invented response-time promises or promotional content.

Each draft now includes a locale-aware destination built from configured app URL: creation, standalone account status for restricted users, billing/subscription, credits or support tickets. Links are plain text and editable with the rest of the draft. No account identifiers, credentials or tracking parameters in URLs. Signature uses configured brand and localized Support Team. No changes to provider, actual sender/reply-to, automation, billing or rewards. No mail sent in testing.

Evidence: `.artifacts/support-tone-20261124/`.

Validation: build, protected homepage baseline and TypeScript passed. Security scan zero high findings (two existing image-size warnings). Isolated browser tests at 390/1440px checked every template destination, localized signatures, four language drafts/URLs, overwrite confirmation, preserved recipient, placeholder guard and edited-draft review. Screenshots reviewed. No real email sent; mail-client rendering/delivery not retested because sending infrastructure is unchanged.

Published 2026-11-24 to seedream55ai.com, Worker `9c73e5f0-9435-4381-bb1b-8cc8403a246d`. Live support-email route HTTP 200.
