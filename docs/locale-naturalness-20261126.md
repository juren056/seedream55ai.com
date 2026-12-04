# Four-language wording and locale conventions — 2026-11-26

Owner request: review the four current language editions for natural local usage and fix them. Existing authorization permits deployment after successful checks.

## Editorial conventions

- English: US spelling; concise action labels and status messages; consistent “Sign in” and “workspace”.
- Simplified Chinese: Mainland usage such as 登录、图片、积分、参考图; short direct instructions instead of translated financial jargon.
- Japanese: standard polite product instructions, ログイン、参考画像、制作画面、会員プラン. Corrected image “references” misread as bibliography, “character” misread as letters, “generation” misread as a generation of products, and “scientific figures” misread as numbers. Rewrote the getting-started flow and key editorial headings/intros.
- Spanish: broadly understandable product Spanish, familiar tú instructions and infinitive action buttons. Preserved conditional/subjunctive forms and formal legal-document register. Rewrote tool instructions, comparison criteria and dynamic model links; standardized prompt, créditos and espacio de trabajo. Corrected inconsistent formal/familiar voice and false friends such as “integrales” for credits.

Original reproducible prompts, proper product names, evidence files and primary-source titles are preserved. No additional regional language routes are created.

## Locale formatting

The language editions retain en-US, zh-CN, ja-JP and es-ES date/number conventions. The 99-cent USD image pack is now displayed by Intl in the selected language (e.g. $0.99 versus 0,99 US$), without changing currency, price, credit amounts, purchase limits or eligibility. Credit counts and prompt-length counters use the selected locale.

Local editorial metadata retains date-only precision in both list and detail loaders. Calendar-only publication dates use UTC for formatting so a US time zone does not shift a publication date to the previous day. Timestamp values retain the existing local-time handling.

## Boundaries and validation

All 105 public routes per language and 101 sitemap entries per language remain intact. No provider configuration, payment amount, credit debit/grant, coupon term, popup trigger/timing/cooldown, eligibility, suppression or mount changed. Only text and display formatting changed in the two protected blocks (pricing and image-pack presentation).

The homepage baseline refresh is limited to the reviewed wording keys and formatting-only hashes under this explicit language correction request. Layout, styles and images are preserved; visual checks must pass before deployment.

Validation evidence is under `.artifacts/locale-naturalness-20261126/`. Native terminology, placeholders, dynamic model labels, USD formatting, calendar dates across a US time zone and pack economics are checked by `scripts/tests/localization-naturalness.test.ts`; route/MDX/message parity uses `scripts/verify-locale-publication.ts`. Final build, visual and live checks are recorded below when complete.

The short-label pass also localized comparison controls, copied/close statuses, model and seed labels, asset-management labels and admin field headings. The editable character-reference instruction template now uses natural Japanese for the reference image; published reproducible example prompts and evidence assets remain unchanged.

## Final acceptance and release

- Message edits: English 38, Simplified Chinese 10, Japanese 350, Spanish 889 (1,287 total), plus the Spanish route/tool copy tables.
- Final `pnpm cf:build` succeeded using isolated `ready-build` / `ready-output` directories. Homepage identity/baseline checks passed.
- Naturalness/formatting regression tests and four-language publication parity passed. TypeScript checking and welcome-offer tests passed in this review.
- Final generated HTML: 105 pages per locale (420 total), 101 sitemap entries per locale (404 total), no metadata failures or unexpected paragraph fallback.
- Browser acceptance: 288 locale/route/viewport/theme cases passed after waiting for viewport resize to settle. Four-language guides were also checked at mobile and desktop widths. No runtime/hydration errors or document overflow.
- Actual browser calendar-date checks in America/Los_Angeles passed in all four locales against both final local output and production.
- Security worktree scan: zero HIGH findings; two pre-existing MEDIUM screenshot-size findings.
- Deployed Worker `seedream55ai-com` to `https://seedream55ai.com`, version `dd5c4a48-46b9-45c4-9625-6c070b3ebc53` on 2026-11-26.
- Production: all 420 URLs passed HTTP/language/canonical/H1 checks; sitemap remained 101 entries per language; Spanish USD ribbon displayed `0,99 US$`.
- Payment regression: 24 locale/viewport/theme cases, all 17 icons loaded, three mobile rows, deleted availability text absent. Real public APIs and guest Black Friday UI passed in all four locales.
