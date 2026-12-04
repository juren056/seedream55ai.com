# November 10 UI refresh

Scope: the owner-supplied `CODEX_BRIEF.md` and `seedream-codex-pack-nov10/DESIGN_NOTES.md` authorize ten presentation and interaction changes. The homepage section sequence, copy, media in “What it does,” generator implementation, existing links and billing catalog remain protected.

- The promotion and Pricing badge share the current account offer, using the existing server clock and account expiry. The ribbon uses the existing session dismissal key. The earlier release announcement and its links remain intact.
- Homepage signup hints replace automatic full-screen prompts. The existing auth dialog is invoked only for explicit generation and credit-pack actions when available, and preserves the original return destination. Existing signed-in daily rewards remain available.
- The new plan levels are display-only. The six level prices for each billing cycle come from `src/config/nov10-pricing.ts`; changing those values cannot activate checkout. The three original packs and existing memberships use the unchanged authoritative catalog. A new level requires separate server catalog and provider setup.
- The tool menu uses the seven existing URLs and preserves the six original navigation links. Footer resource grouping uses CSS Grid and leaves all link nodes in the original order. FAQ copy and markup semantics are unchanged.

Validation compares the pre-release and candidate render for existing heading text and level, link order, metadata, structured data, sitemap URLs, and robots. Browser fixtures check 1440, 400 and 360 px, keyboard navigation, range selection, the non-purchasable preview state, offer dismissal, signup and mobile CTA interaction, and failed blog image fallback. The browser fixtures never submit a real order or a generation request. Preview screenshots and logs are in `.artifacts/nov10-*`.
