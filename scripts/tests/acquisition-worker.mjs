// Run against the isolated Miniflare acquisition fixture, never production.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const fixture = JSON.parse(
  readFileSync('.artifacts/acquisition-preview-session.json', 'utf8')
);
const { base, fixtures } = fixture;
assert.equal(base, 'http://127.0.0.1:8953');
const admin = fixtures.en.cookies
  .filter((c) => c.value)
  .map((c) => `${c.name}=${c.value}`)
  .join('; ');
const ordinary = fixtures.zh.cookies
  .filter((c) => c.value)
  .map((c) => `${c.name}=${c.value}`)
  .join('; ');
function jar() {
  return new Map();
}
function cookie(j) {
  return [...j].map(([k, v]) => `${k}=${v}`).join('; ');
}
async function send(path, body, j, extra = {}) {
  const response = await fetch(base + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: {
      origin: base,
      'content-type': 'application/json',
      cookie: typeof j === 'string' ? j : cookie(j),
      ...extra,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: 'manual',
  });
  if (j instanceof Map)
    for (const line of response.headers.getSetCookie()) {
      const pair = line.split(';')[0],
        index = pair.indexOf('=');
      if (/Max-Age=0/i.test(line)) j.delete(pair.slice(0, index));
      else j.set(pair.slice(0, index), pair.slice(index + 1));
    }
  return response;
}
async function capture(j, path, referrer = '', utm = {}) {
  const response = await send('/api/acquisition', { path, referrer, utm }, j);
  assert.equal(response.status, 200, await response.clone().text());
  assert.equal(response.headers.get('cache-control'), 'private, no-store');
  assert.deepEqual(await response.json(), {
    code: 0,
    message: 'ok',
    data: { captured: true },
  });
  assert.match(response.headers.get('set-cookie'), /HttpOnly/i);
}
const j = jar();
await capture(
  j,
  '/seedream-5-5-pro?token=private',
  'https://www.google.com/search?q=private'
);
await capture(j, '/zh/pricing', '', {
  source: 'x',
  medium: 'social',
  campaign: '=ACQUISITION_FIXTURE',
  content: 'post-one',
});
await capture(j, '/sign-up', base + '/zh/pricing');
const replay = j.get('seedream_acquisition_v1');
const register = async (j, suffix, ip) => {
  const body = {
    name: 'Acquisition fixture',
    email: `acquisition-${suffix}-${Date.now()}@example.test`,
    password: 'Local-Fixture-Only-1234!',
  };
  let response = await send('/api/auth/sign-up/email', body, j, {
    'cf-connecting-ip': ip,
  });
  if (response.status === 429) {
    await new Promise((resolve) => setTimeout(resolve, 31000));
    response = await send('/api/auth/sign-up/email', body, j, {
      'cf-connecting-ip': ip,
    });
  }
  assert.equal(response.status, 200, await response.clone().text());
  return (await response.json()).user;
};
const user = await register(j, 'primary', '192.0.2.91');
assert.equal(
  j.has('seedream_acquisition_v1'),
  false,
  'Consumed after account creation'
);
const userRow = async (id) => {
  const response = await send(
    '/api/admin/users?userId=' + id,
    undefined,
    admin
  );
  const json = await response.json();
  assert.equal(json.code, 0, JSON.stringify(json));
  return json.data.items[0];
};
const row = await userRow(user.id);
assert.equal(row.acquisition.first.source, 'google');
assert.equal(row.acquisition.first.path, '/seedream-5-5-pro');
assert.equal(row.acquisition.last.source, 'x');
assert.equal(row.acquisition.signupPath, '/sign-up');
assert.equal(row.acquisition.signupMethod, 'email');
assert.ok(!JSON.stringify(row.acquisition).includes('private'));
const loggedInCapture = await send(
  '/api/acquisition',
  { path: '/', utm: { source: 'new-source' } },
  j
);
assert.equal((await loggedInCapture.json()).data.captured, false);
assert.deepEqual((await userRow(user.id)).acquisition, row.acquisition);
const replayJar = jar();
replayJar.set('seedream_acquisition_v1', replay);
const second = await register(replayJar, 'replay', '192.0.2.92');
assert.equal((await userRow(second.id)).acquisition.status, 'reused_cookie');
const filters = new URLSearchParams({
  source: 'x',
  channel: 'social',
  campaign: '=ACQUISITION_FIXTURE',
});
const list = await (
  await send('/api/admin/users?' + filters, undefined, admin)
).json();
assert.equal(list.data.total, 1);
assert.equal(list.data.items[0].id, user.id);
const csv = await (
  await send('/api/admin/users/export?' + filters, undefined, admin)
).text();
assert.ok(csv.includes(user.email));
assert.ok(!csv.includes(second.email));
assert.ok(csv.includes("'=ACQUISITION_FIXTURE"), 'Spreadsheet formula escaped');
const legacy = await (
  await send('/api/admin/users?channel=unrecorded', undefined, admin)
).json();
assert.ok(
  legacy.data.items.some(
    (u) => u.id === 'legacy-acquisition' && u.acquisition === null
  )
);
for (const path of ['/api/admin/users', '/api/admin/users/export']) {
  const denied = await send(path, undefined, ordinary);
  assert.notEqual((await denied.json()).code, 0);
}
const wrongOrigin = await send('/api/acquisition', { path: '/' }, jar(), {
  origin: 'https://evil.example',
});
assert.equal(wrongOrigin.status, 403);
const invalid = await send('/api/acquisition', { path: 7 }, jar());
assert.equal(invalid.status, 400);
const oauth = jar();
await capture(oauth, '/ja/pricing', 'https://chatgpt.com/');
const initiation = await send(
  '/api/auth/sign-in/social',
  { provider: 'google', callbackURL: base + '/' },
  oauth,
  { 'cf-connecting-ip': '192.0.2.95' }
);
assert.equal(initiation.status, 200, await initiation.clone().text());
const authorization = new URL((await initiation.json()).url);
assert.ok(
  oauth.has('seedream_acquisition_v1'),
  'OAuth initiation preserves source cookie'
);
const callback = await send(
  '/api/auth/callback/google?code=local-fixture&state=' +
    encodeURIComponent(authorization.searchParams.get('state')),
  undefined,
  oauth,
  { 'cf-connecting-ip': '192.0.2.95' }
);
assert.equal(callback.status, 302, await callback.clone().text());
assert.ok(
  !new URL(callback.headers.get('location'), base).searchParams.has('error'),
  callback.headers.get('location')
);
assert.equal(oauth.has('seedream_acquisition_v1'), false);
const googleList = await (
  await send(
    '/api/admin/users?search=acquisition-google%40example.test',
    undefined,
    admin
  )
).json();
assert.equal(googleList.data.items[0].acquisition.signupMethod, 'google');
assert.equal(googleList.data.items[0].acquisition.last.source, 'chatgpt');
assert.equal(googleList.data.items[0].acquisition.last.channel, 'ai');
console.log(
  'PASS: isolated Worker actual signup, first/last binding, cookie clearing/replay, privacy, admin filters/export, CSV escaping and RBAC.'
);
