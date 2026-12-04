import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

if (!process.argv.includes('--approved'))
  throw Error(
    'Owner must review drizzle/support-email/0000_support_email_history.sql before --approved.'
  );
const production = JSON.parse(
  fs.readFileSync('wrangler.production.json', 'utf8')
);
assert.equal(production.name, 'seedream55ai-com');
assert.equal(production.account_id, '6fb67fbbcc77120784b0fdd0cc09d148');
const database = production.d1_databases.find((d) => d.binding === 'DB');
assert.equal(database.database_name, 'seedream55ai-db');
assert.equal(database.database_id, 'ba2b4deb-0d46-468a-b9e9-287872b387de');
const sql = fs.readFileSync(
  'drizzle/support-email/0000_support_email_history.sql',
  'utf8'
);
assert(!/\b(DROP|ALTER|DELETE|UPDATE)\b/i.test(sql));
const root = path.resolve('.artifacts/email-setup/migration');
fs.mkdirSync(root, { recursive: true });
const filename = path.join(root, 'wrangler.json');
fs.writeFileSync(
  filename,
  JSON.stringify(
    {
      name: production.name,
      account_id: production.account_id,
      compatibility_date: production.compatibility_date,
      d1_databases: [
        { ...database, migrations_dir: path.resolve('drizzle/support-email') },
      ],
    },
    null,
    2
  )
);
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
    filename,
  ],
  { stdio: 'inherit', env: { ...process.env, CI: 'true' } }
);
process.exit(result.status ?? 1);
