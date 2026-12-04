# Adaptive price amounts — 2026-11-28

Owner requested that price-card amounts adapt when local currency values become
too long. Preserve complete amounts, precision, currency conversion and USD
settlement. No checkout, offer, popup trigger or retention behavior changes.

Reusable `FitPrice` measures the complete rendered amount against its available
column, shrinking only when needed. ResizeObserver refits after card resizing;
text changes and font readiness refit too. No ellipsis, abbreviated amounts,
clipping, line breaks within the amount, or extra dependency. The interval gets
its own secondary line in pricing cards. Amount observers disconnect on unmount.

Applied to homepage/pricing shared PricingTable and noncompact ReferencePrice
used in purchase/upgrade price cards. Compact inline references stay unchanged.
Long local prices use the same base hierarchy as USD and shrink by actual width,
rather than the previous viewport-only local-currency font-size rule.

Impeccable hardening/craft guidance applied. Browser QA uses the installed
ego-browser in a dedicated task space. Preview coverage: 320/390/768/1440,
light/dark, JPY/IDR/KRW/EUR/USD, 40 cases / 240 complete price amounts. All fit
their measured columns on one line, including actual PricingTable annual cards
and shared ReferencePrice at popup-like widths. Mobile pricing carousel remains
unchanged. Typecheck passed. Production artifact and live evidence appended below.

Evidence: `.artifacts/fit-prices-20261128/`.

Production build passed with 420 prerender pages and source/built homepage gates.
Exact comparison against the preceding release preserves amounts, copy, metadata,
FAQ, footer, welcome canvas and sitemap after unwrapping only FitPrice containers.
Actual built browser coverage passed 12 scenes: four localized pricing pages at
390/1440, plus four localized homepage pricing sections at 1440, using a local
JPY API fixture. Source preview covers both themes and other long currencies.
Some cold static-page runs hit hydration/error-screen or loading timeouts in the
extension-enabled browser; those failed runs are retained in logs. Direct
navigation of the remaining scenes then passed without recovery. No application
source was changed to hide these test-environment issues. Local third-party
analytics/widget scripts were blocked during the final static suite; normal
production loading is checked after release. Built mobile/desktop screenshots
were reviewed. Typecheck passed. Security scanner (UTF-8 mode) returned 0 HIGH,
with two existing 6/7MB local audit PNG notes. Sampled startup gzip payloads did
not increase; existing homepage/model-guide absolute budget overages remain.

Release: eb382e7d-a3e7-4ef1-859d-43e2ba1d24bb, seedream55ai-com on
seedream55ai.com. Four live HTML responses return 200 with 13 fitting wrappers.
Final live QA passed all eight EN/ZH/JA/ES × phone/desktop scenes with normal,
unblocked third-party scripts. The browser's existing zoom affects emulation,
so the final test compensates until documentElement.clientWidth is exactly
390/1440 CSS pixels; every case records that measured width. All three annual
amounts remain complete on one line and within their price columns, with no
page overflow. Live mobile Japanese and desktop English screenshots reviewed.
Earlier emulated-size preview coverage used requested device widths; the final
live CSS-width measurements supersede those for exact breakpoint claims.

The initial live selector waited for the first fitting node to be visible,
which is unreliable with inactive/hidden pricing variants and below-fold cards.
Final verification polls hydrated DOM independently, selects the annual group,
then checks actual visible price-column geometry. Bounded waits replace that
selector; no product change was required. No checkout, email or migration ran.
