> Historical source-project record. Legacy addresses are anonymized and are not deployment instructions. Current production identity is defined in `wrangler.production.json`.

# Shared dropdown refresh — 2026-10-12

The owner requested improvement of the generator model dropdown and all similar site selectors. The design preserves the existing system font and black/yellow theme. Neutral panel #1b1b1e, foreground #f4f4f5, secondary #a7a7af, border #38383d and selection accent #facc15 create a readable hierarchy; light mode uses white panels and the same yellow accent. Options are left aligned with clear title/description spacing. Search uses one focus border; selection uses a yellow inset marker and check. Opening/closing motion is restrained and respects reduced motion.

`SiteSelect` uses the installed Base UI selector with collision-aware portals, keyboard navigation, disabled items and dismissal. It retains native form values and dispatches native change events to existing React handlers. The trigger precedes the visually hidden native select so implicit wrapping labels remain associated with the visible control. No UI primitive was manually edited.

33 native selectors in 13 files now share this control: scenario/special/public/keyword generators, studio tools, Chat Studio, prompt/workflow libraries, assets and admin filters. Existing primitive select and dropdown-menu surfaces share the same visual tokens through data-slot selectors. The custom searchable ModelPicker is a readable single-column list. The homepage model picker retains its existing state, search and keyboard logic; scoped CSS fixes centered titles, truncated descriptions and nested focus outlines.

All protected homepage source, copy and photographs remain identical to the reviewed baseline. No billing, AI provider, authentication policy, API or database schema changes are included. This is presentation/control adaptation, not proof of a paid generation or transaction.

Validation: TypeScript, the Node production build, the security scan (18 files) and the shared-control browser harness passed. The harness exercised controlled/uncontrolled selection, native change handlers, keyboard navigation, Escape dismissal and disabled controls. The final compiled Node preview passed 44 page/theme/viewport cases at 390px and 1440px with 36 actual selection changes, no horizontal overflow and no page errors. Private-page session, permissions and empty-data fixtures are explicitly isolated browser test data; this is not a fresh Google-account or paid-generation test. The anonymous-SSR hydration sequence is allowed to complete before the fixture session resolves. Production assets and release verification are recorded below after upload.

Additional checks: 22 tablet cases at 768px and 18 option changes passed. Workflow step addition now explicitly resets the controlled selector to its placeholder; both the shared harness and the final compiled workflow page passed repeated selection of the same step (dark/light, desktop/mobile). The final Node and Cloudflare rebuilds passed after this correction.

Release e04bbceeacd1 was deployed to legacy-source-com / legacy-source.invalid, Worker version 340a72fc-fe0f-4b99-8ebc-99dc611563f7. All 5,173 saved release files match the final Cloudflare build. 1,530 static pages, 90 excluded/noindex pages and 113 sitemap URLs passed. D1 and IMAGE_BUCKET bindings are unchanged. Source and built homepage baselines passed without editing the baseline.

The build was isolated from concurrent, unverified moderation changes in the primary checkout. Only these UI files are staged for this release; those backend changes remain intact and outside the deployment. The last deployed login fix (7cf064d) is retained. No production schema, credentials or account links were modified.

Security review: deterministic scan clean; manual review found no injection, XSS, access-control, billing, data-exposure or redirect changes. Existing callbacks and native form values are retained.

Post-deployment verification: the real public homepage passed in both themes without API mocks, including model search, selection, left alignment and single focus treatment. The deployed UI passed 44 page/theme/viewport cases and 36 selection changes with isolated API fixtures; the workflow page passed repeated same-step selection in all four desktop/mobile and dark/light combinations. No page errors or horizontal overflow were found. Backend credentials, transactions and real Google consent were outside this UI verification.
