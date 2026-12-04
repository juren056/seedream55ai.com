# Upgrade dialog visual refinement — 2026-11-26

Owner requested UI/UX skill-led improvement of the account upgrade popup, then asked for a better-looking design with richer colors and styles. Applied ui-ux-pro-max: visual hierarchy, readable contrast, 44px targets, visible focus, modal escape routes, mobile reflow and reduced-motion support.

## Scope

Only `src/components/banana-upgrade.tsx` and the upgrade selectors in `src/styles/banana-account-shell.css` are changed for this request. Existing account styles were formatted by Prettier. No mounts, triggers, timers, cooldowns, eligibility, retention, offer logic, prices, credit grants, model settings, checkout URLs or account data were changed. No shared UI primitive edits. No production deployment requested in this task.

## Design

- Left-aligned title with a gift tile and restrained violet/cyan surface lighting.
- Starter violet, Creator cyan and Pro amber; separate icons, tinted cards, matching credit panels and secondary actions.
- Creator remains the recommended plan with the strongest CTA. All cards align; plan names remain visible so color is not the only distinction.
- Credit allowance is above purchase action; renewal text remains visible per plan.
- Four shared benefits appear once rather than repeating three times. Decorative credit bars are removed.
- Mobile cards pair name and price, stack into one column and retain one dialog scroll container.
- Plan-specific accessible action names, 44px targets, loading indicator, Escape, close, skip, focus trapping and return focus are preserved or improved.
- Colors derive from existing theme tokens plus scoped tier accent tokens. Light mode uses white text on the teal primary action; dark mode uses dark text on cyan.

## Validation

Actual React component and shared production CSS were rendered in a temporary Vite harness with real pricing catalog and all four translation files. This uses inert checkout callbacks, not real payment requests.

24 combinations (en/zh/ja/es × dark/light × 390/768/1440px) passed: three plan cards, four shared benefits, no horizontal dialog overflow, bounded height, minimum button size, correct plan IDs and Escape/return focus. Extra 320px checks passed for unavailable checkout, pending state and long display name. Keyboard focus trapping, close and skip also passed. Temporary focus-guard/exit animation transitions are awaited in the tests. Screenshots reviewed in both themes. Evidence: `.artifacts/upgrade-ui-20261126/`.

Production build passed: pnpm cf:build (Vite production build plus 420 static pages and source/built homepage baseline checks). Formatting and scoped whitespace checks passed. No deployment or commit performed.
