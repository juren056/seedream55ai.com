import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const SEEDREAM_WORKER = 'seedream55ai-com';
export const SEEDREAM_DOMAIN = 'seedream55ai.com';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const protectedDatabaseId = '342759c0-6eec-465f-a80c-717c500ab546';

// A small JSONC reader keeps this safety check independent of npm dependencies.
// Comments and trailing commas are removed only outside quoted strings.
function parseConfig(text) {
  let clean = '';
  let quoted = false;
  let escaped = false;
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (quoted) {
      clean += char;
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === '"') quoted = false;
      continue;
    }
    if (char === '"') quoted = true;
    if (char === '/' && text[index + 1] === '/') {
      while (index < text.length && text[index] !== '\n') index++;
      clean += '\n';
      continue;
    }
    if (char === '/' && text[index + 1] === '*') {
      index += 2;
      while (
        index < text.length &&
        !(text[index] === '*' && text[index + 1] === '/')
      )
        index++;
      index++;
      continue;
    }
    if (char === ',') {
      let next = index + 1;
      while (/\s/.test(text[next] || '') && next < text.length) next++;
      if (text[next] === '}' || text[next] === ']') continue;
    }
    clean += char;
  }
  let strict = '';
  quoted = false;
  escaped = false;
  for (let index = 0; index < clean.length; index++) {
    const char = clean[index];
    if (quoted) {
      strict += char;
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === '"') quoted = false;
      continue;
    }
    if (char === '"') quoted = true;
    if (char === ',') {
      let next = index + 1;
      while (next < clean.length && /\s/.test(clean[next])) next++;
      if (clean[next] === '}' || clean[next] === ']') continue;
    }
    strict += char;
  }
  return JSON.parse(strict);
}

function rejectProtectedValues(value, label) {
  if (typeof value === 'string') {
    assert(
      !/nanobanana/i.test(value) && !value.includes(protectedDatabaseId),
      `Seedream isolation blocked: ${label} contains a protected Nano Banana identity.`
    );
  } else if (Array.isArray(value)) {
    value.forEach((entry, index) =>
      rejectProtectedValues(entry, `${label}[${index}]`)
    );
  } else if (value && typeof value === 'object') {
    for (const [key, entry] of Object.entries(value))
      rejectProtectedValues(entry, `${label}.${key}`);
  }
}

/** Pure identity check: it never contacts Cloudflare, Stripe, fal or a DB. */
export function verifySeedreamConfig(
  config,
  { deployment = false, label = 'config' } = {}
) {
  rejectProtectedValues(config, label);
  assert.equal(
    config.name,
    SEEDREAM_WORKER,
    `Seedream isolation blocked: ${label} has another Worker name.`
  );
  assert.equal(
    config.vars?.VITE_APP_URL,
    `https://${SEEDREAM_DOMAIN}`,
    `Seedream isolation blocked: ${label} has another app URL.`
  );
  assert.equal(
    config.vars?.DATABASE_PROVIDER,
    'd1',
    `Seedream isolation blocked: ${label} must use its own D1 binding.`
  );
  assert(
    Array.isArray(config.routes) && config.routes.length > 0,
    `Seedream isolation blocked: ${label} has no domain route.`
  );
  for (const route of config.routes) {
    assert(
      route.custom_domain === true && route.pattern === SEEDREAM_DOMAIN,
      `Seedream isolation blocked: ${label} has an unexpected domain route.`
    );
  }
  if (!deployment) return;
  assert.equal(
    config.vars.SEEDREAM_DEPLOYMENT_READY,
    'true',
    'Seedream deployment is disabled. Configure independent resources and explicitly mark deployment ready first.'
  );
  assert(
    /^[a-f0-9]{32}$/i.test(config.account_id || '') &&
      !/^0{32}$/.test(config.account_id),
    'Seedream deployment needs an explicitly configured Cloudflare account.'
  );
  const database = config.d1_databases?.find((entry) => entry.binding === 'DB');
  assert(
    database && /^seedream55ai[-_]/.test(database.database_name || ''),
    'Seedream deployment needs its own named DB binding.'
  );
  assert(
    /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(
      database.database_id || ''
    ) && !/^0{8}-/.test(database.database_id),
    'Seedream deployment needs a real, newly configured D1 database ID.'
  );
  const bucket = config.r2_buckets?.find(
    (entry) => entry.binding === 'IMAGE_BUCKET'
  );
  assert(
    bucket && /^seedream55ai[-_]/.test(bucket.bucket_name || ''),
    'Seedream deployment needs its own IMAGE_BUCKET binding.'
  );
}

/** Run before loading production env, copying config, building or deploying. */
export function assertSeedreamIsolation({ deployment = false } = {}) {
  const files = [path.join(root, 'wrangler.production.json')];
  const workingConfig = path.join(root, 'wrangler.jsonc');
  if (existsSync(workingConfig)) files.push(workingConfig);
  const generated = path.join(
    process.env.NITRO_OUTPUT_DIR || path.join(root, '.output'),
    'server/wrangler.json'
  );
  if (deployment && existsSync(generated)) files.push(generated);
  for (let index = 0; index < process.argv.length; index++) {
    if (['--release-config', '--config'].includes(process.argv[index])) {
      assert(process.argv[index + 1], 'Missing deployment config argument.');
      files.push(path.resolve(process.argv[index + 1]));
    }
  }
  for (const file of [...new Set(files)]) {
    verifySeedreamConfig(parseConfig(readFileSync(file, 'utf8')), {
      deployment,
      label: path.basename(file),
    });
  }
  rejectProtectedValues(
    {
      appUrl: process.env.VITE_APP_URL,
      authUrl: process.env.AUTH_URL,
      databaseUrl: process.env.DATABASE_URL,
      storageBucket: process.env.STORAGE_BUCKET,
    },
    'environment'
  );
  // Also inspect local production env before the deployment scripts load it.
  const productionEnv = path.join(root, '.env.production');
  if (existsSync(productionEnv))
    rejectProtectedValues(
      readFileSync(productionEnv, 'utf8'),
      '.env.production'
    );
  if (deployment) {
    assert.equal(
      process.env.SEEDREAM_DEPLOYMENT_APPROVED,
      SEEDREAM_DOMAIN,
      'Seedream deployment needs explicit approval: SEEDREAM_DEPLOYMENT_APPROVED=seedream55ai.com.'
    );
  }
}

const invocation = process.argv[1] ? path.resolve(process.argv[1]) : '';
const modulePath = fileURLToPath(import.meta.url);
const calledDirectly =
  process.platform === 'win32'
    ? invocation.toLowerCase() === modulePath.toLowerCase()
    : invocation === modulePath;
if (calledDirectly) {
  assertSeedreamIsolation({ deployment: process.argv[2] === 'deploy' });
  console.log(
    process.argv[2] === 'deploy'
      ? 'Independent Seedream deployment identity verified.'
      : 'Independent Seedream build identity verified; deployment remains gated.'
  );
}
