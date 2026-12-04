# Mark all notifications as read — 2026-11-24

Owner requested a one-click mark-all-read action. Added to bell preview and notification center with localized labels, pending and disabled-at-zero states.

Authenticated same-origin POST /api/notifications accepts only action read-all. Updates unread manual and system notices belonging to the session user, across pages/categories, bounded by operation start time. Does not acknowledge, appeal, delete, alter account state or dismiss required actions. Repeated writes preserve existing receipt timestamps.

Shared mutation updates the user's unread cache from server count and invalidates active list/detail caches. No new polling or per-notification requests. Existing hover/pin and retention behavior preserved. No migration.

Evidence: `.artifacts/notifications-read-all-20261124/`.

Validation: production build, homepage baseline and TypeScript passed. Security scan zero high findings (two pre-existing image-size warnings). Actual isolated Worker/browser tests verified 26 manual/system notices across pages, immutable prior receipt timestamps on retry, unchanged acknowledgement, other-user isolation, unauthenticated/origin rejection, desktop center action and mobile popover action/disabled-at-zero state. No production notifications were modified during tests.

Deployed 2026-11-24 to seedream55ai.com, version `a9be0287-c798-41fb-8981-ff007c00a9bf`. Live notifications route returned HTTP 200.
