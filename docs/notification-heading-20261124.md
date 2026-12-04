# Notification heading harmony — 2026-11-24

Owner requested redesigning the disjoint title / mark-all-read bands.

Moved existing toolbar into heading-copy below title; one shared surface and single bottom divider. Left-aligned title/read action, lighter pin/close controls on right. Reduced desktop button block weight; mobile retains 44px controls. No change to read-all callbacks, unread count, hover/pin state transitions, scrolling body or footer. No migration.

Evidence `.artifacts/notification-heading-20261124/`.

Validation: build, homepage baseline and TypeScript passed. Security scan zero high findings; two prior large-image warnings. Isolated Worker desktop Chinese/mobile English tests passed shared header toolbar placement/no extra border, stationary action during scroll, five cards, viewport bounds, hover/pin, read-all preserving pin state/updating unread, footer navigation and Escape. Panel screenshots reviewed.

Published 2026-11-24 to seedream55ai.com, version `80e8eb93-8b80-4e6f-ae84-5488d762784f`. Live notification route returned HTTP 200.
