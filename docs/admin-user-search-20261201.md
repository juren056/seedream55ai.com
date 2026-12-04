# Administrator user search expansion — 2026-12-01

Owner requested adding registration IP, IPv6 subnet, country/region and user ID to existing name/email search.

- The shared server-only `adminUserSearch` condition is used by user-list rows, total counts and CSV export, after existing admin.users.read authorization.
- General search supports literal partial name/email/ID/IP matches, country codes and localized country names in English, simplified Chinese, Japanese and Spanish. Full IP addresses are compared numerically, including equivalent IPv6 spellings; CIDR masks match numerically and support both IPv4 and IPv6.
- Optional country:, ip:, id:, email: and name: prefixes restrict the searched field. country: is useful for short codes that could otherwise appear in an email/name. Country aliases and accent-insensitive country-name lookup are supported. Empty scoped searches return no matches.
- Lists and counts both join immutable registration locations; missing location metadata still permits name/email/ID search. Registration location describes registration, not current position or nationality.
- SQLite/D1 set matches use a bound JSON array so large subnet searches do not exceed D1 parameter counts. LIKE wildcards are escaped as literals and all user input remains parameterized.
- The admin-only search placeholder and example hint are localized in all four languages. No end-user anti-abuse rule, threshold or denied network is displayed.
- No schema, reward policy, account/credit/payment mutation or credential change. Original CSV formula-injection protections and RBAC gates remain.

Tests use an isolated real SQLite/D1 adapter, covering exact/partial fields, mixed IPv6 representations and IPv4/IPv6 CIDR, four-language country queries, wildcard/injection inputs, absent metadata, totals and groups above 100 accounts. Release artifacts are under `.artifacts/admin-user-search-20261201/`.

Responsive acceptance found an existing mobile toolbar shrink issue. An optional DataTable searchClassName prop lets only this user-management page place search on a full-width mobile row and widen desktop search; other DataTable callers keep their default layout. Browser acceptance now requires a usable search width of at least 200 pixels, pagination reset after search, matching CSV exports, empty states and no page overflow in all four languages at 390/1440 pixels.

## Release acceptance

Released as `f87776e3-b5e3-4829-96ab-898c1df8df30` on 100% of `seedream55ai-com` traffic. Actual admin-page component browser checks passed for EN/ZH/JA/ES at 390/1440 pixels, including search width, field/CIDR/country matching against isolated real query fixtures, pagination reset, filtered CSV downloads and empty states. Twelve live critical pages match released assets/metadata. Anonymous admin-list and export requests are rejected. TypeScript, node and Cloudflare builds, protected homepage/breadcrumb checks and scoped security review passed. No production test account, credit adjustment, generation or order was created. Workerd locale/IP contract checks passed. The shared Ego renderer was unresponsive, so UI acceptance used the webapp-testing isolated browser; the task-owned Ego space was then closed.
