# Funnel verification

Existing analytics tests pass normalization, privacy and delayed GA initialization/deduplication. Found price exposure lacked required 500ms dwell; local timer added. Internal traffic now includes ja/admin and demos. Stable purchase-intent mapping, Stripe ready semantics, GA DebugView and 7/28/90-day deduplicated cohorts remain unverified. Historical supplied aggregates cannot produce a valid user funnel.

## Live read-only evidence, 2026-11-17

GA4 property 560719842: today (incomplete) 1,073 events /14 total users, page_view 233/14, showcase_item_viewed 158/6, generator_ready 120/13, model_status_ready 116/13, landing_view 112/13, pricing_exposed 21/4. These are event/user aggregates, not intent-matched customer conversion. Homepage cards use different dates: top card 28 days (703 active users), other cards today; do not combine their denominators. accounts.google.com referral shows 7 sessions today and needs unwanted-referral review. No GA property setting changed.
