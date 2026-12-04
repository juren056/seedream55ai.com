import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

if (!process.argv.includes('--approved'))
  throw Error(
    'Review the additive SQL and obtain owner approval before using --approved.'
  );
const production = JSON.parse(
  fs.readFileSync('wrangler.production.json', 'utf8')
);
assert.equal(production.name, 'seedream55ai-com');
assert.equal(production.account_id, '6fb67fbbcc77120784b0fdd0cc09d148');
const database = production.d1_databases.find((d) => d.binding === 'DB');
assert.equal(database.database_name, 'seedream55ai-db');
assert.equal(database.database_id, 'ba2b4deb-0d46-468a-b9e9-287872b387de');
const root = path.resolve('.artifacts/business-notices-20261123/migration');
fs.mkdirSync(root, { recursive: true });
const config = {
  name: production.name,
  account_id: production.account_id,
  compatibility_date: production.compatibility_date,
  d1_databases: [
    {
      ...database,
      migrations_dir: path.resolve('drizzle/system-notifications'),
    },
  ],
};
const file = path.join(root, 'migration.json');
fs.writeFileSync(file, JSON.stringify(config, null, 2));
const result = spawnSync(
  process.execPath,
  [
    'node_modules/wrangler/bin/wrangler.js',
    'd1',
    'migrations',
    'apply',
    'DB',
    '--remote',
    '--config',
    file,
  ],
  { stdio: 'inherit', env: { ...process.env, CI: 'true' } }
);
if (result.status !== 0) process.exit(result.status ?? 1);
// Initialize once before the new worker handles traffic. This is only the
// notification rollout watermark, not a reward/payment/retention setting.
const activation = spawnSync(
  process.execPath,
  [
    'node_modules/wrangler/bin/wrangler.js',
    'd1',
    'execute',
    'DB',
    '--remote',
    '--config',
    file,
    '--command',
    "INSERT INTO config(name,value) VALUES ('system_notifications_enabled_at',strftime('%Y-%m-%dT%H:%M:%fZ','now')) ON CONFLICT(name) DO NOTHING",
  ],
  { stdio: 'inherit', env: { ...process.env, CI: 'true' } }
);
process.exit(activation.status ?? 1);
