# Google One Tap diagnosis — 2026-11-22

Read-only production audit, with fresh isolated browser profiles. No auth, popup, retention, reward or deployment changes.

- Live public config: Google authentication and One Tap enabled, public client ID present.
- Desktop Chromium (1440px): GIS script/style/status and FedCM config/listaccounts return HTTP 200. Browser reports empty Google account list and not signed in with identity provider. Prompt integration executed, but no Google session exists in this test profile.
- Android Pixel 7 Chromium emulation: same successful requests and same no-account result; no mobile-only exclusion in website code.
- iPhone 13 WebKit emulation: GIS iframe HTTP 200; screenshot visibly shows Google sign-in bottom sheet with Continue. ITP support is enabled by the installed Better Auth plugin. This is browser-engine/device emulation, not real iPhone hardware verification.
- Browser logs include Better Auth's legacy prompt-moment compatibility warning. WebKit reports cross-origin frame-access errors, but its Google prompt still displays; no evidence these errors block the prompt.
- Existing conditions: do not start on auth routes, while session is pending, when signed into the website, or when config disabled/missing. Component starts one flow per mount. Installed SDK maxAttempts=1 can make an initial prompt and one retry for some skipped/dismissed reasons; no-display and user cancellation have different SDK handling.
- Google-managed cooldown, third-party sign-in settings, Google session availability, network access and unsupported embedded webviews can prevent display. A successful script request alone does not prove the account chooser must display.
- User confirmed not logged into the website. Google login state and affected browser still need confirmation to diagnose their specific session.

Evidence: .artifacts/one-tap-audit-20261122/results.json, iphone-results.json and device screenshots. No production credentials/cookies captured.

References:
https://developers.google.com/identity/gsi/web/guides/features
https://developers.google.com/identity/gsi/web/guides/supported-browsers

## Existing user Chrome follow-up

User confirms Google is signed in while the website is signed out. Read the existing Chrome profile/tab through Computer Use instead of isolated profiles. Website header confirms signed-out state. Both existing homepage and a fresh pricing-page diagnostic tab emit `[GSI_LOGGER]: FedCM get() rejects with NetworkError: Error retrieving a token.` The pricing page reproduces without the homepage CreationNudge, so homepage popup interference is not a necessary cause. This generic SDK error does not establish cooldown versus browser opt-out versus network/IdP failure. Legacy prompt-moment warning also present, but FedCM is already enabled by the SDK.

Direct access to chrome://settings/content/federatedIdentityApi was blocked by the browser tool URL security policy. No workaround, settings changes, cooldown resets, cookie deletions or extension disabling performed. Asked the user to read third-party sign-in toggle and site exceptions manually. Awaiting this information; exact root cause remains unresolved. Temporary diagnostic pricing tab closed. No production code or deployment changes.

## Root cause confirmed in Chrome native console

The user's screenshot shows another domain (nanobanana21pro.com) displaying a Google account chooser in the same Chrome. Both sites have Google/One Tap enabled with distinct public client IDs. SDK warnings alone are not causal; both sites have similar warnings.

Opened a temporary Seedream pricing page in the user's existing Chrome and inspected DevTools Console visually. Native Chrome error:
`FedCM was disabled either temporarily based on previous user action or permanently via site settings. Try manage third-party sign-in via the icon to the left of the URL bar or via site settings.`

This positively identifies a browser FedCM permission/cooldown restriction for the Seedream request, rather than missing Google accounts or homepage overlay interference. The console does not distinguish temporary cooldown from persistent site blocking. Do not claim which one without viewing user-provided settings. Since another site displays, a Seedream-specific restriction is the supported interpretation. No browser permission reset, setting mutation, cookie clearing or website change performed. Temporary native diagnostic tab and its DevTools closed.
