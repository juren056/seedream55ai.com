# NewTool, IndieTool and BestskyTools badges — 2026-12-02

Owner supplied the three directory badge snippets. Added each once to the shared
footer badge sequence, preserving the supplied destinations, existing compact
presentation and animation. New-tab links use `noopener noreferrer`; images load
lazily. No popup, retention, pricing, generation, authentication or database
behavior is changed. The reviewed footer source hash alone is refreshed.

All three remote SVG endpoints return HTTP 200. IndieTool and Bestsky destinations
return 200; NewTool rejects command-line HEAD requests with 403. Source formatting,
homepage baseline and diff whitespace checks pass. Worktree security scan reports
zero HIGH and the two existing oversized audit PNG warnings. No commit is made.

Production `pnpm cf:build` passed with 420 public pages, sitemap, robots, eight
agent documents, source/built homepage baseline and four-locale breadcrumb gates.
Each of the EN/ZH/JA/ES homepage artifacts contains each new badge exactly once.
The first build was interrupted before producing a release; the fresh complete
build was deployed with `pnpm cf:deploy --prebuilt`.

Cloudflare version `b7e40aac-1497-4014-83f7-fa0c1fd4f1d4` is live on
`seedream55ai-com` / https://seedream55ai.com. All four live homepages returned 200
with each new badge exactly once. Public config, robots and sitemap returned 200.
Production identity checks retained the Seedream D1 and R2 bindings. No migration
or provider operation was performed.
