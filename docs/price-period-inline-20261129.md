# Price and billing period on one line — 2026-11-29

Owner approves an inline amount/period row, localized in EN/ZH/JA/ES and adapted
to phone/desktop, followed by testing and automatic deployment.

Shared homepage/pricing card rows reserve a nonshrinking period beside a flexible
amount. The complete amount fits the remaining width; periods stay on the same
baseline, smaller and muted. EN uses /mo and /yr; ZH/JA /月 and /年; ES /mes and
/año. Only display interval strings change; checkout plan month/year fields,
cents, credits, product IDs, offers, prepaid/one-time semantics and USD settlement
remain intact. Settlement explanations remain beneath the price line.

Upgrade cards use the same inline row inside ReferencePrice so the period stays
beside the main amount, above the separate settlement explanation. No popup
trigger, eligibility, timing, frequency, mount or retention behavior changes.
Other one-time purchase references do not gain a recurring period.

FitPrice retains an explicit unscaled width to keep the period close to short
amounts while allowing long prices to shrink. It measures scrollWidth in layout
pixels, avoiding dialog scale-transition underestimates. ResizeObserver refits
only for width/base-font changes, preventing height-feedback notifications; text
updates, font readiness and hidden-to-visible cards still refit.

Impeccable refinement guidance and webapp-testing's clean Chromium applied.
Final browser pass: 128 table cases / 768 amounts, plus 16 actual BananaUpgrade
dialog scenes. Four locales × 320/390/768/1440 × dark/light × JPY/IDR/EUR/USD;
popup JPY/IDR at 390/1440. Complete amounts, localized periods, exact baseline,
no overlap/overflow and no page errors passed. Desktop/phone and popup screenshots
reviewed. Initial fixture loading and popup scale/observer failures were corrected
before acceptance; failure logs are retained. Only the two explicitly changed
protected pricing source hashes are refreshed after review, not unrelated copy.

Evidence: `.artifacts/price-period-inline-20261129/`. Build/release evidence follows.

Pre-release verification passed: full-project tsc --noEmit (3072MB heap), security
scan with 0 HIGH (two pre-existing 6/7MB local audit PNG notes), and pnpm cf:build
exit 0 including client/SSR/Nitro, 420 prerender pages and homepage gates. The
420-page semantic comparison preserves exact amounts, USD settlement, remaining
pricing copy, metadata, FAQ, footer, welcome canvas, sitemap and robots; only the
localized inline price-period row differs. Sampled startup gzip delta is +144
bytes; pre-existing homepage/model-guide absolute budget overages remain, with
no threshold relaxed. Detached hidden helpers and one build worker kept resource
use bounded. No migration, checkout, retention-rule or provider-setting change.

Released tested prebuilt assets as Cloudflare version
985b0c8e-e2f9-4250-8457-7a4b02dea196 on seedream55ai.com. Post-release clean Chromium
acceptance passed 16 scenes: EN/ZH/JA/ES × 390/1440 × homepage/pricing. Both monthly
and yearly rows show the correct localized unit on the amount baseline, without
overlap, overflow or page overflow. Pro range End/maximum-tier interactions also
kept the layout valid. Phone ZH/ES and desktop EN screenshots reviewed. Popup
coverage is the 16 pre-release real-component JPY/IDR dialog scenes. Reduced motion
and an ephemeral test-only homepage nudge cooldown isolate pricing QA; production
retention mechanisms are untouched. No live checkout was clicked or submitted.
Evidence: live.log, live-acceptance.json, live-\*.png and deploy.log.
