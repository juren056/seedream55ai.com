# Local prompt keyword removal — 2026-11-22

The owner requested removing the local prompt-rule stage, initially asked not to
deploy, and subsequently explicitly requested deployment. The validated change
has now been published (see production acceptance below).

- Delete the local keyword classifier and its keyword/normalization helpers.
- The authenticated moderation entry still checks account access/cooldowns and
  invokes the configured external moderator. Provider safety checks, output
  moderation, credit accounting and refunds remain unchanged.
- Remove the extra local classification from anonymous preparation and claim.
  Keep prompt validation, configured OpenAI text review, provider selection and
  generated-output review. SeeAPI remains image-only.
- Retain historical `local_rule` source values and review/penalty compatibility;
  do not edit historical task rows, user states or moderation settings.
- Tests replace obsolete classifier assertions with runtime checks that the
  previously misclassified nonsexual cartoon prompt reaches SeeAPI; a positive
  external rejection still blocks without charging. Anonymous preparation accepts
  the same prompt while rejecting an empty prompt.
- Only the service-file checksum in the homepage baseline is refreshed. Reversing
  the scoped changes reconstructs the previously approved checksum exactly;
  evidence is `.artifacts/remove-local-prompt-20261122/scope-proof.txt`. Homepage
  composition, UI, copy, SEO and other service behavior have not been edited.

No production moderation-record edits, generation requests or schema changes.

## Local validation

- Passed: content-safety decision handling, generated-output moderation, SeeAPI
  routing/retries, violation cooldown, anonymous reservation/rate limiting, and
  the actual SQLite/D1-compatible generation/ledger regression suite.
- Passed: TypeScript, formatting and the approved homepage source baseline.
- Security scan: no high findings; two pre-existing oversized audit screenshots.
- Additional check `verify-seedream-provider-contracts.ts` still expects two
  outputs to be rejected (line 131), contrary to the existing multi-output
  implementation. Its imported model/contract files are unchanged by this task;
  this unrelated stale test was recorded without changing model parameters.
- Full `pnpm build` production compilation passed in the isolated
  `.artifacts/remove-local-prompt-20261122/output` directory. No upload or deploy
  command was executed during the initial local-only phase.

## Production acceptance

- Owner explicitly authorized publication after the local-only phase.
- Prepared release `67d2cede987b` deployed using `pnpm cf:deploy --prebuilt`
  with its reviewed release config. Worker `seedream55ai-com`, version
  `40e0fb71-f195-4e39-a136-2d338b3c3651`; domain, D1 and R2 identity guards passed.
- The deployed server artifact contains neither the deleted classifier nor its
  explicit-nudity keyword rejection message.
- All 317 public HTML metadata sets, sitemap and robots match release
  `1243e0a51224`. Source and built homepage baseline checks passed.
- Live homepage, Chinese homepage, robots and sitemap returned HTTP 200.
  An unauthenticated preflight request still correctly requires sign-in.
- Authenticated moderation behavior is covered by the existing local runtime
  fixture suite; no real image generation or credit charge was used for acceptance.
- Historical blocked tasks, account restrictions, credits, rewards, popup and
  retention settings were not changed or reset.
