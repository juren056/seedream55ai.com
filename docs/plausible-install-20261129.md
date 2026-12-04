# Plausible site script — 2026-11-29

Owner provided `https://plausible.io/js/pa-BPZRtCCOh7oq9u8_C0816.js` and its `plausible.init()` snippet for seedream55ai.com. This project uses TanStack Start, React 19, Vite and Nitro.

The current public configuration had no Plausible domain or source enabled. The old generic component was mounted after the asynchronous public-config query and did not call the new SDK initializer. Reused that component in the shared document head, with native synchronous queue/init setup and the provided asynchronous site-specific script. Removed its former runtime mount so a later legacy config cannot inject a duplicate tracker. This is an owner-selected project-level head installation, like the existing Clarity project; old generic admin fields are no longer the source of this site's active Plausible script. No database or secret changes.

Retained GA4 and Clarity, existing normalized funnel events, all business/popup/reward behavior and all visible content. No manual Plausible pageview hook was added: the actual supplied SDK already handles pushState and popstate. The supplied script's own project-configured options are retained without overriding the dashboard settings.

Official references: https://plausible.io/docs/spa-support and https://plausible.io/docs/script-extensions. Actual SDK downloaded from the provided public URL (HTTP 200) for isolated tests.

Acceptance so far: actual SDK tested on four locale paths, with one initial pageview, one SPA-navigation pageview, query-only changes ignored, history-back pageviews, and duplicate initialization ignored. Fixture requests were intercepted and never reached the real collection endpoint. Only the reviewed root-shell source hash was refreshed; protected copy was unchanged.

`pnpm cf:build` passed with approved homepage source/copy/artwork and breadcrumb gates. All 420 built public pages contain exactly one head loader and initializer with the supplied project URL and domain. Body content, images, titles/descriptions, canonical/hreflang, JSON-LD, Clarity bootstrap, code.market initialization, sitemap and robots match the preceding release.

Full worktree security scan found zero HIGH issues. Two pre-existing MEDIUM findings are oversized audit PNGs outside release assets; no commit was created. Reviewed new inline JavaScript is static trusted bootstrap code, without user-data interpolation.

Deployed to https://seedream55ai.com on 2026-11-29, version `3e117c43-4e1d-443c-98c5-d3834a1cd7d6`. Existing Seedream Worker/domain/database/storage identity checks passed; no migrations, provider secrets or access rules changed.

Eight live checks (four locales × phone/desktop) passed: real SDK response HTTP 200, initialization completed in the main JavaScript world, one head loader/init, and retained Clarity bootstrap. Official SDK automation/bot exclusions were retained on live checks, with no synthetic capture flag. A normal connected-Chrome visit was marked with release_acceptance / qa campaign parameters. Its DOM showed one Plausible loader, one initializer, one GA loader and one Clarity bootstrap. Browser connector evaluations expose a DOM-scoped sandbox rather than the site's JS globals; its initial undefined SDK-global read was not used as readiness evidence. Main-world browser tests provided the readiness result.

Clicked the existing Plausible installation page's non-binding I've installed it button. The platform opened this site's dashboard but showed: Your dashboard is unavailable; you do not have a valid subscription for this dashboard. Therefore dashboard-level data receipt remains unverified because of the site's Plausible subscription entitlement. No billing action, upgrade, payment or subscription change was attempted. The existing Plausible page was retained for the owner to inspect. Code installation is complete; account entitlement is an external follow-up. Evidence: `.artifacts/plausible-install-20261129/`.
