import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

import type {
  PaymentOrder,
  PaymentProvider,
  PaymentSession,
} from '../../src/core/payment/types';

const require = createRequire(import.meta.url);
const { Miniflare } = createRequire(require.resolve('wrangler/package.json'))(
  'miniflare'
);
process.env.DATABASE_PROVIDER = 'd1';
const worker = new Miniflare({
  modules: true,
  script: 'export default { fetch: () => new Response("ok") };',
  compatibilityDate: '2025-01-01',
  d1Databases: { DB: 'image-pack-fixture' },
});

try {
  const binding = await worker.getD1Database('DB');
  Object.assign(globalThis, { __CF_ENV__: { DB: binding } });
  const schema = readFileSync('drizzle/d1/0000_ambiguous_rattler.sql', 'utf8');
  await binding.batch(
    schema
      .split('--> statement-breakpoint')
      .map((sql) => binding.prepare(sql.trim()))
  );
  const { PaymentStatus } = await import('../../src/core/payment/types');
  const { StripeProvider } = await import('../../src/core/payment/stripe');
  const {
    claimSeedreamPackImpression,
    openSeedreamPackCheckout,
    refundSeedreamImagePack,
    seedreamPackStatus,
    settleSeedreamPackCheckout,
    updateSeedreamPackDispute,
  } = await import('../../src/modules/payment/seedream-image-pack');
  const { getBalance, getSeedreamPackImages } =
    await import('../../src/modules/credits/service');
  const { createTask, updateTask, AITaskStatus } =
    await import('../../src/modules/ai-tasks/service');
  const { SEEDREAM_IMAGE_PACK: pack } =
    await import('../../src/lib/seedream-image-pack');

  for (const id of ['buyer', 'other']) {
    await binding
      .prepare(
        'INSERT INTO user (id,name,email,email_verified) VALUES (?,?,?,1)'
      )
      .bind(id, 'Fixture', `${id}@example.test`)
      .run();
  }
  async function successfulTask(
    id: string,
    timestamp: number,
    result: unknown
  ) {
    await binding
      .prepare(
        `
      INSERT INTO ai_task (id,user_id,media_type,provider,model,prompt,status,task_result,created_at,updated_at)
      VALUES (?,'buyer','image','fal','fixture','fixture','success',?,?,?)
    `
      )
      .bind(id, JSON.stringify(result), timestamp, timestamp)
      .run();
  }

  // Execute the real Stripe adapter against an in-process Checkout fixture.
  // No Stripe account, network authorization, or money is involved.
  const provider = new StripeProvider({
    secretKey: 'fixture-key',
    publishableKey: 'fixture-publishable-key',
    allowPromotionCodes: true,
  });
  const sessions = new Map<string, Record<string, any>>();
  const byOrder = new Map<string, string>();
  Object.assign(provider, {
    client: {
      checkout: {
        sessions: {
          async create(params: any, options: { idempotencyKey: string }) {
            assert.equal(params.line_items[0].price_data.unit_amount, 99);
            assert.equal(params.line_items[0].price_data.currency, 'usd');
            assert.deepEqual(params.payment_method_types, ['card']);
            assert.equal(params.allow_promotion_codes, undefined);
            assert.equal(params.invoice_creation, undefined);
            assert.equal(params.adaptive_pricing.enabled, false);
            assert.equal(params.mode, 'payment');
            assert.equal(options.idempotencyKey, params.metadata.order_no);
            const old = byOrder.get(options.idempotencyKey);
            if (old) return sessions.get(old);
            const id = `cs-fixture-${sessions.size + 1}`;
            const session = {
              id,
              url: `https://checkout.stripe.com/${id}`,
              status: 'open',
              mode: params.mode,
              amount_total: 99,
              currency: 'usd',
              payment_status: 'unpaid',
              metadata: params.metadata,
              expires_at: params.expires_at,
              payment_intent: `pi-fixture-${id}`,
            };
            byOrder.set(options.idempotencyKey, id);
            sessions.set(id, session);
            return session;
          },
          retrieve: async (id: string) => sessions.get(id),
        },
      },
    },
  });
  const reserve = (userId = 'buyer') =>
    openSeedreamPackCheckout({
      userId,
      email: `${userId}@example.test`,
      appUrl: 'https://seedream55ai.com',
      returnPath: '/zh/settings/credits',
      provider,
      syncPayment: async (session) => {
        await settleSeedreamPackCheckout(session);
      },
    });
  const sessionFromUrl = (url: string | null) => {
    assert.ok(url);
    const id = new URL(url).pathname.slice(1);
    const payload = sessions.get(id);
    assert.ok(payload);
    return payload;
  };
  async function confirm(payload: Record<string, any>) {
    payload.status = 'complete';
    payload.payment_status = 'paid';
    const payment = await provider.getPaymentSession({ sessionId: payload.id });
    assert.equal(payment.paymentStatus, PaymentStatus.SUCCESS);
    const granted = await Promise.all(
      Array.from({ length: 5 }, () => settleSeedreamPackCheckout(payment))
    );
    assert.equal(granted.filter(Boolean).length, 1);
  }

  assert.equal((await reserve('other')).checkoutUrl, null);
  await successfulTask('empty', 1, {});
  await successfulTask('first', 2, {
    images: [{ imageUrl: 'https://example.test/first' }],
  });
  await successfulTask('second', 3, {
    images: [{ imageUrl: 'https://example.test/second' }],
  });
  assert.equal(
    (await seedreamPackStatus('buyer', 'second')).autoOffer,
    undefined
  );
  assert.equal((await seedreamPackStatus('other', 'first')).eligible, false);
  assert.equal((await seedreamPackStatus('buyer', 'first')).eligible, true);
  assert.equal((await seedreamPackStatus('buyer', 'first')).autoOffer, 'first');
  const impressions = await Promise.all(
    Array.from({ length: 4 }, () =>
      claimSeedreamPackImpression('buyer', 'first')
    )
  );
  assert.equal(impressions.filter(Boolean).length, 1);
  const attempts = await Promise.all(
    Array.from({ length: 8 }, () => reserve())
  );
  assert.equal(new Set(attempts.map((attempt) => attempt.checkoutUrl)).size, 1);
  assert.equal(sessions.size, 1);
  assert.equal((await seedreamPackStatus('buyer')).remainingPurchases, 3);
  const expired = sessionFromUrl(attempts[0].checkoutUrl);
  expired.status = 'expired';
  const first = sessionFromUrl((await reserve()).checkoutUrl);
  assert.notEqual(first.id, expired.id);
  const verified = await provider.getPaymentSession({ sessionId: first.id });
  await assert.rejects(
    settleSeedreamPackCheckout({
      ...verified,
      paymentStatus: PaymentStatus.SUCCESS,
      paymentResult: { ...first, payment_status: 'paid', amount_total: 1 },
    }),
    /reserved price/
  );
  await confirm(first);
  assert.equal((await seedreamPackStatus('buyer')).remainingPurchases, 2);
  assert.equal(await getSeedreamPackImages('buyer'), 10);
  assert.equal(await getBalance('buyer'), 0);
  const now = Date.now();
  const tomorrow = now + 86_400_000;
  for (const [id, timestamp] of [
    ['low-today', now],
    ['low-tomorrow', tomorrow],
    ['low-tomorrow-other', tomorrow],
  ] as const) {
    await successfulTask(id, timestamp, {
      images: [{ imageUrl: 'https://example.test/pack-image' }],
    });
    await binding
      .prepare('UPDATE ai_task SET scene=? WHERE id=?')
      .bind(pack.scene, id)
      .run();
  }
  await binding
    .prepare('UPDATE credit SET remaining_credits=12 WHERE order_no=?')
    .bind(first.metadata.order_no)
    .run();
  assert.equal(
    (await seedreamPackStatus('buyer', 'low-today', now)).autoOffer,
    'low_balance'
  );
  assert.equal(
    await claimSeedreamPackImpression('buyer', 'low-today', now),
    false
  );
  const nextDay = await Promise.all([
    claimSeedreamPackImpression('buyer', 'low-tomorrow', tomorrow),
    claimSeedreamPackImpression('buyer', 'low-tomorrow-other', tomorrow),
  ]);
  assert.equal(nextDay.filter(Boolean).length, 1);
  assert.equal(
    await claimSeedreamPackImpression('buyer', 'first', tomorrow),
    false
  );
  assert.equal(
    await claimSeedreamPackImpression('other', 'low-today', now),
    false
  );
  await binding
    .prepare('UPDATE credit SET remaining_credits=120 WHERE order_no=?')
    .bind(first.metadata.order_no)
    .run();

  function generate(count: number, size = 'auto_1.5K', operation = 'generate') {
    return createTask({
      userId: 'buyer',
      mediaType: 'image',
      provider: 'fal',
      model: pack.endpoint,
      prompt: 'Fixture',
      costCredits: 12 * count,
      options: {
        studioModelId: pack.model,
        operation,
        image_size: size,
        num_images: count,
      },
    });
  }
  await assert.rejects(generate(1, 'auto_2K'), /balance|credits/i);
  await assert.rejects(generate(1, 'auto_1K', 'edit'), /balance|credits/i);
  await assert.rejects(
    createTask({
      userId: 'buyer',
      mediaType: 'video',
      provider: 'fal',
      model: 'unrelated',
      prompt: 'Fixture',
      costCredits: 12,
    }),
    /balance|credits/i
  );
  const batch = await Promise.allSettled([generate(6), generate(6)]);
  const charged = batch.find((result) => result.status === 'fulfilled');
  assert.equal(
    batch.filter((result) => result.status === 'fulfilled').length,
    1
  );
  assert.ok(charged?.status === 'fulfilled');
  assert.equal(await getSeedreamPackImages('buyer'), 4);
  const failed = { taskId: charged.value.id, status: AITaskStatus.FAILED };
  await Promise.all([updateTask(failed), updateTask(failed)]);
  assert.equal(await getSeedreamPackImages('buyer'), 10);
  const partial = await generate(4);
  await updateTask({
    taskId: partial.id,
    status: AITaskStatus.SUCCESS,
    taskResult: { images: [{ imageUrl: 'https://example.test/result' }] },
  });
  assert.equal(await getSeedreamPackImages('buyer'), 9);

  const second = sessionFromUrl((await reserve()).checkoutUrl);
  await confirm(second);
  const third = sessionFromUrl((await reserve()).checkoutUrl);
  await confirm(third);
  assert.equal((await seedreamPackStatus('buyer')).remainingPurchases, 0);
  assert.equal(await getSeedreamPackImages('buyer'), 29);
  assert.equal((await reserve()).checkoutUrl, null);
  await refundSeedreamImagePack(first.metadata.order_no, {
    amount_refunded: 19,
  });
  await refundSeedreamImagePack(first.metadata.order_no, {
    amount_refunded: 19,
  });
  assert.equal(await getSeedreamPackImages('buyer'), 27);
  await updateSeedreamPackDispute(first.metadata.order_no, 'open');
  assert.equal(await getSeedreamPackImages('buyer'), 20);
  await updateSeedreamPackDispute(first.metadata.order_no, 'won');
  assert.equal(await getSeedreamPackImages('buyer'), 27);
  await refundSeedreamImagePack(first.metadata.order_no, { refunded: true });
  assert.equal(await getSeedreamPackImages('buyer'), 20);
  assert.equal((await reserve()).checkoutUrl, null);
  console.log(
    'Seedream image pack: first-image gating, actual Stripe payload, concurrent reservation, expiry, signed-payment settlement logic, restricted redemption, restoration and refunds passed.'
  );
} finally {
  await worker.dispose();
}
