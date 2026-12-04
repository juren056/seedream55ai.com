> Unpublished experiment, superseded by the owner's final direction in [large-offer-20261129.md](large-offer-20261129.md). Only the seven-fold offer is centered; recovery remains inline. The build described below was not deployed.

# Centered retention and checkout departure — 2026-11-29

The owner explicitly requested simpler retention triggers, a centered card, and another reminder when leaving checkout for another page. This authorizes changes to these two retention mechanisms; unrelated popup behavior remains unchanged.

## Pricing offer

- Signed-in users whose initial 24-hour welcome offer has expired can see the seven-fold offer after five seconds on the pricing page. No range/tab interaction or mouse exit is required, on desktop or phone.
- The existing once-per-tab-session limit and 24-hour display cooldown remain. Previous dialog/nudge history no longer disqualifies the entire session; a currently visible dialog, receipt, active checkout, hidden document or focused editor/payment field still prevents an overlapping offer.
- The modal uses the existing translated offer and signed ten-minute deadline. Refresh does not reset it. Applying keeps the selected product and does not automatically create a checkout. The existing first-payment discount, provider validation and original renewal billing terms are unchanged.

## Leaving checkout

- After navigation away from checkout completes, a same-user stored checkout intent can open a centered recovery modal on the destination page. Navigation and browser history are never blocked. Admin/API/auth routes and successful payment returns are excluded.
- The server checks the original session before displaying the reminder. Paid, closed or processing sessions do not show a pay prompt. The pending departure expires after two minutes and the original intent retains its existing 24-hour maximum age.
- Continuing reuses the original session; no new order is created by opening, closing or continuing the reminder. Closing preserves the stored intent, and another actual checkout departure can prompt again. Inline recovery behavior stays unchanged.
- Existing dialogs defer the reminder. Late original checkout responses can complete the same departure intent without creating another checkout.

## UI and acceptance

Both dialogs use Base UI focus management, Escape/backdrop dismissal, scroll locking and an accessible title. The recovery card keeps the approved 720px maximum and responsive container layout; the offer is capped at 430px. Both are centered with viewport margins and internal scrolling on short screens. English, Chinese, Japanese and Spanish reuse existing translations.

Evidence and release checks are recorded in `.artifacts/centered-retention-20261129/`. No database migration or credential change is required.

- Source acceptance passed 64 scenes (four languages, 320/390/768/1440px, light/dark, both modal types), plus 17 behavior checks. Coverage includes five-second eligibility without interaction, historical-popup eligibility, current-dialog avoidance, focus trapping/Escape, repeated checkout departure, original-session resume, paid/closed/processing suppression, full-page navigation and a late original checkout response.
- Additional acceptance passed both modal types at 320×480px, browser Back without trapping navigation, and safe closure if an order becomes paid while the modal is open. Source tests create no real order or payment.
- Bounded visual inspection completed for desktop offer and mobile recovery. The scoped security-scan skill's deterministic checks passed all nine task files with zero findings; manual review covered same-user intent validation, provider state, URL/session validation, signed offer/deadline preservation and the absence of automatic checkout creation.
- Protected homepage hash changes are limited to the explicitly authorized shared-root reminder mount; all other protected files, copy and images remain unchanged.
