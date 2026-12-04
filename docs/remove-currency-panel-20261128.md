# Remove the top currency panel — 2026-11-28

Owner requested deleting the pictured block above the pricing cards: reference
currency selector, long explanatory paragraph, rate date and Frankfurter link.
Removed the shared PricingTable's CurrencyNotice instance and unused import.
This applies to homepage pricing and the dedicated pricing page in all four
languages. Automatic reference conversion and the card-level USD amount and
settlement label remain unchanged. No other price entry, popup policy, actual
amount, payment currency, account data, translation or footer behavior changed.

The actual pricing component was reviewed at 390px: no top currency panel/select,
while JPY reference pricing and USD settlement text remain. Only this explicitly
requested and reviewed PricingTable source hash was refreshed in the homepage
baseline. No migration is required.

ego-browser CLI was unavailable; existing browser QA tooling was used. No browser
installation or user-profile state change was performed. Evidence is under
`.artifacts/remove-currency-panel-20261128/`.

Production build passed with 420 public pages and source/built homepage baseline
checks. The panel is absent on all eight home/pricing variants. Every rendered
reference-price amount is unchanged; all pages preserve title/H1/description/
canonical/OG image, FAQ and footer strip. Sitemap is identical. Formatting passed.
Security scan: zero HIGH and the same two pre-existing MEDIUM oversized audit
PNGs outside release assets. No commit or migration. Comparative startup checks
passed with a slight reduction; pre-existing absolute-budget warnings remain open.

Released Cloudflare version `2b5a3c27-75ac-49dd-ae5b-9d76497fe19c` on
`seedream55ai-com` / `https://seedream55ai.com` using the tested prebuilt output.
Live checks passed all eight EN/ZH/JA/ES home/pricing pages: HTTP 200, no panel
or selector above cards, EUR reference prices still hydrate, USD amount/settlement
remain, and no horizontal overflow. Mobile/desktop screenshots are recorded.
The isolated test visitor's EUR preference and existing nudge cooldown were set
only in its temporary browser context; no user profile or popup policy changed.
IndexNow accepted the eight changed URLs (HTTP 200), without an indexing guarantee.
