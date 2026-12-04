# Large centered seven-fold offer — 2026-11-29

The owner's final direction supersedes the unpublished centered-recovery experiment: only the seven-fold offer is a centered modal. Enlarge and redesign it with references to other products. Keep “Continue your purchase” as its existing inline recovery card. Leaving checkout for another site page should offer the seven-fold discount again when eligible.

## Reference and design

Reference: Paddle Retain's temporary discount step and OptiMonk's official exit-offer examples. Adopt one clearly visible offer, one main action, easy dismissal and a real deadline; their commercial rules do not replace this site's rules.

- Desktop modal grows from 430px to 600px, with a centered heading, 104px discount, separate applicability copy, a legible countdown band and a 60px primary action.
- Phone uses viewport margins, a 72px discount, shorter spacing, 44px minimum touch targets and internal scrolling on short screens. Dark amber and light cream variants inherit existing offer colors and translated product truth. No new illustration, font, package or decorative animation.
- Base UI manages the accessible dialog title, focus trapping/restoration, Escape/backdrop close and scroll lock. The recovery card is not put inside this dialog.

## Triggers and payment behavior

- Pricing: signed-in accounts whose original 24-hour welcome offer expired can see the offer after five seconds without slider/tab interaction or cursor exit. Normal once-per-tab-session and 24-hour display caps remain. Historical popup/nudge flags no longer suppress the entire session. Current dialogs, receipts, payment/editor focus and active checkout intent still avoid overlap.
- Checkout departure: navigation completes normally, including browser Back. A same-user original intent and a fresh provider status check qualify the departure. Paid/closed/processing, successful returns and admin/API/auth destinations suppress it. Existing dialogs defer it. No browser-history interception or unload trap.
- The departure can display the same valid offer again despite the normal pricing display cap. It sends the previous signed token back to the server and keeps its original ten-minute deadline. Refresh or another departure does not reset that deadline; no fake timer or discount is shown if the server does not return an active offer.
- Dismissal preserves the original unpaid session. Applying explicitly chooses discounted prices: it clears only the local automatic-resume intent, preserves the original provider session, restores the original product/range on pricing and creates no checkout until the user clicks a plan's purchase action. A lower tier is never substituted automatically.
- Financial eligibility, signed tokens, server-side price enforcement, subscription billing and unrelated homepage popup rules remain unchanged. No database migration.

## Acceptance

Evidence: `.artifacts/large-offer-20261129/`. Production build, four-language responsive/browser checks and release evidence are recorded after completion. The protected source hashes are updated only for the shared root reminder mount and explicit pricing-selection restoration; homepage composition, copy and images are preserved.

- Source browser acceptance passed 64 scenes: four languages × pricing/departure entry × 320/390/768/1440px × dark/light. Both entries also passed 320×480px internal-scroll checks, centered placement, 44px controls and keyboard focus/Escape checks. Desktop width is 600px; the discount is 104px desktop / 72px phone.
- Fifteen behavior checks passed, including five seconds without interaction, cooldown/guest/welcome eligibility, known paid/closed/processing suppression, current-dialog avoidance, repeated browser Back departure without resetting the signed deadline, and applying without checkout creation.
- Three additional checks passed: expiry disables the action; Creator is restored at USD 13.29 from USD 18.99; a late original checkout response triggers the offer with exactly the one mocked original creation. No real order or payment was created.
- Bounded visual inspection completed using actual source UI at desktop and phone widths. Full TypeScript check passed. The security-scan skill's scoped deterministic checks passed 12 task files with zero findings; manual review covered ownership, provider state, URLs, signed deadlines, selection restoration and payment side effects.

## Release

- `pnpm cf:build` passed, generating 420 public pages. Approved homepage and 416 inner-page breadcrumb checks passed. Comparison with the previous published recovery-layout release confirms public copy, images, metadata, structured data, native analytics snippets, robots and sitemap unchanged.
- Sixteen compiled-bundle scenes passed: four languages × phone/desktop × pricing/checkout-departure offers. The recovery card stays inline; the departure modal is the enlarged discount offer. No page errors or new checkout requests.
- Deployed the verified prebuilt release with the explicit generated Wrangler config to the existing Seedream Worker, domain, D1 and R2 identities. Version `c347e11c-4152-445e-84e0-d939330b4318`.
- Published-site acceptance passed all 16 four-language phone/desktop scenes, including the destination pricing page completing its navigation behind the departure offer. Zero page errors and zero new checkout requests. Auth, offer and original-session states were controlled fixtures; no real order or payment. Live Chinese desktop/phone captures are retained in the artifact directory.
