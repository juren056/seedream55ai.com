# code.market verification — 2026-11-27

Owner explicitly requested the shared async script, exact widget ID/configuration, deployment and one live homepage opening.

Stack verified from installed packages: TanStack Start 1.168.60, React 19.2.5, Vite 8.1.6, Nitro 3.0.260603-beta. Script added once in RootDocument head next to existing shared head integrations. No prior code.market widget found. Exact supplied div attributes, fallback href/title/image/alt added in footer beside current partners. Scoped .banana-footer-codemarket CSS keeps badge images 15px high and links at least 44px; existing partner CSS and links unchanged. Only affected root/footer/chrome baseline hashes updated for this explicit request.

Actual vendor script inspected read-only and exercised in local browser fixture. Vendor API request for nl_711fd1357a594b79 returned 200. Four viewport widths had no overflow. Script replaces fallback with vendor-returned content as designed.

pnpm cf:build passed: 420 static pages plus source/built baseline verification. All 420 generated HTML documents contain exactly one async code.market script in head; 392 shared-footer pages contain exact widget ID. Existing body markup (excluding added widget and generated script manifests), SEO metadata and sitemap preserved. Security scan: zero HIGH, two pre-existing oversized audit screenshot warnings. No migrations, billing/provider/account/popup changes. Artifacts: .artifacts/codemarket-20261127/.

## Live release

Deployed version 6d76420a-dd18-422a-9381-624be1f8e108 to approved seedream55ai-com / seedream55ai.com. Live EN/ZH/JA/ES homepages and pricing page each returned exactly one async head script and one correct widget. Opened https://seedream55ai.com/ once in Chrome after deployment. DOM showed rendered=true, visible=true and one script. Vendor console confirmed widget endpoint response 200 for nl_711fd1357a594b79 and rendered its returned default badge. The service currently supplies featured-logo-bright.svg at runtime; source fallback remains the owner-supplied featured-logo-dark.svg. No further navigation or code.market dashboard operation was needed.
