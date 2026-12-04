# Pricing comparison and renewal amount emphasis — 2026-11-17

The owner clarified that the existing card layout and cyan current offer price must remain. Only the small struck-through original price and the renewal amount in the Then line should stand out.

Final change: restore the existing price layout; emphasize original-price numeric tokens in warm gold, 16px/750 weight, preserving the strike-through. Emphasize compact renewal-note numeric tokens in pale purple, 18px/750 weight, with a subtle inline tint. Currency, wording, billing period, original discount badge, current quote, sliders and feature lists retain their existing behavior. Localized text is split into React nodes without changing any characters or values. Light theme uses darker gold/purple.

The earlier dedicated gold price panel was withdrawn following the owner's clarification and is not part of the final implementation.

Validation: actual PricingTable browser checks at 1440/390/320px, EN/ZH/JA, original and renewal text preservation, one discount per card, no new price panel, correct numeric highlights and light theme. Pricing v2 business verification passed. Final preview: .artifacts/pricing-emphasis/final-desktop.png. Build: .artifacts/pricing-emphasis-final-output. No deployment or database migration.
`pnpm cf:build` completed successfully; final assets contain the original/renewal highlights and exclude the withdrawn price-stage panel. Homepage source and built baseline checks passed. No deployment performed.
