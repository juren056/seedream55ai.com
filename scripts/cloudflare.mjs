import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

// This checkout publishes Seedream only. Never reuse the source site's resources.
const productionIdentity = JSON.parse(
  readFileSync('wrangler.production.json', 'utf8')
);
const expectedIdentity = {
  name: 'seedream55ai-com',
  account_id: '6fb67fbbcc77120784b0fdd0cc09d148',
  routes: [{ pattern: 'seedream55ai.com', custom_domain: true }],
  d1_databases: [
    {
      binding: 'DB',
      database_name: 'seedream55ai-db',
      database_id: 'ba2b4deb-0d46-468a-b9e9-287872b387de',
      migrations_dir: 'drizzle/d1',
    },
  ],
  r2_buckets: [
    { binding: 'IMAGE_BUCKET', bucket_name: 'seedream55ai-uploads' },
  ],
};
for (const [key, value] of Object.entries(expectedIdentity)) {
  assert.deepEqual(productionIdentity[key], value, `Unsafe release ${key}`);
}
assert.equal(productionIdentity.vars.VITE_APP_URL, 'https://seedream55ai.com');
assert.equal(productionIdentity.vars.DATABASE_PROVIDER, 'd1');
if (existsSync('wrangler.jsonc')) {
  const workingIdentity = JSON.parse(readFileSync('wrangler.jsonc', 'utf8'));
  for (const [key, value] of Object.entries(expectedIdentity)) {
    assert.deepEqual(workingIdentity[key], value, `Unsafe working ${key}`);
  }
  for (const [key, value] of Object.entries(productionIdentity.vars)) {
    assert.equal(workingIdentity.vars[key], value, `Working ${key} mismatch`);
  }
}

// Load production settings before Vite or db-setup can load local defaults.
if (existsSync('.env.production')) {
  for (const line of readFileSync('.env.production', 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z_][A-Z0-9_]*)=(.*)$/);
    if (!match) continue;
    process.env[match[1]] = match[2].trim().replace(/^(['"])(.*)\1$/, '$2');
  }
}
for (const [key, value] of Object.entries(productionIdentity.vars)) {
  if (process.env[key] !== undefined)
    assert.equal(process.env[key], value, `Build ${key} mismatch`);
  process.env[key] = value;
}
process.env.NODE_ENV = 'production';
process.env.NITRO_PRESET = 'cloudflare_module';

function run(entry, args) {
  const result = spawnSync(process.execPath, [entry, ...args], {
    stdio: 'inherit',
    env: process.env,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run('scripts/generate-dynamic-message-lookups.mjs', ['--check']);
run(
  'scripts/verify-homepage-baseline.mjs',
  process.argv.includes('--prebuilt') ? ['--built'] : []
);
if (process.argv.includes('--prebuilt')) {
  // Retry an interrupted upload without rebuilding the already checked bundle.
  const config = JSON.parse(
    readFileSync(
      `${process.env.NITRO_OUTPUT_DIR || '.output'}/server/wrangler.json`,
      'utf8'
    )
  );
  if (!config.d1_databases && !config.hyperdrive) {
    throw new Error(
      'The prepared build is missing Cloudflare database bindings.'
    );
  }
} else {
  run('scripts/db-setup.mjs', []);
  run('node_modules/vite/bin/vite.js', ['build']);
  run('scripts/prerender-public.mjs', []);
  run('scripts/verify-homepage-baseline.mjs', ['--built']);
}
run('scripts/check-breadcrumbs.mjs', []);
if (process.argv[2] === 'deploy') {
  const productionConfig = JSON.parse(
    readFileSync(
      `${process.env.NITRO_OUTPUT_DIR || '.output'}/server/wrangler.json`,
      'utf8'
    )
  );
  for (const [key, value] of Object.entries(expectedIdentity)) {
    assert.deepEqual(productionConfig[key], value, `Unsafe built ${key}`);
  }
  assert.equal(
    productionConfig.vars.VITE_APP_URL,
    productionIdentity.vars.VITE_APP_URL
  );
  if (
    !productionConfig.r2_buckets?.some(
      (bucket) =>
        bucket.binding === 'IMAGE_BUCKET' &&
        bucket.bucket_name === 'seedream55ai-uploads'
    )
  ) {
    throw new Error(
      'Deployment blocked: the production image upload bucket is missing or belongs to another site'
    );
  }
  const releaseConfigIndex = process.argv.indexOf('--release-config');
  const releaseConfigPath =
    releaseConfigIndex >= 0 ? process.argv[releaseConfigIndex + 1] : undefined;
  if (releaseConfigIndex >= 0 && !releaseConfigPath)
    throw new Error('Missing release config path');
  if (releaseConfigPath) {
    const release = JSON.parse(readFileSync(releaseConfigPath, 'utf8'));
    run('scripts/verify-homepage-baseline.mjs', [
      '--built',
      '--public-dir',
      path.resolve(path.dirname(releaseConfigPath), release.assets.directory),
    ]);
    const generated = JSON.parse(
      readFileSync(
        `${process.env.NITRO_OUTPUT_DIR || '.output'}/server/wrangler.json`,
        'utf8'
      )
    );
    if (
      release.name !== generated.name ||
      JSON.stringify(release.routes) !== JSON.stringify(generated.routes) ||
      JSON.stringify(release.d1_databases) !==
        JSON.stringify(generated.d1_databases) ||
      JSON.stringify(release.r2_buckets) !==
        JSON.stringify(generated.r2_buckets) ||
      release.vars.VITE_APP_URL !== generated.vars.VITE_APP_URL
    ) {
      throw new Error(
        'Prepared release identity does not match this project build'
      );
    }
  }
  run(
    'node_modules/wrangler/bin/wrangler.js',
    releaseConfigPath ? ['deploy', '--config', releaseConfigPath] : ['deploy']
  );
  // Notify only after a successful release. Keep failed submissions retryable.
  const indexnow = spawnSync(process.execPath, ['scripts/indexnow.mjs'], {
    stdio: 'inherit',
    env: process.env,
  });
  if (indexnow.error || indexnow.status !== 0) {
    console.warn(
      'Deployment succeeded; IndexNow notification pending. Retry node scripts/indexnow.mjs with the same NITRO_OUTPUT_DIR.'
    );
  }
}
