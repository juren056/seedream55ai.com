# Grouped account sidebar — 2026-11-24

Owner approved grouping existing navigation without changing business or retention rules.

- Primary action: cyan New creation button.
- Create: creative workspace, prompt library, creative skills, tools, assets and preserved creation history.
- Account: account information and notifications. Unread badge passively observes the existing bell's query cache; no additional poller. Retired permanent New badge removed from Tools.
- More: advanced editor, API keys and support tickets. Collapsed initially; opens when its current destination is visited. Keyboard-operable disclosure exposes expanded state.
- Bottom: existing check-in entry, compact credit balance and accessible purchase button, existing compact account menu. Existing action handlers and dialogs unchanged.
- Four-language labels; dark/light and mobile styling. Workspace and advanced editor retain their names and functionality: the former is the existing creation landing, the latter the StudioDesk editing surface.

Evidence: `.artifacts/sidebar-groups-20261124/`. No data migration.

Validation: final Cloudflare build and homepage baseline passed; TypeScript passed. Isolated Worker browser checks passed at 320×640, 390×844 and 1440×900 in Chinese, English, Japanese and Spanish. Verified keyboard disclosure, active-route expansion, history access, unread count/zero badge, unchanged purchase and check-in dialogs, and no page horizontal overflow. Screenshots reviewed. Security scan: zero high findings; two existing large audit-image warnings.

Deployed to seedream55ai-com / seedream55ai.com on 2026-11-24. Worker version: `786c0516-83f4-4532-b579-8b896ab23b73`. Live homepage, Chinese sign-in and account profile requests returned HTTP 200.
