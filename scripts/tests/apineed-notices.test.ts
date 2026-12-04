import assert from 'node:assert/strict';

import { localizeNotice } from '../../src/lib/localized-notice';

for (const locale of ['en', 'zh', 'ja', 'es'] as const) {
  const generic = localizeNotice(
    'unknown private provider failure',
    locale,
    'error'
  );
  for (const message of [
    'Missing config: apineed_api_key',
    'APINeed API key is required',
    'APINeed connection rejected (401)',
    'APINeed connection rejected (403)',
    'APINeed connection rejected (429)',
    'APINeed connection rejected (502)',
    'APINeed connection failed. Check network access and try again.',
    'APINeed returned an invalid model catalog',
  ]) {
    const shown = localizeNotice(message, locale, 'error');
    assert.notEqual(shown, generic, `${locale}: ${message}`);
    assert.ok(!shown.includes('notice.'));
  }
  assert.ok(
    localizeNotice(
      'APINeed connection rejected (502)',
      locale,
      'error'
    ).includes('502')
  );
  assert.equal(
    localizeNotice(
      'APINeed connection rejected (401) secret-value',
      locale,
      'error'
    ),
    generic
  );
}
console.log(
  'APINeed test diagnostics translated for four locales; unknown response details remain hidden.'
);
