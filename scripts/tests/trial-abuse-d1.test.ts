import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { Miniflare } = createRequire(require.resolve('wrangler/package.json'))(
  'miniflare'
);
process.env.DATABASE_PROVIDER = 'd1';
process.env.AUTH_SECRET = 'isolated-trial-abuse-fixture-key';
const worker = new Miniflare({
  modules: true,
  script: 'export default { fetch: () => new Response("ok") };',
  compatibilityDate: '2025-01-01',
  d1Databases: { DB: 'trial-fixture' },
});
try {
  const binding = await worker.getD1Database('DB');
  Object.assign(globalThis, { __CF_ENV__: { DB: binding } });
  const schema = readFileSync('drizzle/d1/0000_ambiguous_rattler.sql', 'utf8');
  await binding.batch(
    schema
      .split('--> statement-breakpoint')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((sql) => binding.prepare(sql))
  );
  // Match production's additive account/reward schema in this isolated fixture.
  for (const file of [
    'drizzle/credit-geo/0000_credit_geo_block.sql',
    'drizzle/acquisition/0000_user_acquisition.sql',
    'drizzle/registration-location/0000_user_registration_location.sql',
    'drizzle/welcome-offer/0000_account_welcome_offer.sql',
  ]) {
    await binding.batch(
      readFileSync(file, 'utf8')
        .split('--> statement-breakpoint')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => binding.prepare(s))
    );
  }
  await binding.batch([
    binding.prepare(
      "INSERT INTO config(name,value) VALUES ('initial_credits_enabled','true')"
    ),
    binding.prepare(
      "INSERT INTO config(name,value) VALUES ('initial_credits_amount','10')"
    ),
    binding.prepare(
      "INSERT INTO config(name,value) VALUES ('resend_api_key','fixture-key')"
    ),
    binding.prepare(
      "INSERT INTO config(name,value) VALUES ('resend_sender_email','trial@example.test')"
    ),
  ]);
  const { grantForNewUser, getBalance, grant, welcomeTrialNeedsChallenge } =
    await import('../../src/modules/credits/service');
  const { createTask, updateTask, AITaskStatus } =
    await import('../../src/modules/ai-tasks/service');
  const { TRIAL_DAILY_TASKS } = await import('../../src/lib/trial-policy');
  const { verifyTurnstileToken } = await import('../../src/lib/turnstile');
  const originalFetch = globalThis.fetch;
  try {
    const verify = () =>
      verifyTurnstileToken({
        token: 'fixture-token',
        secretKey: 'fixture-secret',
        expectedAction: 'welcome_trial',
        expectedHostname: 'seedream55ai.com',
      });
    for (const fixture of [
      { success: false, 'error-codes': ['timeout-or-duplicate'] },
      { success: true, action: 'signup', hostname: 'seedream55ai.com' },
      { success: true, action: 'welcome_trial', hostname: 'invalid.example' },
      { success: true, action: 'welcome_trial', hostname: 'seedream55ai.com' },
    ]) {
      globalThis.fetch = async () => Response.json(fixture);
      assert.equal(
        await verify(),
        fixture.success &&
          fixture.action === 'welcome_trial' &&
          fixture.hostname === 'seedream55ai.com'
      );
    }
  } finally {
    globalThis.fetch = originalFetch;
  }
  const { getAuth } = await import('../../src/core/auth');
  const { getAllConfigs } = await import('../../src/modules/config/service');
  const auth = getAuth(await getAllConfigs(true));
  const origin = 'http://localhost:3000';
  const register = await auth.handler(
    new Request(origin + '/api/auth/sign-up/email', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin },
      body: JSON.stringify({
        name: 'Fixture',
        email: 'verify-flow@example.test',
        password: 'fixture-password-only',
      }),
    })
  );
  assert.equal(register.status, 200);
  const registered = await register.json();
  const fixtureUser = registered.user.id;
  assert.equal(registered.user.emailVerified, false);
  assert.equal(await getBalance(fixtureUser), 0);
  const savedFetch = globalThis.fetch;
  let code = '';
  globalThis.fetch = async (input, init) => {
    const target = input instanceof Request ? input.url : String(input);
    if (new URL(target).hostname !== 'api.resend.com')
      return savedFetch(input, init);
    const sent = init?.body
      ? JSON.parse(String(init.body))
      : await (input as Request).json();
    code = String(sent.subject).match(/\b\d{6}\b/)?.[0] ?? '';
    return Response.json({ id: 'fixture-message' });
  };
  try {
    const send = await auth.handler(
      new Request(origin + '/api/auth/email-otp/send-verification-otp', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin },
        body: JSON.stringify({
          email: 'verify-flow@example.test',
          type: 'email-verification',
        }),
      })
    );
    assert.equal(send.status, 200, await send.text());
    assert.match(code, /^\d{6}$/);
    const verify = await auth.handler(
      new Request(origin + '/api/auth/email-otp/verify-email', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin },
        body: JSON.stringify({ email: 'verify-flow@example.test', otp: code }),
      })
    );
    assert.equal(verify.status, 200, await verify.text());
    assert.equal(await getBalance(fixtureUser), 12);
  } finally {
    globalThis.fetch = savedFetch;
  }
  async function account(
    id: string,
    email: string,
    verified: boolean,
    source = id
  ) {
    await binding
      .prepare(
        'INSERT INTO user (id,name,email,email_verified,ip) VALUES (?,?,?,?,?)'
      )
      .bind(id, id, email, Number(verified), source)
      .run();
  }
  const configs = {
    initial_credits_enabled: 'true',
    initial_credits_amount: '10',
    initial_credits_valid_days: '30',
  };
  const claim = (userId: string) => grantForNewUser({ userId, configs });
  const task = (userId: string) =>
    createTask({
      userId,
      mediaType: 'image',
      provider: 'fixture',
      model: 'fixture',
      prompt: 'A landscape',
      costCredits: 12,
    });
  await account('a', 'someone@gmail.com', false, 'shared');
  await claim('a');
  assert.equal(await getBalance('a'), 0);
  await binding
    .prepare('UPDATE user SET email_verified=1 WHERE id=?')
    .bind('a')
    .run();
  await Promise.all(Array.from({ length: 5 }, () => claim('a')));
  assert.equal(await getBalance('a'), 12);
  await account('alias', 'some.one+extra@gmail.com', true, 'other');
  await claim('alias');
  assert.equal(await getBalance('alias'), 0);
  await account('b', 'b@example.test', true, 'shared');
  await account('c', 'c@example.test', true, 'shared');
  await Promise.all([claim('b'), claim('c')]);
  assert.equal((await getBalance('b')) + (await getBalance('c')), 0);
  assert.equal(await welcomeTrialNeedsChallenge('b'), true);
  await Promise.all([
    grantForNewUser({
      userId: 'b',
      configs,
      verifiedChallenge: 'fixture-verified-turnstile',
    }),
    grantForNewUser({
      userId: 'c',
      configs,
      verifiedChallenge: 'fixture-verified-turnstile',
    }),
  ]);
  assert.equal((await getBalance('b')) + (await getBalance('c')), 12);
  assert.equal(await welcomeTrialNeedsChallenge('c'), false);
  const trial = await task('a');
  assert.equal(trial.scene, 'promotional_budget');
  assert.equal(await getBalance('a'), 0);
  await assert.rejects(task('a'), /Free generation is unavailable/);
  await updateTask({ taskId: trial.id, status: AITaskStatus.FAILED });
  await updateTask({ taskId: trial.id, status: AITaskStatus.FAILED });
  assert.equal(await getBalance('a'), 12);
  const now = Date.now();
  await binding.batch(
    Array.from({ length: TRIAL_DAILY_TASKS - 1 }, (_, i) =>
      binding
        .prepare(
          "INSERT INTO ai_task (id,user_id,media_type,provider,model,prompt,status,scene,created_at,updated_at) VALUES (?,'a','image','fixture','fixture','','success','promotional_budget',?,?)"
        )
        .bind('quota-' + i, now, now)
    )
  );
  await assert.rejects(task('a'), /Free generation is unavailable/);
  await account('paid', 'paid@example.test', false);
  await grant({ userId: 'paid', credits: 12, scene: 'payment' });
  await grant({
    userId: 'paid',
    credits: 12,
    scene: 'signup',
    expiresAt: new Date(now + 86_400_000),
  });
  const paid = await task('paid');
  assert.notEqual(paid.scene, 'promotional_budget');
  assert.equal(await getBalance('paid'), 12);
  const { listAdminGenerations } =
    await import('../../src/modules/admin-generations/service');
  const { summary } = await listAdminGenerations({});
  assert.equal(
    summary.cohort.find((row: { method: string }) => row.method === 'email')
      ?.registered,
    1
  );
  assert.equal(
    summary.cohort.find((row: { method: string }) => row.method === 'email')
      ?.rewarded,
    1
  );
  console.log(
    'D1: verification, concurrent grants, alias and source limits, trial budget, idempotent refunds, paid continuity passed.'
  );
} finally {
  await worker.dispose();
}
