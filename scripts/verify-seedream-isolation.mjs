import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { verifySeedreamConfig } from './seedream-deploy-guard.mjs';

// Pure checks: no CLI deployment, credentials, network or database operations.
const template = JSON.parse(readFileSync('wrangler.production.json', 'utf8'));
verifySeedreamConfig(template);
const unconfigured = structuredClone(template);
unconfigured.vars.SEEDREAM_DEPLOYMENT_READY = 'false';
assert.throws(
  () => verifySeedreamConfig(unconfigured, { deployment: true }),
  /disabled/
);
for (const alter of [
  (value) => {
    value.name = 'nanobanana21pro-com';
  },
  (value) => {
    value.routes = [{ pattern: 'nanobanana21pro.com', custom_domain: true }];
  },
  (value) => {
    value.vars.VITE_APP_URL = 'https://nanobanana21pro.com';
  },
  (value) => {
    value.d1_databases = [
      { binding: 'DB', database_id: '342759c0-6eec-465f-a80c-717c500ab546' },
    ];
  },
  (value) => {
    value.r2_buckets = [
      { binding: 'IMAGE_BUCKET', bucket_name: 'nanobanana21pro-uploads' },
    ];
  },
]) {
  const invalid = structuredClone(template);
  alter(invalid);
  assert.throws(() => verifySeedreamConfig(invalid), /blocked/);
}
console.log(
  'Independent identity accepted for build; unconfigured deployment and all protected Nano Banana resource identities rejected. No external actions performed.'
);
