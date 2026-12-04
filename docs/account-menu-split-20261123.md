# Context-specific account menus — 2026-11-23

Owner approved the reviewed plan: public avatar menu remains the full account shortcut surface; dashboard sidebar avatar becomes a compact utility menu.

- Public profile action is labelled Account information using existing four-language copy and still targets `/settings/profile`.
- Public account-status action and restriction capsule target `/settings/account-status` for normal sessions, including generation-only restrictions. Known account suspension/ban or limited access uses standalone `/account-status`.
- Standalone status route remains available for users who cannot enter the authenticated shell. No permissions, status enforcement, cooldown or appeal logic is changed.
- Sidebar popup contains theme, language, support and logout, plus the existing administrator-only admin link. Repeated identity/credit/upgrade cards and account shortcuts are absent from this popup. Sidebar account information, credits, purchase and daily check-in entries remain.
- Public upgrade/check-in actions, their dialog mounts, eligibility, frequency, reward rules and other retention behavior are unchanged.

Validation artifacts: `.artifacts/account-menu-split-20261123/`. No database migration.

Build (315 public pages), typecheck, homepage baseline and desktop/mobile browser checks passed. Browser checks cover public cards/links, four-item compact menu, theme/language/help/logout and mocked generation-only/account-ban status routing. Security scan had zero HIGH findings and two pre-existing large audit PNG warnings. Deployed on 2026-11-24 (Asia/Shanghai), Worker version `4439c8fb-06c6-45d6-bf0a-58b938894f8b`.
