# Sidebar credit card and home entry — 2026-11-24

Owner requested a clearer, more polished credit balance and a home link in the compact account menu.

- Two-level credit card: muted icon/label, prominent tabular balance and text-labeled Get credits action. Existing data and purchase callback unchanged.
- Mobile purchase target at least 44px high; semantic theme colors and existing focus styles.
- Sidebar account menu includes a localized Return home link before help and sign-out. Public homepage account menu unchanged.
- No billing, rewards, popup, retention, auth or database changes.

Evidence: `.artifacts/sidebar-credit-20261124/`.

Validation: production build, homepage baseline and TypeScript passed. Isolated Worker browser checks passed at 320/390/768/1440px in all four languages: visible purchase label, non-overflowing card, existing purchase dialog and locale-preserving home navigation. Desktop dark/light screenshots reviewed. Security scan reported zero high findings and two pre-existing audit-image size warnings. No migration needed.

Deployed 2026-11-24 to seedream55ai.com, Worker version `d1103830-0e72-4d65-85a0-03f74a3e7c92`. Live Chinese homepage and profile requests returned HTTP 200.
