# Compact notification preview — 2026-11-24

Owner requested a narrower, more coordinated preview and reference research.

Reviewed GitHub notification-management guidance and Atlassian notification-drawer overview:

- https://docs.github.com/en/subscriptions-and-notifications/how-tos/viewing-and-triaging-notifications/managing-notifications-from-your-inbox
- https://support.atlassian.com/atlassian-cloud/kb/overview-of-in-app-notifications-in-atlassian-cloud-products/

Implementation dimensions are our own adaptation, not measurements from those products: width 360px instead of 400px, height bounded by 580px/76dvh, single-line heading 56px desktop/60px mobile. Read-all is an accessible double-check icon with full localized aria-label and native title, alongside pin and close. Mobile all three controls remain 44px. Reduced card padding and icon size retain two-line summaries and timestamps. Center footer remains fixed.

No hover/pin logic, notification data/content/read/delete policy, cache/fetch changes or migration. Evidence `.artifacts/notification-compact-20261124/`.

Validation: build, protected homepage baseline and TypeScript passed. Security scan zero high findings (two prior image-size warnings). Isolated Worker browser checks at 1440px Chinese/390px English verified max 360px width, <=64px single header, accessible icon read-all action, fixed toolbar during scroll, five cards, viewport bounds, hover/pin, read-all unread updates, center navigation and Escape. Panel screenshots reviewed.

Deployed 2026-11-24 to seedream55ai.com; version `9211d3e1-1815-4617-ba56-0fe22b7ccc92`. Live notifications route HTTP 200.
