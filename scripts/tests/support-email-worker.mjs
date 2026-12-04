import assert from 'node:assert/strict';
import { createHmac, randomUUID } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { hashPassword } from 'better-auth/crypto';
import { Miniflare } from 'miniflare';

const base = 'http://127.0.0.1:8966';
const root = path.resolve(
  process.argv[2] || '.artifacts/support-email-20261123/output/server'
);
const config = JSON.parse(
  readFileSync(path.join(root, 'wrangler.json'), 'utf8')
);
const modules = [
  config.main,
  ...readdirSync(root, { recursive: true }).filter(
    (f) => f !== config.main && /\.(mjs|js)$/.test(f)
  ),
].map((file) => ({ type: 'ESModule', path: path.join(root, file) }));
let sends = 0;
const secret = 'support-mail-local-fixture-only-secret';
const worker = new Miniflare({
  name: 'support-mail-test',
  host: '127.0.0.1',
  port: 8966,
  modules,
  modulesRoot: root,
  compatibilityDate: config.compatibility_date,
  compatibilityFlags: config.compatibility_flags,
  d1Databases: { DB: 'support-mail-test' },
  r2Buckets: { IMAGE_BUCKET: 'support-mail-test' },
  assets: {
    directory: path.resolve(root, config.assets.directory),
    binding: 'ASSETS',
    routerConfig: { has_user_worker: true },
  },
  bindings: {
    ...config.vars,
    AUTH_URL: base,
    AUTH_SECRET: secret,
    NODE_ENV: 'production',
  },
  outboundService: async (request) => {
    if (request.url !== 'https://api.resend.com/emails')
      return new Response('External network disabled', { status: 503 });
    const payload = await request.json();
    sends++;
    assert.deepEqual(payload.to.length, 1);
    assert.equal(payload.reply_to, 'support@example.test');
    assert(request.headers.get('idempotency-key'));
    if (payload.subject.includes('FAIL'))
      return Response.json(
        { message: 'Fixture quota exceeded' },
        { status: 429 }
      );
    return Response.json({ id: 'fixture-' + sends });
  },
});
try {
  const d1 = await worker.getD1Database('DB');
  for (const filename of [
    '.artifacts/email-setup/fixture-schema.sql',
    'drizzle/support-email/0000_support_email_history.sql',
  ]) {
    const statements = readFileSync(filename, 'utf8')
      .replaceAll('--> statement-breakpoint', '')
      .split(';')
      .map((s) => s.trim())
      .filter(Boolean);
    for (const statement of statements) await d1.prepare(statement).run();
  }
  const now = Date.now();
  const password = await hashPassword('Support-Fixture-Only-12345!');
  for (const id of ['admin', 'viewer']) {
    await d1
      .prepare(
        'INSERT INTO user(id,name,email,email_verified,created_at,updated_at) VALUES (?,?,?,1,?,?)'
      )
      .bind(id, 'Support ' + id, id + '@example.test', now, now)
      .run();
    await d1
      .prepare(
        "INSERT INTO account(id,account_id,provider_id,user_id,password,created_at,updated_at) VALUES (?,?,'credential',?,?,?,?)"
      )
      .bind('account-' + id, id, id, password, now, now)
      .run();
    await d1
      .prepare(
        'INSERT INTO session(id,user_id,token,expires_at,created_at,updated_at) VALUES (?,?,?,?,?,?)'
      )
      .bind('session-' + id, id, 'token-' + id, now + 86400000, now, now)
      .run();
  }
  await d1
    .prepare(
      "INSERT INTO role(id,name,title,status) VALUES ('support-admin','super_admin','Admin','active')"
    )
    .run();
  await d1
    .prepare(
      "INSERT INTO permission(id,code,resource,action,title) VALUES ('support-all','*','all','all','Fixture permissions')"
    )
    .run();
  await d1
    .prepare(
      "INSERT INTO role_permission(id,role_id,permission_id) VALUES ('support-role-all','support-admin','support-all')"
    )
    .run();
  await d1
    .prepare(
      "INSERT INTO user_role(id,user_id,role_id) VALUES ('support-assignment','admin','support-admin')"
    )
    .run();
  for (const [key, value] of Object.entries({
    app_url: base,
    resend_api_key: 'fixture-only',
    resend_sender_email: 'Support <support@example.test>',
    email_auth_enabled: 'true',
    email_verification_enabled: 'false',
    turnstile_enabled: 'false',
  }))
    await d1
      .prepare('INSERT INTO config(name,value) VALUES (?,?)')
      .bind(key, value)
      .run();
  const cookie = (id) => {
    const token = 'token-' + id;
    return (
      'better-auth.session_token=' +
      encodeURIComponent(
        token +
          '.' +
          createHmac('sha256', secret).update(token).digest('base64')
      )
    );
  };
  await worker.ready;
  const call = (id, method = 'GET', data, origin = base, suffix = '') =>
    fetch(base + '/api/admin/support-emails' + suffix, {
      method,
      headers: {
        ...(id ? { cookie: cookie(id) } : {}),
        ...(method === 'POST'
          ? { origin, 'content-type': 'application/json' }
          : {}),
      },
      body: data ? JSON.stringify(data) : undefined,
    });
  assert.equal((await call(null)).status, 401);
  assert.equal((await call('viewer')).status, 403);
  assert.equal(
    (await call('admin', 'POST', {}, 'https://other.test')).status,
    403
  );
  assert.equal((await call('admin', 'POST', {})).status, 400);
  const payload = {
    requestId: randomUUID(),
    recipient: 'customer@example.test',
    subject: 'Fixture account restored',
    body: 'Your account is active. <script>alert(1)</script>',
  };
  const results = await Promise.all(
    Array.from({ length: 4 }, () => call('admin', 'POST', payload))
  );
  for (const r of results) assert.equal(r.status, 200, await r.clone().text());
  assert.equal(sends, 1);
  const list = await call('admin');
  assert.match(list.headers.get('cache-control'), /no-store/);
  const json = await list.json();
  assert.equal(json.data.total, 1);
  assert.equal(json.data.items[0].status, 'accepted');
  assert(!JSON.stringify(json).includes('fixture-only'));
  assert.equal(
    (await call('viewer', 'GET', undefined, base, '?id=' + payload.requestId))
      .status,
    403
  );
  assert.equal(
    (await call('admin', 'POST', { ...payload, body: 'Changed' })).status,
    409
  );
  assert.equal(
    (await call('admin', 'GET', undefined, base, '?page=-1')).status,
    400
  );
  const failed = await call('admin', 'POST', {
    ...payload,
    requestId: randomUUID(),
    subject: 'FAIL quota fixture',
  }).then((r) => r.json());
  assert.equal(failed.data.status, 'failed');
  console.log(
    'PASS: built Worker authentication, RBAC, CSRF, validation, concurrent idempotency, record privacy, failure persistence. No real emails sent.'
  );
  console.log('Preview ready: ' + base + '/admin/support-emails');
  if (process.argv.includes('--serve')) await new Promise(() => {});
} finally {
  await worker.dispose();
}
