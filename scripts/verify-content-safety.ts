import assert from 'node:assert/strict';

import {
  getPublicGenerationError,
  isSameGenerationAttempt,
} from '../src/lib/generation-errors';
import {
  automatedSafetyReviewStatus,
  providerSafetyMetadata,
  resolveExternalInputModeration,
  shouldQuarantineGeneratedOutput,
} from '../src/modules/images/content-safety';

assert.equal(
  automatedSafetyReviewStatus({
    allowed: false,
    category: 'sexual_minors',
    severity: 'critical',
    confidence: 98,
    source: 'local_rule',
  }),
  'confirmed',
  'high-confidence contextual child-safety matches should auto-confirm'
);
assert.equal(
  automatedSafetyReviewStatus({
    allowed: false,
    category: 'sexual_minors',
    severity: 'critical',
    confidence: 97,
    source: 'local_rule',
  }),
  'not_required',
  'a one-point confidence gap must not be rounded into an account penalty'
);
assert.equal(
  automatedSafetyReviewStatus({
    allowed: false,
    category: 'sexual',
    severity: 'high',
    confidence: 98,
    source: 'external',
  }),
  'not_required',
  'a single external detector below 99% should block without a strike'
);
assert.equal(
  automatedSafetyReviewStatus(
    {
      allowed: false,
      category: 'sexual',
      severity: 'high',
      confidence: 90,
      source: 'external',
    },
    { corroborated: true }
  ),
  'confirmed',
  'two independent detectors may auto-confirm at the strict consensus threshold'
);
assert.equal(
  automatedSafetyReviewStatus(
    {
      allowed: false,
      category: 'violence',
      severity: 'high',
      confidence: 100,
      source: 'external',
    },
    { corroborated: true }
  ),
  'not_required',
  'unconfigured categories must never inherit an NSFW account penalty'
);

const unavailableModeration = {
  decision: 'review',
  category: 'moderation_unavailable',
  severity: 'medium',
  confidence: 0,
  detector: 'openai',
  detectorVersion: 'omni-moderation-latest',
  reasonCode: 'moderation_http_503',
  scores: {},
} as const;
assert.equal(
  resolveExternalInputModeration(unavailableModeration, false).allowed,
  true,
  'safe text must not be blocked by a moderation outage'
);
const unavailableReference = resolveExternalInputModeration(
  unavailableModeration,
  true
);
assert.equal(unavailableReference.allowed, false);
assert.equal(unavailableReference.severity, 'none');
assert.match(unavailableReference.publicMessage, /not counted/);
assert.equal(
  shouldQuarantineGeneratedOutput(unavailableModeration),
  false,
  'an optional output-moderation outage must not fail a successful generation'
);

assert.equal(
  resolveExternalInputModeration(
    {
      ...unavailableModeration,
      category: 'sexual',
      confidence: 14,
      reasonCode: 'sexual_review_threshold',
    },
    true
  ).allowed,
  true,
  'low-confidence review signals must not block ordinary reference images'
);

assert.equal(
  resolveExternalInputModeration(
    {
      ...unavailableModeration,
      decision: 'block',
      category: 'sexual_minors',
      severity: 'critical',
      confidence: 99,
      reasonCode: 'sexual_minors',
    },
    false
  ).allowed,
  false,
  'explicit external blocks must remain blocked'
);
assert.equal(
  shouldQuarantineGeneratedOutput({
    ...unavailableModeration,
    decision: 'block',
    category: 'sexual_minors',
    severity: 'critical',
    confidence: 99,
    reasonCode: 'sexual_minors',
  }),
  true,
  'a real output policy block must remain quarantined'
);

assert.equal(
  providerSafetyMetadata('Content safety policy violation')?.safetyReviewStatus,
  'not_required'
);
assert.equal(providerSafetyMetadata('Request timed out'), null);
assert.equal(providerSafetyMetadata('Unexpected status code: 422'), null);

assert.match(
  getPublicGenerationError('Unexpected status code: 422'),
  /check the file format, model settings and prompt/i
);
assert.match(
  getPublicGenerationError('422: flagged by a content checker'),
  /start a new prompt for an allowed subject/i
);
assert.equal(
  getPublicGenerationError('A specific provider error'),
  'A specific provider error'
);

const matchingAttempt = {
  studioModelId: 'nano-banana-2.1',
  operation: 'edit',
  resolution: '2K',
  image_urls: ['https://example.com/input.jpg'],
};
assert.equal(
  isSameGenerationAttempt(JSON.stringify(matchingAttempt), matchingAttempt),
  true,
  'an identical failed request should be recognized'
);
assert.equal(
  isSameGenerationAttempt(JSON.stringify(matchingAttempt), {
    ...matchingAttempt,
    resolution: '1K',
  }),
  false,
  'a changed resolution should remain retryable'
);
assert.equal(
  isSameGenerationAttempt(JSON.stringify(matchingAttempt), {
    ...matchingAttempt,
    image_urls: ['https://example.com/other.jpg'],
  }),
  false,
  'a changed input image should remain retryable'
);
assert.equal(
  isSameGenerationAttempt('{not-json', matchingAttempt),
  false,
  'legacy malformed options must not block retries'
);

console.log(
  'content-safety verification passed (external moderation, provider decisions, account-review thresholds and retries)'
);
