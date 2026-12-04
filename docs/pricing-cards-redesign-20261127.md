# Pricing card redesign — 2026-11-27

Owner requested redesigning the pricing comparison and giving all Get Started actions color while improving hierarchy. Applied ui-ux-pro-max guidance already loaded in this conversation.

Shared PricingTable now has scoped card, heading, name/icon, price, action and feature hooks. Starter/first tier uses violet, Creator/second cyan, Pro/third amber. All enabled checkout buttons have solid backgrounds and a decorative arrow, with theme-appropriate foreground contrast. Price is neutral high-contrast text; credits/range uses tier color; feature icons are quieter. Recommended cards use stronger inset top border, background tint and shadow. 48px CTA targets, visible keyboard focus and reduced-motion transition suppression added. Existing pricing props, credit/price calculations, slider state, provider callbacks, checkout payload, promotion copy, billing groups and mobile carousel logic are unchanged. No popups or retention changes.

Files: src/components/pricing-table.tsx and src/styles/pricing-emphasis.css. Only the protected component hash is refreshed. Earlier mobile floating CTA improvement remains in the current worktree and build; it is not deployed.

pnpm cf:build passed with 420 static pages and source/built baseline gates. Temporary Vite preview initially refreshed while build-generated files changed; final interaction checks run after build completion. Tests use a real PricingTable with real base catalog values and alternative-tier config, localized presentation and inert checkout callback; no purchases. Validation artifacts: .artifacts/pricing-cards-20261127/.
Final validation: 24 language/theme/width combinations passed. All CTAs colored and at least 48px high; changing alternative tiers delivers the expected checkout plan ID; billing tabs and page overflow checks passed. No deployment performed.
