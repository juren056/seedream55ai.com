import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

// Build the denylist in parts so this guard can scan its own source too.
const oldHosts = [
  'nanobanana21' + 'pro',
  'nanobanana21' + '.com',
  'nanobanana2' + '.com',
  'nanobanana' + '.pro',
  'nanobanana' + '.org',
];
const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' })
  .split('\0')
  .filter((file) => file && existsSync(file));
let checked = 0;
for (const file of files) {
  const bytes = readFileSync(file);
  if (bytes.includes(0)) continue;
  const text = bytes.toString('utf8').toLowerCase();
  for (const host of oldHosts)
    assert(!text.includes(host), `Retired website domain in ${file}`);
  checked++;
}
for (const name of readdirSync('public/brand'))
  assert(!name.startsWith('nano-banana-'), `Retired brand asset: ${name}`);

const identity = JSON.parse(readFileSync('wrangler.production.json', 'utf8'));
assert.equal(identity.name, 'seedream55ai-com');
assert.equal(identity.vars.VITE_APP_URL, 'https://seedream55ai.com');
assert.equal(identity.d1_databases[0].database_name, 'seedream55ai-db');
assert.equal(identity.r2_buckets[0].bucket_name, 'seedream55ai-uploads');
const manifest = JSON.parse(
  readFileSync('public/evidence/2026-10-13/results.json', 'utf8')
);
for (const item of manifest.cases) {
  for (const reference of [...item.inputs, ...item.referenceOrder]) {
    const url = new URL(reference);
    assert.equal(url.origin, 'https://seedream55ai.com');
    assert(
      url.pathname.startsWith('/images/'),
      'Expected local reference assets'
    );
    assert(
      existsSync(path.join('public', url.pathname)),
      `Missing ${reference}`
    );
  }
}
console.log(
  `Repository brand audit passed: ${checked} text files, isolated release identity and ${manifest.cases.length} historical reference sets.`
);
