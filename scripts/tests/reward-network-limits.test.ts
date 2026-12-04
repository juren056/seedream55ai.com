import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { Miniflare } = createRequire(require.resolve('wrangler/package.json'))(
  'miniflare'
);
process.env.DATABASE_PROVIDER = 'd1';
process.env.AUTH_SECRET = 'isolated-reward-abuse-test-only';
const mf = new Miniflare({
  modules: true,
  script: 'export default {fetch(){return new Response("ok")}}',
  compatibilityDate: '2025-01-01',
  d1Databases: { DB: 'test' },
});
try {
  const b = await mf.getD1Database('DB');
  Object.assign(globalThis, { __CF_ENV__: { DB: b } });
  await b.exec(
    "CREATE TABLE user(id TEXT PRIMARY KEY,email TEXT,ip TEXT); CREATE TABLE user_registration_location(user_id TEXT,ip_address TEXT); CREATE TABLE credit(id TEXT PRIMARY KEY,user_id TEXT,user_email TEXT,transaction_no TEXT UNIQUE,transaction_type TEXT,transaction_scene TEXT,credits INTEGER,remaining_credits INTEGER,balance_before INTEGER,balance_after INTEGER,status TEXT,description TEXT,order_no TEXT,subscription_no TEXT,expires_at INTEGER,metadata TEXT,created_at INTEGER DEFAULT (cast((julianday('now')-2440587.5)*86400000 as integer)));"
  );
  const { insertGuardedReward, rewardNetwork } =
    await import('../../src/core/credits/reward-abuse');
  assert.equal(
    rewardNetwork('2800:860:703a:7fff::1'),
    rewardNetwork('2800:860:703a:7fff:ffff:2:3:4')
  );
  let seq = 0;
  async function add(id: string, email: string, ip: string) {
    await b.prepare('INSERT INTO user VALUES(?,?,?)').bind(id, email, ip).run();
  }
  function row(id: string, check = false) {
    return {
      id: 'r' + ++seq,
      userId: id,
      transactionNo:
        (check ? 'checkin:' : 'signup-v2:') + id + (check ? ':today' : ''),
      transactionType: 'grant',
      transactionScene: check ? 'reward' : 'signup_v2',
      credits: 100,
      remainingCredits: 100,
      status: 'active',
      metadata: '{}',
    };
  }

  await add('a', 'first.last+one@gmail.com', '1.2.3.4');
  await insertGuardedReward(row('a'), false);
  await add('alias', 'firstlast+two@googlemail.com', '5.6.7.8');
  await assert.rejects(insertGuardedReward(row('alias'), false));
  await add('b', 'b@example.test', '1.2.3.4');
  await assert.rejects(insertGuardedReward(row('b'), false));
  await insertGuardedReward(row('a', true), true);
  await assert.rejects(
    insertGuardedReward(row('b', true), true),
    'Unrewarded duplicate cannot check in'
  );
  // Even two historically enrolled accounts share just one daily check-in slot.
  await b
    .prepare(
      "INSERT INTO credit(id,user_id,transaction_no,transaction_scene,created_at) VALUES('oldb','b','signup-v2:oldb','signup_v2',?)"
    )
    .bind(Date.now() - 40 * 86400000)
    .run();
  await assert.rejects(insertGuardedReward(row('b', true), true));
  // IPv6 privacy-address rotation and concurrent signups leave only one weekly slot.
  for (let i = 0; i < 4; i++)
    await add('v' + i, 'v' + i + '@example.test', '2001:db8:1:2::' + (i + 1));
  const concurrent = await Promise.allSettled(
    [0, 1, 2, 3].map((i) => insertGuardedReward(row('v' + i), false))
  );
  assert.equal(concurrent.filter((x) => x.status === 'fulfilled').length, 1);
  // Permanent ban remains independent of all time windows and all addresses in /64.
  for (let i = 0; i < 3; i++) {
    await add(
      'deny' + i,
      'deny' + i + '@example.test',
      '2800:860:703a:7fff::' + (i + 1)
    );
    await assert.rejects(insertGuardedReward(row('deny' + i), false));
    await assert.rejects(insertGuardedReward(row('deny' + i, true), true));
  }
  await b.exec('DELETE FROM credit');
  const now = Date.now();
  async function historical(
    id: string,
    ip: string,
    days: number,
    metadata = '{}'
  ) {
    await add(id, id + '@example.test', ip);
    await b
      .prepare(
        "INSERT INTO credit(id,user_id,transaction_no,transaction_scene,created_at,metadata) VALUES(?,?,?,'signup_v2',?,?)"
      )
      .bind(
        'history-' + id,
        id,
        'signup-v2:' + id,
        now - days * 86400000,
        metadata
      )
      .run();
  }
  await historical('week', '2001:db8:7:1::1', 6, 'bad-json');
  await add('weekover', 'weekover@example.test', '2001:db8:7:1::2');
  await assert.rejects(insertGuardedReward(row('weekover'), false));
  // Expired weekly history opens one slot, but duplicate historical rows count as one account.
  await b
    .prepare("UPDATE credit SET created_at=? WHERE user_id='week'")
    .bind(now - 8 * 86400000)
    .run();
  await b
    .prepare(
      "INSERT INTO credit(id,user_id,transaction_no,transaction_scene,created_at,metadata) VALUES('extra','week','signup-v2:extra','signup_v2',?,'{}')"
    )
    .bind(now - 8 * 86400000)
    .run();
  await add('weekrace', 'weekrace@example.test', '2001:db8:7:1::3');
  const race = await Promise.allSettled([
    insertGuardedReward(row('weekover'), false),
    insertGuardedReward(row('weekrace'), false),
  ]);
  assert.equal(race.filter((x) => x.status === 'fulfilled').length, 1);
  // Two historical recipients block a third forever, even past the 30-day window.
  await historical('month0', '2001:db8:30:1::1', 10);
  await historical('month1', '2001:db8:30:1::2', 20);
  await add('monthover', 'monthover@example.test', '2001:db8:30:1::99');
  await assert.rejects(insertGuardedReward(row('monthover'), false));
  await b
    .prepare("UPDATE credit SET created_at=? WHERE user_id LIKE 'month%'")
    .bind(now - 365 * 86400000)
    .run();
  await assert.rejects(
    insertGuardedReward(row('monthover'), false),
    'Lifetime cap does not reset'
  );
  // No welcome on this duplicate: check-in cannot bypass the signup lifetime cap.
  await assert.rejects(insertGuardedReward(row('monthover', true), true));
  // Global allowance still limits 20 daily registrations across distinct networks.
  await b.exec('DELETE FROM credit');
  for (let i = 0; i < 20; i++) {
    await add('g' + i, 'g' + i + '@example.test', '10.1.0.' + (i + 1));
    await insertGuardedReward(row('g' + i), false);
  }
  await add('over', 'over@example.test', '10.2.0.1');
  await assert.rejects(insertGuardedReward(row('over'), false));
  console.log(
    'PASS 7 days/one account, 30 days/two accounts, lifetime/two accounts; distinct recipient counts, historical rows, concurrent IPv6 signup, one daily network check-in, alternate reward denial, Gmail aliases, permanent ban and global cap; isolated Miniflare only'
  );
} finally {
  await mf.dispose();
}
