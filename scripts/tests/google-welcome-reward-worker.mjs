import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { Miniflare } from 'miniflare';

const base = 'http://127.0.0.1:8955';
let googleEmail = 'google-welcome@example.test';
const root = path.resolve(
  process.argv[2] || '.artifacts/registration-location-output/server'
);
const config = JSON.parse(
  readFileSync(path.join(root, 'wrangler.json'), 'utf8')
);
const modules = [
  config.main,
  ...readdirSync(root, { recursive: true }).filter(
    (file) => file !== config.main && /\.(mjs|js)$/.test(file)
  ),
].map((file) => ({ type: 'ESModule', path: path.join(root, file) }));
const signingSecret = 'local-fixture-webhook-secret';
const checkouts = new Map();
const fixtureImage =
  '/images/seedream55/scenes/preview-photo-figurine-20261026-640.webp';
const falPath = '/bytedance/seedream/v5.5/text-to-image';
const falOutput = 'https://fal.media/files/image-pack-fixture.png';
const fixturePng = readFileSync('public/images/seedream55/launch-v2/alpha.png');
const worker = new Miniflare({
  cf: { country: process.env.GEO_TEST_COUNTRY || 'IN' },
  name: 'credit-geo-test',
  host: '127.0.0.1',
  port: 8955,
  modules,
  modulesRoot: root,
  compatibilityDate: config.compatibility_date,
  compatibilityFlags: config.compatibility_flags,
  d1Databases: { DB: 'image-pack-browser-test' },
  r2Buckets: { IMAGE_BUCKET: 'image-pack-browser-test' },
  assets: {
    directory: path.resolve(root, config.assets.directory),
    binding: 'ASSETS',
    routerConfig: { has_user_worker: true },
  },
  bindings: {
    ...config.vars,
    AUTH_URL: base,
    AUTH_SECRET: 'image-pack-local-fixture-only-auth',
    NODE_ENV: 'production',
  },
  outboundService: async (request) => {
    const url = new URL(request.url);
    if (url.origin === 'https://oauth2.googleapis.com') {
      const encode = (value) =>
        Buffer.from(JSON.stringify(value)).toString('base64url');
      const token =
        encode({ alg: 'none' }) +
        '.' +
        encode({
          sub: 'acquisition-google-fixture',
          email: googleEmail,
          name: 'Google fixture',
          email_verified: true,
          aud: 'local-google-fixture',
          iss: 'https://accounts.google.com',
          exp: Math.floor(Date.now() / 1000) + 3600,
        }) +
        '.fixture';
      return Response.json({
        access_token: 'local-fixture-access',
        token_type: 'Bearer',
        expires_in: 3600,
        id_token: token,
      });
    }
    if (url.origin === 'https://queue.fal.run') {
      if (url.pathname === falPath && request.method === 'POST') {
        const input = await request.json();
        assert.equal(input.image_size, 'auto_1K');
        assert.equal(input.num_images, 1);
        assert.notEqual(input.enable_safety_checker, false);
        assert.equal(input.image_urls, undefined);
        const id = input.prompt.includes('cardboard')
          ? 'fixture-failed'
          : 'fixture-completed';
        const response_url =
          'https://queue.fal.run' + falPath + '/requests/' + id;
        return Response.json({
          request_id: id,
          response_url,
          status_url: response_url + '/status',
        });
      }
      if (url.pathname.endsWith('/fixture-completed/status'))
        return Response.json({ status: 'COMPLETED' });
      if (url.pathname.endsWith('/fixture-completed'))
        return Response.json({
          images: [{ url: falOutput, width: 1024, height: 1024 }],
        });
      if (url.pathname.endsWith('/fixture-failed/status'))
        return Response.json({ status: 'FAILED' });
      if (url.pathname.endsWith('/fixture-failed'))
        return Response.json(
          { detail: 'Fixture generation failed' },
          { status: 422 }
        );
    }
    if (url.toString() === falOutput)
      return new Response(fixturePng, {
        headers: { 'Content-Type': 'image/png' },
      });
    if (url.origin !== 'https://api.stripe.com')
      return new Response('External network disabled', { status: 503 });
    if (url.pathname === '/v1/checkout/sessions' && request.method === 'POST') {
      const fields = new URLSearchParams(await request.text());
      assert.equal(fields.get('line_items[0][price_data][unit_amount]'), '99');
      assert.equal(fields.get('line_items[0][price_data][currency]'), 'usd');
      assert.equal(fields.get('mode'), 'payment');
      assert.equal(fields.get('payment_method_types[0]'), 'card');
      assert.equal(fields.get('allow_promotion_codes'), null);
      assert.equal(fields.get('adaptive_pricing[enabled]'), 'false');
      const orderNo = fields.get('metadata[order_no]');
      assert.equal(request.headers.get('idempotency-key'), orderNo);
      const id = 'cs_fixture_' + orderNo;
      const checkout = {
        id,
        object: 'checkout.session',
        url: base + '/__fake_checkout?order=' + orderNo,
        mode: 'payment',
        status: 'open',
        payment_status: 'unpaid',
        amount_total: 99,
        currency: 'usd',
        payment_intent: 'pi_fixture_' + orderNo,
        expires_at: Number(fields.get('expires_at')),
        metadata: {
          order_no: orderNo,
          product_id: fields.get('metadata[product_id]'),
          user_id: fields.get('metadata[user_id]'),
        },
      };
      checkouts.set(id, { checkout, returnUrl: fields.get('success_url') });
      writeFileSync(
        '.artifacts/image-pack-preview-checkout.json',
        JSON.stringify(checkouts.get(id))
      );
      return Response.json(checkout);
    }
    const entry = checkouts.get(url.pathname.split('/').at(-1));
    if (entry)
      return Response.json({
        ...entry.checkout,
        status: 'complete',
        payment_status: 'paid',
      });
    return new Response('Unexpected Stripe request', { status: 500 });
  },
});
try {
  const d1 = await worker.getD1Database('DB');
  for (const file of readdirSync('drizzle/d1')
    .filter((name) => name.endsWith('.sql'))
    .sort()) {
    await d1.batch(
      readFileSync(path.join('drizzle/d1', file), 'utf8')
        .split('--> statement-breakpoint')
        .map((sql) => sql.trim())
        .filter(Boolean)
        .map((sql) => d1.prepare(sql))
    );
  }
  await d1
    .prepare(
      readFileSync(
        'drizzle/welcome-offer/0000_account_welcome_offer.sql',
        'utf8'
      )
    )
    .run();
  await d1.batch(
    readFileSync(
      'drizzle/notifications/0000_targeted_user_notifications.sql',
      'utf8'
    )
      .split('--> statement-breakpoint')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => d1.prepare(s))
  );
  await d1.batch(
    readFileSync('drizzle/acquisition/0000_user_acquisition.sql', 'utf8')
      .split('--> statement-breakpoint')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => d1.prepare(s))
  );
  await d1.batch(
    readFileSync('drizzle/credit-geo/0000_credit_geo_block.sql', 'utf8')
      .split('--> statement-breakpoint')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => d1.prepare(s))
  );
  await d1
    .prepare(
      readFileSync(
        'drizzle/registration-location/0000_user_registration_location.sql',
        'utf8'
      )
    )
    .run();
  const settings = {
    google_auth_enabled: 'true',
    google_client_id: 'local-google-fixture',
    google_client_secret: 'local-google-secret',
    app_url: base,
    email_auth_enabled: 'true',
    email_verification_enabled: 'false',
    generation_feedback_enabled: 'true',
    initial_credits_enabled: 'true',
    initial_credits_amount: '12',
    initial_credits_valid_days: '30',
    stripe_enabled: 'true',
    stripe_secret_key: 'local-stripe-fixture-only',
    stripe_signing_secret: signingSecret,
    creative_paid_models_enabled: 'true',
    creative_enabled_model_ids: 'seedream-5.5',
    fal_api_key: 'local-fal-fixture-only',
  };
  await d1.batch(
    Object.entries(settings).map(([key, value]) =>
      d1.prepare('INSERT INTO config(name,value) VALUES (?,?)').bind(key, value)
    )
  );
  await worker.ready;
  const fixtures = {};
  const accountTypes = ['en'];
  for (const [index, locale] of accountTypes.entries()) {
    const register = () =>
      fetch(base + '/api/auth/sign-up/email', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: base,
          'cf-ipcountry': process.env.GEO_TEST_COUNTRY || 'IN',
          'cf-connecting-ip': '192.0.2.' + (index + 10),
        },
        body: JSON.stringify({
          country: 'JP',
          ipAddress: '203.0.113.99',
          name: 'Image Pack Fixture',
          email: 'fixture-' + locale + '@example.test',
          password: 'Local-Fixture-Only-1234!',
        }),
      });
    let request = await register();
    if (request.status === 429) {
      await new Promise((resolve) =>
        setTimeout(resolve, process.env.IMAGE_PACK_ENTRIES ? 61_000 : 31_000)
      );
      request = await register();
    }
    assert.equal(request.status, 200, await request.clone().text());
    const cookies = request.headers.getSetCookie().map((line) => {
      const pair = line.split(';')[0],
        index = pair.indexOf('=');
      return {
        name: pair.slice(0, index),
        value: pair.slice(index + 1),
        url: base,
      };
    });
    const { user } = await request.json();
    const insert = d1.prepare(`
      INSERT INTO ai_task (id,user_id,media_type,provider,model,prompt,status,created_at,updated_at,task_result,cost_credits)
      VALUES (?,?,'image','fal','bytedance/seedream/v5.5/text-to-image','Fixture','success',?,?,?,12)
    `);
    const first = 'fixture-first-' + locale;
    const later = 'fixture-later-' + locale;
    const now = Date.now();
    const result = JSON.stringify({
      images: [{ imageUrl: 'https://seedream55ai.com' + fixtureImage }],
    });
    if (locale !== 'locked') {
      await d1.batch([
        insert.bind(first, user.id, now - 1000, now - 900, result),
        insert.bind(later, user.id, now - 800, now - 500, result),
      ]);
    }
    if (locale === 'low' || locale === 'max') {
      const product = 'seedream-55-first-image-pack';
      await d1
        .prepare('UPDATE ai_task SET scene=? WHERE id=?')
        .bind('seedream_55_image_pack', later)
        .run();
      const orderCount = locale === 'max' ? 3 : 1;
      for (let index = 1; index <= orderCount; index++) {
        const number = 'fixture-order-' + locale + '-' + index;
        await d1
          .prepare(
            `
          INSERT INTO "order" (id,order_no,user_id,status,amount,currency,product_id,payment_type,payment_provider,
            checkout_info,credits_amount,paid_at,created_at,updated_at)
          VALUES (?,?,?,'paid',99,'usd',?,'one-time','stripe','{}',120,?,?,?)
        `
          )
          .bind(number, number, user.id, product, now, now, now)
          .run();
        await d1
          .prepare(
            `
          INSERT INTO credit (id,user_id,order_no,transaction_no,transaction_type,transaction_scene,credits,remaining_credits,status,created_at,updated_at)
          VALUES (?,?,?,?,'grant','seedream_55_image_pack',120,?,'active',?,?)
        `
          )
          .bind(
            'fixture-credit-' + number,
            user.id,
            number,
            number,
            locale === 'low' ? 12 : 0,
            now,
            now
          )
          .run();
      }
    }
    fixtures[locale] = { cookies, userId: user.id, first, later };
  }
  await d1.batch([
    d1.prepare(
      "INSERT INTO role(id,name,title,status) VALUES ('notice-admin','super_admin','Fixture admin','active')"
    ),
    d1.prepare(
      "INSERT INTO permission(id,code,resource,action,title) VALUES ('notice-all','*','all','all','All fixture permissions')"
    ),
    d1.prepare(
      "INSERT INTO role_permission(id,role_id,permission_id) VALUES ('notice-role-permission','notice-admin','notice-all')"
    ),
    d1
      .prepare(
        "INSERT INTO user_role(id,user_id,role_id) VALUES ('notice-user-role',?,'notice-admin')"
      )
      .bind(fixtures.en.userId),
  ]);
  await d1
    .prepare(
      "INSERT INTO user(id,name,email,email_verified,created_at,updated_at) VALUES ('legacy-acquisition','Legacy fixture','legacy-acquisition@example.test',1,?,?)"
    )
    .bind(Date.now(), Date.now())
    .run();
  const uid = fixtures.en.userId;
  const geo = await d1
    .prepare('SELECT count(*) AS n FROM credit_geo_block WHERE user_id=?')
    .bind(uid)
    .first();
  // Email fixture is unverified; simulate verification using the real auth session update path later.
  await d1
    .prepare('UPDATE user SET email_verified=1 WHERE id=?')
    .bind(uid)
    .run();
  const login = await fetch(base + '/api/auth/sign-in/email', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: base,
      'cf-ipcountry': process.env.GEO_TEST_COUNTRY || 'IN',
    },
    body: JSON.stringify({
      email: 'fixture-en@example.test',
      password: 'Local-Fixture-Only-1234!',
    }),
  });
  assert.equal(login.status, 200, await login.clone().text());
  const credits = await d1
    .prepare(
      "SELECT coalesce(sum(credits),0) AS n FROM credit WHERE user_id=? AND transaction_scene='signup'"
    )
    .bind(uid)
    .first();
  const india = process.env.GEO_TEST_COUNTRY !== 'US';
  assert.equal(Number(geo.n), india ? 1 : 0, 'Persisted country block');
  assert.equal(Number(credits.n), india ? 0 : 12, 'Real session welcome grant');
  const cookie = fixtures.en.cookies
    .filter((c) => c.value)
    .map((c) => c.name + '=' + c.value)
    .join('; ');
  const gift = await fetch(base + '/api/admin/users/credits', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: base,
      cookie,
      'cf-ipcountry': process.env.GEO_TEST_COUNTRY,
    },
    body: JSON.stringify({ userId: uid, action: 'grant', credits: 3 }),
  });
  const giftBody = await gift.json();
  assert.equal(
    giftBody.code,
    india ? -1 : 0,
    'Admin gift recipient restriction'
  );
  if (india) assert.match(giftBody.message, /Free credits/);
  const challenge = await fetch(base + '/api/welcome-trial', {
    headers: { cookie, 'cf-ipcountry': process.env.GEO_TEST_COUNTRY },
  });
  assert.equal((await challenge.json()).data.needsChallenge, false);
  for (const auth of [false, true]) {
    const response = await fetch(base + '/api/reward-visibility', {
      headers: {
        ...(auth ? { cookie } : {}),
        'cf-ipcountry': process.env.GEO_TEST_COUNTRY,
      },
    });
    assert.match(response.headers.get('cache-control'), /no-store/);
    assert.deepEqual((await response.json()).data, { showRewards: !india });
  }
  const checkin = await fetch(base + '/api/check-in', {
    headers: { cookie, 'cf-ipcountry': process.env.GEO_TEST_COUNTRY },
  }).then((r) => r.json());
  if (india) assert.deepEqual(checkin.data, { available: false });
  else assert.ok(checkin.data.nextReward > 0);
  const feedback = await fetch(
    base + '/api/generation-feedback?taskId=' + fixtures.en.first,
    { headers: { cookie, 'cf-ipcountry': process.env.GEO_TEST_COUNTRY } }
  ).then((r) => r.json());
  assert.equal(
    feedback.data.firstSuccessfulImage,
    true,
    'Paid mini pack first-image detection preserved'
  );
  if (india) {
    assert.equal(feedback.data.eligible, false);
    assert.equal(feedback.data.rewardCredits, undefined);
  } else assert.ok(feedback.data.rewardCredits > 0);
  const impression = await fetch(base + '/api/generation-feedback', {
    method: 'POST',
    headers: {
      cookie,
      origin: base,
      'content-type': 'application/json',
      'cf-ipcountry': process.env.GEO_TEST_COUNTRY,
    },
    body: JSON.stringify({ action: 'impression', taskId: fixtures.en.first }),
  }).then((r) => r.json());
  assert.equal(impression.code, india ? -1 : 0);
  writeFileSync(
    '.artifacts/credit-geo-ui-session.json',
    JSON.stringify(fixtures.en)
  );
  const location = await d1
    .prepare(
      'SELECT country_code,ip_address FROM user_registration_location WHERE user_id=?'
    )
    .bind(uid)
    .first();
  assert.equal(location.country_code, process.env.GEO_TEST_COUNTRY);
  assert.equal(location.ip_address, '192.0.2.10');
  const adminHeaders = { cookie, 'cf-ipcountry': process.env.GEO_TEST_COUNTRY };
  const users = await fetch(base + '/api/admin/users?userId=' + uid, {
    headers: adminHeaders,
  }).then((r) => r.json());
  assert.equal(
    users.data.items[0].registrationCountry,
    process.env.GEO_TEST_COUNTRY
  );
  assert.equal(users.data.items[0].registrationIp, '192.0.2.10');
  const generations = await fetch(base + '/api/admin/generations', {
    headers: adminHeaders,
  }).then((r) => r.json());
  assert.equal(
    generations.data.items[0].registrationCountry,
    process.env.GEO_TEST_COUNTRY
  );
  assert.equal('registrationIp' in generations.data.items[0], false);
  for (const route of ['/api/admin/users', '/api/admin/generations']) {
    const denied = await fetch(base + route).then((r) => r.json());
    assert.equal(
      denied.code,
      -1,
      'Admin network information requires authentication'
    );
  }
  await d1.prepare("DELETE FROM user_role WHERE id='notice-user-role'").run();
  for (const route of ['/api/admin/users', '/api/admin/generations']) {
    const denied = await fetch(base + route, { headers: adminHeaders }).then(
      (r) => r.json()
    );
    assert.equal(
      denied.code,
      -1,
      'Authenticated non-admin must not read registration metadata'
    );
  }
  await d1
    .prepare(
      "INSERT INTO user_role(id,user_id,role_id) VALUES ('notice-user-role',?,'notice-admin')"
    )
    .bind(uid)
    .run();
  const sessionResponse = await fetch(base + '/api/auth/get-session', {
    headers: adminHeaders,
  }).then((r) => r.json());
  assert.equal(
    JSON.stringify(sessionResponse).includes('192.0.2.10'),
    false,
    'Signup IP must not leak into public session'
  );
  const methods = async () =>
    fetch(base + '/api/user/login-methods', { headers: { cookie } }).then((r) =>
      r.json()
    );
  assert.equal((await fetch(base + '/api/user/login-methods')).status, 401);
  assert.equal(
    (await methods()).data.googleLinkPending,
    true,
    'Password account needs linking'
  );
  await d1
    .prepare(
      "INSERT INTO account(id,account_id,provider_id,user_id,created_at,updated_at) VALUES ('google-link-fixture','google-fixture','google',?,?,?)"
    )
    .bind(uid, Date.now(), Date.now())
    .run();
  assert.equal(
    (await methods()).data.googleLinkPending,
    false,
    'Linked account clears persistent reminder'
  );
  await d1.prepare("DELETE FROM account WHERE id='google-link-fixture'").run();
  assert.equal(
    (await methods()).data.googleLinkPending,
    true,
    'Unlinked account remains eligible'
  );

  const existingReward = (await methods()).data.welcomeReward;
  assert.equal(existingReward.status, india ? 'unavailable' : 'claimed');
  const googleJar = new Map();
  async function googleSend(path, body) {
    const r = await fetch(base + path, {
      method: body ? 'POST' : 'GET',
      redirect: 'manual',
      headers: {
        origin: base,
        'content-type': 'application/json',
        'cf-ipcountry': process.env.GEO_TEST_COUNTRY,
        'cf-connecting-ip': '192.0.2.89',
        cookie: [...googleJar].map(([k, v]) => k + '=' + v).join('; '),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    for (const line of r.headers.getSetCookie()) {
      const pair = line.split(';')[0],
        i = pair.indexOf('=');
      googleJar.set(pair.slice(0, i), pair.slice(i + 1));
    }
    return r;
  }
  const registered = await googleSend('/api/auth/sign-up/email', {
    name: 'Google reward fixture',
    email: googleEmail,
    password: 'Local-Fixture-Only-1234!',
  });
  assert.equal(registered.status, 200, await registered.clone().text());
  const googleUser = (await registered.json()).user;
  const before = (await (await googleSend('/api/user/login-methods')).json())
    .data;
  assert.equal(
    before.welcomeReward.status,
    india ? 'unavailable' : 'available'
  );
  assert.equal(
    Number(
      (
        await d1
          .prepare(
            "SELECT count(*) AS n FROM credit WHERE user_id=? AND transaction_scene='signup'"
          )
          .bind(googleUser.id)
          .first()
      ).n
    ),
    0
  );
  const forged = await googleSend('/api/auth/link-social', {
    provider: 'google',
    callbackURL: base + '/',
    idToken: {
      token: 'eyJhbGciOiJub25lIn0.eyJlbWFpbF92ZXJpZmllZCI6dHJ1ZX0.fake',
    },
  });
  assert.notEqual(
    forged.status,
    200,
    'Client token must be verified by Google provider before account hooks'
  );
  assert.equal(
    Number(
      (
        await d1
          .prepare('SELECT email_verified AS verified FROM user WHERE id=?')
          .bind(googleUser.id)
          .first()
      ).verified
    ),
    0
  );
  async function completeLink() {
    const start = await googleSend('/api/auth/link-social', {
      provider: 'google',
      callbackURL: base + '/settings/profile?connect=google',
    });
    assert.equal(start.status, 200, await start.clone().text());
    const url = new URL((await start.json()).url);
    const callback = await googleSend(
      '/api/auth/callback/google?code=fixture&state=' +
        encodeURIComponent(url.searchParams.get('state'))
    );
    assert.equal(callback.status, 302);
    assert.ok(
      !callback.headers.get('location').includes('error='),
      callback.headers.get('location')
    );
  }
  await completeLink();
  await completeLink();
  const received = await d1
    .prepare(
      "SELECT count(*) AS n,coalesce(sum(credits),0) AS credits FROM credit WHERE user_id=? AND transaction_scene='signup'"
    )
    .bind(googleUser.id)
    .first();
  assert.equal(
    Number(received.n),
    india ? 0 : 1,
    'OAuth retries must not duplicate welcome reward'
  );
  assert.equal(Number(received.credits), india ? 0 : 12);
  const after = (await (await googleSend('/api/user/login-methods')).json())
    .data;
  assert.equal(after.googleLinkPending, false);
  assert.equal(after.welcomeReward.status, india ? 'unavailable' : 'claimed');
  console.log(
    'PASS actual Google OAuth linking: unclaimed welcome reward, verified email, retry deduplication, country restriction'
  );
  console.log('PASS Google link server eligibility and anonymous denial');
  console.log(
    'PASS registration location: signup snapshot, admin users/country-only generations, private access'
  );
  console.log(
    'PASS Worker country ' +
      process.env.GEO_TEST_COUNTRY +
      ': geo marker=' +
      geo.n +
      ', signup credits=' +
      credits.n
  );
  if (process.env.GEO_BROWSER === '1') {
    console.log('READY FOR BROWSER');
    await new Promise(() => {});
  }
  await worker.dispose();
} catch (error) {
  await worker.dispose();
  throw error;
}
