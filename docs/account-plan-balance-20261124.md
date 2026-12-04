# Long credit balance and plan labels — 2026-11-24

Owner requested preventing long sidebar balances from wrapping and redesigning plan labels in account information and the public menu.

- Credit card uses a full-width numeric row and a separate full-width purchase button. Exact balance and formatting preserved; font size adapts to digit count without abbreviation/truncation.
- Shared presentation-only plan label: blue sparkles for free, violet gem for an existing subscription, neutral icon for loading/error. Existing API result determines the category; no entitlements are inferred from plan text.
- Profile identity badge, current-plan card and homepage menu share the component. Full plan names wrap rather than ellipsize. Menu now distinguishes loading/error instead of prematurely displaying free.
- No billing/reward/retention, account-state, SEO or database changes.

Evidence: `.artifacts/account-plan-balance-20261124/`.

Validation: production build, homepage baseline, TypeScript and security scan passed (zero high findings; two existing large image warnings). Fresh Worker/browser tests at 320/390/1440px verified exact single-line sidebar balances 1,786; 1,234,567; 1,234,567,890; and 9,007,199,254,740,991, plus unchanged purchase dialog. Free and named subscription labels tested in English/Chinese/Japanese/Spanish, with dark/light profile card screenshots and a long subscription name. Screenshots reviewed. No migration.

Deployed 2026-11-24 to seedream55ai.com, Worker version `4b5d50cb-c8eb-49ec-a006-fddb7d37a4a1`. Live homepage and Chinese profile requests returned HTTP 200.
