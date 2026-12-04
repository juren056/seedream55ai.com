# Combined generation purchase dialog — 2026-11-30

Owner requested combining the interrupted-generation top-up dialog with the existing colorful account upgrade dialog. The shared BananaUpgrade presentation is reused; original account upgrade callers keep their previous defaults and behavior.

The combined dialog retains the saved-request explanation and required/balance/shortfall summary. It starts with one-time credit packs and offers an explicit monthly membership switch. Each mode displays the corresponding actual catalog products, reference prices/USD settlement and distinct billing terms. Pack request estimates and the special image-pack entry remain available. Monthly plans do not replace the lower-commitment one-time default.

Selecting a plan passes its product ID directly into checkout, avoiding a React state-update race. The existing generation intent is saved before navigation, with the original `/?generation=resume#generator` return path. View all plans also saves the intent and uses the same redirect. Closing/skipping keeps the existing modal dismissal behavior. No automatic popup triggers, frequency caps, reward rules or payment amounts were changed.

The layout uses the existing purple/cyan/gold card language, a compact task summary, an accessible two-button billing switch, and a sticky comparison/dismissal footer. Mobile uses stacked cards and adequate touch targets; desktop uses three columns. Styles are scoped to the new generation-upgrade class.

Eight English/Chinese/Japanese/Spanish source UI cases at 390/1440 passed both billing modes, exact product routing, stored prompt/quote preservation and overflow checks. The all-plans redirect was separately exercised within the suite. No real checkout or generation requests were made. Source screenshots were inspected in one batch, spacing was fixed once, and the second pass confirmed the result.

The owner-authorized behavior change updates only the generator and generation-purchase-dialog protected hashes after that visual review. Homepage composition, imagery and unrelated content remain protected. Build and verification artifacts: `.artifacts/combined-purchase-20261130/`. Not deployed.

Final verification: full Cloudflare production build passed; all 420 public pages retain previous body copy, images, metadata, non-breadcrumb schema, analytics and sitemap/robots. The approved homepage and four-language breadcrumb gates passed. Monthly plan names reuse the original upgrade dialog's translations; the final eight source UI cases explicitly checked those names, both billing modes, exact clicked product IDs, saved generation intent and the all-plans return path. Scoped security scan reported zero findings. Existing automatic account upgrade callers retain their original title, plans, billing terms, links and callbacks because all new shared presentation props are optional.
