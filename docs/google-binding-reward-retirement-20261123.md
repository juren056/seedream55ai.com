# Google binding reward retirement — 2026-11-23

Owner explicitly requested retirement of the Google binding reward and its promotion, with previously awarded credits retained.

- Server policy disables new Google reward grants regardless of legacy configuration. Signup rewards, region restrictions, expiry and idempotency remain unchanged.
- Remove the automatic Google binding promotion mount, notification-center card, preview card and synthetic unread count. Keep voluntary Google linking in account settings, Google sign-in and One Tap.
- Remove the editable Google reward amount from settings and reserve its old key against custom-config reactivation. Public compatibility amount is zero; existing database values are not deleted.
- Update English, Chinese, Japanese and Spanish reward copy. Historical Google credit transactions and actual historical grant notifications remain available.
- No credit revocation, ledger rewrite or migration. Previously granted credits retain their original balance and expiry.
- Dormant reward/reminder implementation remains for possible reuse in another site. Reactivation requires an explicit product decision, server policy review and UI mount/config restoration; changing an old database value alone cannot enable it.

Scoped homepage baseline changes are limited to removing the Google promotion mount in `src/routes/__root.tsx` and removing the discontinued reward from `src/blocks/creator-rewards.tsx`. Other homepage popup triggers, frequency caps, suppression conditions, composition and business behavior are unchanged.

Validation evidence is stored under `.artifacts/retire-google-reward-20261123/`. The retirement regression covers stale config, concurrent calls, preserved historical balance/expiry/ledger, India restrictions and configurable signup reward/validity.

Production release: `0c16b13ab63a`, Worker version `3cca9790-c490-40a2-92d0-e2c8af8a08fe`. Build (315 public pages), typecheck, auth navigation, isolated Worker authentication regression, and 390px/1440px browser checks passed. Test emails were mocked. Production public configuration confirms Google reward 0, signup reward 100, validity 30 days, Google and One Tap enabled. Security scan found no HIGH issues; two pre-existing large UI-audit PNG warnings remain unrelated to this change.
