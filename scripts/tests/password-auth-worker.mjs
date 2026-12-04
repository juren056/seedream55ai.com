import assert from 'node:assert/strict';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { Miniflare } from 'miniflare';

import {
  googleFixture,
  verifyGoogleAutoLink,
} from './google-auto-link-fixture.mjs';

const base = 'http://127.0.0.1:8973';
const root = path.resolve(
  process.argv[2] || '.artifacts/password-auth-20261123/output/server'
);
const cfg = JSON.parse(readFileSync(path.join(root, 'wrangler.json'), 'utf8'));
const modules = [
  cfg.main,
  ...readdirSync(root, { recursive: true }).filter(
    (f) => f !== cfg.main && /\.(mjs|js)$/.test(f)
  ),
].map((file) => ({ type: 'ESModule', path: path.join(root, file) }));
const codes = {};
const resets = {};
let sends = 0;
const google = await googleFixture();
const worker = new Miniflare({
  name: 'email-otp-fixture',
  host: '127.0.0.1',
  port: 8973,
  modules,
  modulesRoot: root,
  compatibilityDate: cfg.compatibility_date,
  compatibilityFlags: cfg.compatibility_flags,
  cf: { country: 'HK' },
  d1Databases: { DB: 'email-otp-fixture' },
  r2Buckets: { IMAGE_BUCKET: 'email-otp-fixture' },
  assets: {
    directory: path.resolve(root, cfg.assets.directory),
    binding: 'ASSETS',
    routerConfig: { has_user_worker: true },
  },
  bindings: {
    ...cfg.vars,
    AUTH_URL: base,
    AUTH_SECRET: 'email-otp-local-test-only-secret',
    NODE_ENV: 'production',
  },
  outboundService: async (request) => {
    const googleResponse = await google.outbound(request);
    if (googleResponse) return googleResponse;
    if (request.url !== 'https://api.resend.com/emails')
      return new Response('External services mocked', { status: 503 });
    const body = await request.json();
    const email = Array.isArray(body.to) ? body.to[0] : body.to;
    assert.match(body.from, /support@example.test/);
    if (email === 'quota@example.test') {
      console.log('Quota fixture reached');
      return Response.json(
        { name: 'rate_limit_exceeded', message: 'Fixture quota exceeded' },
        { status: 429 }
      );
    }
    if (body.subject.startsWith('Reset your')) {
      const link = body.text.match(
        /https?:\/\/[^\s]+\/reset-password\/[^\s]+/
      )[0];
      resets[email] = link;
      return Response.json({ id: 'fixture-reset-' + ++sends });
    }
    const code = body.subject.match(/\b\d{6}\b/)?.[0];
    assert(code, 'Verification email has a six-digit code');
    codes[email] = code;
    sends++;
    writeFileSync(
      '.artifacts/password-auth-20261123/fixture-codes.json',
      JSON.stringify(codes)
    );
    return Response.json({ id: 'fixture-mail-' + sends });
  },
});
try {
  const d1 = await worker.getD1Database('DB');
  const files = [
    '.artifacts/email-setup/fixture-schema.sql',
    'drizzle/credit-geo/0000_credit_geo_block.sql',
    'drizzle/acquisition/0000_user_acquisition.sql',
    'drizzle/registration-location/0000_user_registration_location.sql',
    'drizzle/welcome-offer/0000_account_welcome_offer.sql',
    'drizzle/notifications/0000_targeted_user_notifications.sql',
  ];
  for (const filename of files) {
    for (const sql of readFileSync(filename, 'utf8')
      .replaceAll('--> statement-breakpoint', '')
      .split(';')
      .map((s) => s.trim())
      .filter(Boolean)) {
      try {
        await d1.prepare(sql).run();
      } catch (e) {
        if (!String(e).includes('already exists')) throw e;
      }
    }
  }
  const settings = {
    app_url: base,
    resend_api_key: 'fixture-only',
    resend_sender_email: 'Support <support@example.test>',
    google_auth_enabled: 'true',
    google_client_id: 'fixture-google',
    google_client_secret: 'fixture-google-secret',
    google_one_tap_enabled: 'true',
    registration_reward_credits: '100',
    google_verification_reward_credits: '50',
    registration_reward_valid_days: '30',
  };
  for (const [k, v] of Object.entries(settings))
    await d1
      .prepare('INSERT INTO config(name,value) VALUES (?,?)')
      .bind(k, v)
      .run();
  const now = Date.now();
  for (const id of [
    'existing',
    'blocked',
    'expired',
    'historical',
    'desktop',
    'mobile',
  ]) {
    await d1
      .prepare(
        'INSERT INTO user(id,name,email,email_verified,created_at,updated_at) VALUES (?,?,?,1,?,?)'
      )
      .bind(id, id, id + '@example.test', now - 86400000, now)
      .run();
  }
  await d1
    .prepare(
      "INSERT INTO account(id,account_id,provider_id,user_id,created_at,updated_at) VALUES ('google-existing','google-existing','google','existing',?,?)"
    )
    .bind(now, now)
    .run();
  await d1
    .prepare(
      "INSERT INTO user_account_state(user_id,status,reason_code,reason) VALUES ('blocked','banned','policy','Fixture')"
    )
    .run();
  await worker.ready;
  const publicConfig = await fetch(base + '/api/config/public').then((r) =>
    r.json()
  );
  assert.equal(publicConfig.data.email_otp_sign_in_enabled, 'true');
  assert.equal(publicConfig.data.google_auth_enabled, 'true');
  assert.equal(publicConfig.data.google_one_tap_enabled, 'true');
  assert.equal(publicConfig.data.password_reset_enabled, 'true');
  assert.equal(publicConfig.data.google_verification_reward_credits, '0');
  assert.equal(publicConfig.data.registration_reward_credits, '100');
  assert(!JSON.stringify(publicConfig).includes('fixture-only'));
  let ip = 10;
  function client(country = 'HK') {
    const address = '192.0.2.' + ip++;
    const jar = new Map();
    return async (route, body) => {
      const response = await worker.dispatchFetch(base + '/api/auth/' + route, {
        cf: { country },
        method: body ? 'POST' : 'GET',
        redirect: 'manual',
        headers: {
          origin: base,
          'content-type': 'application/json',
          'cf-ipcountry': country,
          'cf-connecting-ip': address,
          'x-forwarded-for': address,
          cookie: [...jar].map(([k, v]) => k + '=' + v).join('; '),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      for (const line of response.headers.getSetCookie()) {
        const pair = line.split(';')[0],
          eq = pair.indexOf('=');
        jar.set(pair.slice(0, eq), pair.slice(eq + 1));
      }
      return response;
    };
  }
  async function send(call, email) {
    const r = await call('email-otp/send-verification-otp', {
      email,
      type: 'sign-in',
    });
    assert.equal(r.status, 200, await r.clone().text());
    return codes[email];
  }
  const existing = client();
  const existingCode = await send(existing, 'existing@example.test');
  const storedCode = await d1
    .prepare(
      "SELECT value,expires_at FROM verification WHERE identifier LIKE '%existing@example.test%'"
    )
    .first();
  assert(
    storedCode && !storedCode.value.includes(existingCode),
    'OTP is hashed at rest'
  );
  assert(
    storedCode.expires_at > Date.now() + 9 * 60000 &&
      storedCode.expires_at <= Date.now() + 10 * 60000
  );
  const limited = await existing('email-otp/send-verification-otp', {
    email: 'existing@example.test',
    type: 'sign-in',
  });
  assert.equal(limited.status, 429, 'Immediate resend remains limited');
  const incorrect = existingCode === '000000' ? '000001' : '000000';
  assert.notEqual(
    (
      await existing('sign-in/email-otp', {
        email: 'existing@example.test',
        otp: incorrect,
      })
    ).status,
    200
  );
  const success = await existing('sign-in/email-otp', {
    email: 'existing@example.test',
    otp: existingCode,
  });
  assert.equal(success.status, 200, await success.clone().text());
  assert.equal(
    (await success.json()).user.id,
    'existing',
    'Same Google account, no duplicate user'
  );
  assert.equal(
    (await (await existing('get-session')).json()).user.id,
    'existing'
  );
  assert.notEqual(
    (
      await client()('sign-in/email-otp', {
        email: 'existing@example.test',
        otp: existingCode,
      })
    ).status,
    200,
    'OTP cannot be reused'
  );
  assert.equal(
    (
      await d1
        .prepare("SELECT count(*) n FROM credit WHERE user_id='existing'")
        .first()
    ).n,
    0,
    'No retroactive signup or Google reward'
  );
  assert.equal(
    (
      await d1
        .prepare(
          "SELECT count(*) n FROM account WHERE user_id='existing' AND provider_id='google'"
        )
        .first()
    ).n,
    1
  );
  for (const [email, country, amount] of [
    ['new-hk@example.test', 'HK', 100],
    ['new-in@example.test', 'IN', 0],
  ]) {
    const call = client(country),
      code = await send(call, email);
    const r = await call('sign-in/email-otp', {
      email,
      otp: code,
      name: 'OTP fixture',
    });
    assert.equal(r.status, 200, await r.clone().text());
    const uid = (await r.json()).user.id;
    const grants = await d1
      .prepare(
        'SELECT credits,transaction_no,expires_at,created_at FROM credit WHERE user_id=?'
      )
      .bind(uid)
      .all();
    assert.equal(
      grants.results.reduce((sum, g) => sum + g.credits, 0),
      amount
    );
    if (amount) {
      assert.equal(grants.results.length, 1);
      assert.equal(grants.results[0].transaction_no, 'signup-v2:' + uid);
      assert(
        Math.abs(
          grants.results[0].expires_at -
            grants.results[0].created_at -
            30 * 86400000
        ) < 60000
      );
    }
    assert(
      !grants.results.some((g) =>
        g.transaction_no.startsWith('google-verification-v2:')
      ),
      'Email OTP never awards Google bonus'
    );
    await call('get-session');
    assert.equal(
      (
        await d1
          .prepare('SELECT count(*) n FROM credit WHERE user_id=?')
          .bind(uid)
          .first()
      ).n,
      amount ? 1 : 0
    );
  }
  const blocked = client(),
    blockedCode = await send(blocked, 'blocked@example.test');
  const denied = await blocked('sign-in/email-otp', {
    email: 'blocked@example.test',
    otp: blockedCode,
  });
  assert.equal(denied.status, 403);
  assert.equal((await denied.json()).code, 'ACCOUNT_RESTRICTED');
  assert.equal(
    (
      await d1
        .prepare("SELECT count(*) n FROM session WHERE user_id='blocked'")
        .first()
    ).n,
    0
  );
  const expired = client(),
    expiredCode = await send(expired, 'expired@example.test');
  await d1
    .prepare(
      "UPDATE verification SET expires_at=? WHERE identifier LIKE '%expired@example.test%'"
    )
    .bind(Date.now() - 1000)
    .run();
  assert.notEqual(
    (
      await expired('sign-in/email-otp', {
        email: 'expired@example.test',
        otp: expiredCode,
      })
    ).status,
    200
  );
  const quota = await client()('email-otp/send-verification-otp', {
    email: 'quota@example.test',
    type: 'sign-in',
  });
  if (!process.argv.includes('--ui-only'))
    assert.equal(
      quota.status,
      503,
      'Quota error cannot appear as a successful send'
    );

  const password = 'Fixture-Password-2026!';
  for (const [email, country, expected] of [
    ['password-hk@example.test', 'HK', 100],
    ['password-in@example.test', 'IN', 0],
  ]) {
    const signup = client(country);
    const created = await signup('sign-up/email', {
      email,
      password,
      name: 'Password fixture',
      emailVerified: true,
    });
    assert.equal(created.status, 200, await created.clone().text());
    const uid = (await created.json()).user.id;
    assert.equal(
      await (await signup('get-session')).json(),
      null,
      'No session before verification'
    );
    assert.equal(
      (
        await d1
          .prepare('SELECT email_verified v FROM user WHERE id=?')
          .bind(uid)
          .first()
      ).v,
      0,
      'Client cannot spoof verification'
    );
    assert.equal(
      (
        await d1
          .prepare('SELECT count(*) n FROM credit WHERE user_id=?')
          .bind(uid)
          .first()
      ).n,
      0,
      'No early reward'
    );
    const rejected = await client(country)('sign-in/email', {
      email,
      password,
    });
    assert.equal(rejected.status, 403, await rejected.clone().text());
    assert.equal((await rejected.json()).code, 'EMAIL_NOT_VERIFIED');
    // Password sign-in can trigger the library verification sender; use its code if present.
    if (!codes[email]) {
      const sent = await signup('email-otp/send-verification-otp', {
        email,
        type: 'email-verification',
      });
      assert.equal(sent.status, 200, await sent.clone().text());
    }
    const verified = await signup('email-otp/verify-email', {
      email,
      otp: codes[email],
    });
    assert.equal(verified.status, 200, await verified.clone().text());
    assert.equal(
      (await (await signup('get-session')).json()).user.id,
      uid,
      'Verification logs user in'
    );
    const credits = await d1
      .prepare('SELECT credits FROM credit WHERE user_id=?')
      .bind(uid)
      .all();
    assert.equal(
      credits.results.reduce((n, r) => n + r.credits, 0),
      expected
    );
    const mailCount = sends;
    const login = await client(country)('sign-in/email', { email, password });
    assert.equal(login.status, 200, await login.clone().text());
    assert.equal(sends, mailCount, 'Verified password login never sends OTP');
    assert.notEqual(
      (
        await client(country)('sign-in/email', {
          email,
          password: 'incorrect-password',
        })
      ).status,
      200
    );
    const again = await client(country)('email-otp/verify-email', {
      email,
      otp: codes[email],
    });
    assert.notEqual(again.status, 200, 'Verification code cannot be reused');
    assert.equal(
      (
        await d1
          .prepare('SELECT count(*) n FROM credit WHERE user_id=?')
          .bind(uid)
          .first()
      ).n,
      expected ? 1 : 0
    );
  }
  // Legacy password accounts retain login access without inventing email proof.
  const cutoff = Date.parse('2026-11-23T12:27:16.701Z');
  const { password: credentialHash } = await d1
    .prepare(
      "SELECT a.password FROM account a JOIN user u ON u.id=a.user_id WHERE u.email='password-hk@example.test' AND a.provider_id='credential'"
    )
    .first();
  for (const [id, createdAt, enrolled, banned, expectedStatus] of [
    ['legacy-unverified', cutoff - 86400000, false, false, 200],
    ['legacy-browser', cutoff - 86400000, false, false, 200],
    ['legacy-banned', cutoff - 86400000, false, true, 403],
    ['recent-unverified', cutoff + 1, false, false, 403],
    ['enrolled-unverified', cutoff - 86400000, true, false, 403],
  ]) {
    await d1
      .prepare(
        'INSERT INTO user(id,name,email,email_verified,created_at,updated_at) VALUES (?,?,?,0,?,?)'
      )
      .bind(id, id, id + '@example.test', createdAt, now)
      .run();
    await d1
      .prepare(
        "INSERT INTO account(id,account_id,provider_id,user_id,password,created_at,updated_at) VALUES (?,?,'credential',?,?,?,?)"
      )
      .bind(id, id, id, credentialHash, createdAt, now)
      .run();
    if (enrolled)
      await d1
        .prepare(
          'INSERT INTO verification(id,identifier,value,expires_at,created_at,updated_at) VALUES (?,?,?,?,?,?)'
        )
        .bind(
          'signup-pending:' + id,
          'signup-reward-pending:' + id,
          id,
          Date.parse('2100-01-01'),
          now,
          now
        )
        .run();
    if (banned)
      await d1
        .prepare(
          "INSERT INTO user_account_state(user_id,status,reason_code,reason) VALUES (?,'banned','policy','Fixture')"
        )
        .bind(id)
        .run();
    const beforeSends = sends;
    const legacyClient = client();
    const result = await legacyClient('sign-in/email', {
      email: id + '@example.test',
      password,
    });
    assert.equal(result.status, expectedStatus, await result.clone().text());
    if (expectedStatus === 200) {
      assert.equal(
        (await (await legacyClient('get-session')).json()).user.id,
        id
      );
      assert.equal((await result.json()).user.emailVerified, false);
    } else {
      assert.equal(
        (await result.json()).code,
        banned ? 'ACCOUNT_RESTRICTED' : 'EMAIL_NOT_VERIFIED'
      );
      assert.equal(await (await legacyClient('get-session')).json(), null);
    }
    assert.equal(sends, beforeSends, 'No automatic email for password login');
    assert.equal(
      (
        await d1
          .prepare('SELECT email_verified v FROM user WHERE id=?')
          .bind(id)
          .first()
      ).v,
      0
    );
    assert.equal(
      (
        await d1
          .prepare('SELECT count(*) n FROM credit WHERE user_id=?')
          .bind(id)
          .first()
      ).n,
      0,
      'No reward backfill'
    );
    assert.equal(
      (
        await client()('sign-in/email', {
          email: id + '@example.test',
          password: 'wrong-password',
        })
      ).status,
      401
    );
  }
  console.log(
    'PASS: historical unverified passwords, no email/reward/verification mutation, wrong passwords and bans denied; new or enrolled accounts still require verification.'
  );
  // Existing Google-only account can set a password through proof of mailbox ownership.
  for (const email of [
    'existing@example.test',
    'password-hk@example.test',
    'blocked@example.test',
  ]) {
    const c = client();
    const reset = await c('request-password-reset', {
      email,
      redirectTo: base + '/reset-password',
    });
    assert.equal(reset.status, 200, await reset.clone().text());
    assert(resets[email], 'Password email sent');
    const token = new URL(resets[email]).pathname.split('/').pop();
    const changed = await c('reset-password', {
      token,
      newPassword: 'Updated-Password-2026!',
    });
    assert.equal(changed.status, 200, await changed.clone().text());
    assert.equal(
      (
        await client()('sign-in/email', {
          email,
          password: 'Updated-Password-2026!',
        })
      ).status,
      email === 'blocked@example.test' ? 403 : 200
    );
    assert.notEqual(
      (await c('reset-password', { token, newPassword: password })).status,
      200,
      'Reset token single use'
    );
    if (email === 'existing@example.test')
      assert.equal(
        (
          await d1
            .prepare("SELECT count(*) n FROM credit WHERE user_id='existing'")
            .first()
        ).n,
        0,
        'Setting password never backfills rewards'
      );
    else
      assert.notEqual(
        (await client()('sign-in/email', { email, password })).status,
        200,
        'Old password invalid'
      );
  }
  await d1
    .prepare(
      'INSERT INTO user(id,name,email,email_verified,created_at,updated_at) VALUES (?,?,?,1,?,?)'
    )
    .bind('quota', 'Quota', 'quota@example.test', now, now)
    .run();
  const resetQuota = await client()('request-password-reset', {
    email: 'quota@example.test',
    redirectTo: base + '/reset-password',
  });
  // Nonexistent emails intentionally get the same response and send no mail.
  assert.equal(
    resetQuota.status,
    503,
    'Reset mail failure cannot report success'
  );
  assert.equal(
    (
      await client()('reset-password', {
        token: 'not-a-real-token',
        newPassword: password,
      })
    ).status,
    400
  );
  assert.equal(
    (
      await client()('request-password-reset', {
        email: 'not-registered@example.test',
        redirectTo: base + '/reset-password',
      })
    ).status,
    200,
    'No email enumeration'
  );
  console.log(
    'PASS: password signup, no unverified session/reward, verified auto-login, password login without OTP, India restriction, wrong/reused codes, existing Google first password, reset/change and one-use tokens.'
  );
  console.log(
    (process.argv.includes('--ui-only')
      ? 'UI fixture only; delivery regression requires rebuilt server. '
      : 'PASS: ') +
      'OTP configuration, real Worker send/login/session, wrong/reused/expired code, cooldown, existing Google identity, no old-account reward, 100-credit signup/30-day validity, no Google bonus, India restriction, banned-account block, provider quota failure. All emails mocked.'
  );
  await verifyGoogleAutoLink({ d1, client, codes, google, base });
  console.log('Browser fixture ready: ' + base + '/zh/sign-in');
  if (process.argv.includes('--serve')) {
    const pending = client();
    assert.equal(
      (
        await pending('sign-up/email', {
          email: 'ui-pending@example.test',
          password: 'Fixture-Password-2026!',
          name: 'UI verification fixture',
        })
      ).status,
      200
    );
    assert.equal(
      (
        await pending('email-otp/send-verification-otp', {
          email: 'ui-pending@example.test',
          type: 'email-verification',
        })
      ).status,
      200
    );
    await new Promise(() => {});
  }
} finally {
  await worker.dispose();
}
