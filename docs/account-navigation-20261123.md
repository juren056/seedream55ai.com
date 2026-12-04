# Account information navigation — 2026-11-23

Owner requested replacing the sidebar account-status entry with Account information pointing to the existing profile/account screen, and moving Account status after Invitations in the account tabs.

- Sidebar destination `/settings/profile`; translated label in English, Chinese, Japanese and Spanish; user icon.
- Account tabs: profile, credits, billing, invitations, account status. Existing status URL remains `/settings/account-status`; standalone restriction/appeal URL `/account-status` remains unchanged.
- Group selection keeps Account information highlighted on all account tabs. The selected tab identifies the actual page.
- Mobile account tabs occupy a separate row and retain horizontal scrolling for long translations.
- No account-state, authentication, billing, credit, reward, notification or retention rule changes.

Validation artifacts: `.artifacts/account-navigation-20261123/`.

Build, typecheck and homepage baseline passed. Isolated browser checks passed at 320px, 390px and 1440px across all four locales, including tab ordering, actual navigation, grouped sidebar selection, mobile drawer and no document overflow. Production Worker version: `1943ae39-cefa-4a43-8b6f-cb3f01295c6f`. No database changes.
