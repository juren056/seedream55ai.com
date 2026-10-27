import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

import {
  isTurnstileSiteKey,
  validatePublicConfigValues,
} from '../src/lib/public-config-values';
import {
  filterPublicConfigs,
  saveConfigs,
} from '../src/modules/config/service';

const key = '1x00000000000000000000AA';
const publicKeys = [
  'turnstile_site_key',
  'google_client_id',
  'google_analytics_id',
  'crisp_website_id',
  'tawk_property_id',
  'tawk_widget_id',
  'app_name',
  'stripe_secret_key',
];
for (const name of publicKeys.slice(0, 6)) {
  const filtered = filterPublicConfigs(
    { [name]: 'owner@example.com', app_name: 'Workspace' },
    publicKeys
  );
  assert.equal(name in filtered, false, `${name} leaked an email`);
  assert.equal(filtered.app_name, 'Workspace');
  await assert.rejects(
    saveConfigs({ [name]: 'owner@example.com' }),
    /Invalid public integration identifier/
  );
}
assert.equal(isTurnstileSiteKey(key), true);
assert.equal(isTurnstileSiteKey('owner@example.com'), false);
assert.equal(isTurnstileSiteKey('<script>alert(1)</script>'), false);
assert.equal(isTurnstileSiteKey(' ' + key), false);
assert.equal(isTurnstileSiteKey(''), false);
assert.deepEqual(
  filterPublicConfigs(
    {
      turnstile_site_key: key,
      google_client_id: '123.apps.googleusercontent.com',
      google_analytics_id: 'G-1234567890',
      stripe_secret_key: 'private-value',
    },
    publicKeys
  ),
  {
    turnstile_site_key: key,
    google_client_id: '123.apps.googleusercontent.com',
    google_analytics_id: 'G-1234567890',
  }
);
validatePublicConfigValues({
  turnstile_site_key: '',
  app_description: 'Contact support@example.com',
});
for (const locale of ['en', 'zh']) {
  const contact = await readFile(
    `src/content/pages/contact.${locale}.mdx`,
    'utf8'
  );
  assert.match(
    contact,
    /\[support@seedream55ai\.com\]\(mailto:support@seedream55ai\.com\)/
  );
  assert.match(contact, /settings\/tickets/);
}
console.log(
  'Public configuration privacy passed: reject emails on save, filter legacy malformed identifiers, preserve valid integrations, strip secrets, public EN/ZH support links.'
);
