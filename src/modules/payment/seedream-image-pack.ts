import { recordConversion } from '@/core/conversion/events';
import { configuredD1Binding } from '@/core/db/d1';
import {
  PaymentStatus,
  PaymentType,
  type PaymentProvider,
  type PaymentSession,
} from '@/core/payment/types';
import { getUuid } from '@/lib/hash';
import {
  SEEDREAM_IMAGE_PACK as pack,
  SEEDREAM_IMAGE_PACK_LOW_BALANCE,
} from '@/lib/seedream-image-pack';

const CHECKOUT_LIFETIME_MS = 36 * 60_000;
const RESERVATION_RETRY_MS = 5 * 60_000;
const packCredits = pack.images * pack.creditsPerImage;
const successfulImage = `media_type='image' AND status='success' AND deleted_at IS NULL
  AND CASE WHEN json_valid(task_result) THEN
    EXISTS (SELECT 1 FROM json_each(task_result,'$.images') item
      WHERE CASE WHEN item.type='object' THEN
        json_type(item.value,'$.imageUrl')='text' AND json_extract(item.value,'$.imageUrl')<>''
        ELSE 0 END)
    ELSE 0 END`;
const firstImageQuery = `SELECT id FROM ai_task WHERE user_id=? AND ${successfulImage}
  ORDER BY updated_at,id LIMIT 1`;
const BUSINESS_DAY_OFFSET = 8 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

function impressionDay(now: number) {
  return Math.floor((now + BUSINESS_DAY_OFFSET) / DAY_MS);
}

type Reservation = {
  order_no: string;
  user_email: string;
  payment_session_id: string | null;
  checkout_url: string | null;
  created_at: number;
  callback_url: string;
};

function storage() {
  const binding = configuredD1Binding();
  if (!binding) throw new Error('Image pack storage is unavailable');
  return binding;
}

export async function seedreamPackStatus(
  userId: string,
  taskId?: string,
  now = Date.now()
) {
  const binding = storage();
  const [eligibility, purchases, balance, task] = await binding.batch([
    binding.prepare(firstImageQuery).bind(userId),
    binding
      .prepare(
        `
      SELECT COUNT(paid_at) AS purchased, COALESCE(MAX(status='pending'),0) AS pending
      FROM "order" WHERE user_id=? AND product_id=?
    `
      )
      .bind(userId, pack.id),
    binding
      .prepare(
        `
      SELECT COALESCE(SUM(c.remaining_credits),0) AS credits FROM credit c
      JOIN "order" o ON o.order_no=c.order_no AND o.status IN ('paid','partially_refunded')
      WHERE c.user_id=? AND c.transaction_scene=? AND c.transaction_type='grant'
        AND c.status='active' AND c.deleted_at IS NULL AND c.remaining_credits>0
    `
      )
      .bind(userId, pack.scene),
    ...(taskId
      ? [
          binding
            .prepare(
              `
      SELECT id,scene,updated_at FROM ai_task
      WHERE id=? AND user_id=? AND ${successfulImage}
    `
            )
            .bind(taskId, userId),
        ]
      : []),
  ]);
  const first = eligibility.results[0]?.id;
  const purchased = Number(purchases.results[0].purchased);
  const imagesRemaining = Math.floor(
    balance.results[0].credits / pack.creditsPerImage
  );
  const successfulTask = task?.results[0];
  const autoOffer =
    successfulTask?.id && first === successfulTask.id
      ? ('first' as const)
      : successfulTask?.scene === pack.scene &&
          impressionDay(successfulTask.updated_at) === impressionDay(now) &&
          purchased > 0 &&
          imagesRemaining <= SEEDREAM_IMAGE_PACK_LOW_BALANCE
        ? ('low_balance' as const)
        : undefined;
  return {
    eligible: Boolean(first),
    autoOffer,
    remainingPurchases: Math.max(0, pack.purchaseLimit - purchased),
    checkoutPending: Boolean(purchases.results[0].pending),
    imagesRemaining,
  };
}

export async function claimSeedreamPackImpression(
  userId: string,
  taskId: string,
  now = Date.now()
) {
  const status = await seedreamPackStatus(userId, taskId, now);
  if (!status.autoOffer || !status.remainingPurchases) return false;
  const day = impressionDay(now);
  const info = `CASE WHEN json_valid(task_info) THEN
    CASE WHEN json_type(task_info)='object' THEN task_info ELSE '{}' END
    ELSE '{}' END`;
  const updated = await storage()
    .prepare(
      `
    UPDATE ai_task SET task_info=json_set(${info},'$.seedreamImagePackAutoDay',?)
    WHERE id=? AND user_id=? AND ${successfulImage}
      AND json_extract(${info},'$.seedreamImagePackAutoDay') IS NULL
      AND (? != 'first' OR NOT EXISTS (
        SELECT 1 FROM ai_task WHERE user_id=?
        AND CASE WHEN json_valid(task_info) THEN json_extract(task_info,'$.seedreamImagePackShown')=1 ELSE 0 END
      ))
      AND NOT EXISTS (SELECT 1 FROM ai_task WHERE user_id=?
        AND CASE WHEN json_valid(task_info) THEN
          json_extract(task_info,'$.seedreamImagePackAutoDay')=? OR
          (json_extract(task_info,'$.seedreamImagePackShown')=1 AND updated_at>=? AND updated_at<?)
          ELSE 0 END)
  `
    )
    .bind(
      day,
      taskId,
      userId,
      status.autoOffer,
      userId,
      userId,
      day,
      day * DAY_MS - BUSINESS_DAY_OFFSET,
      (day + 1) * DAY_MS - BUSINESS_DAY_OFFSET
    )
    .run();
  return Boolean(updated.meta?.changes);
}

function pendingReservation(userId: string): Promise<Reservation | null> {
  return storage()
    .prepare(
      `
    SELECT order_no,user_email,payment_session_id,checkout_url,created_at,callback_url
    FROM "order" WHERE user_id=? AND product_id=? AND status='pending' LIMIT 1
  `
    )
    .bind(userId, pack.id)
    .first();
}

async function abandonUnattached(orderNo: string) {
  await storage()
    .prepare(
      `
    UPDATE "order" SET status='failed',updated_at=?
    WHERE order_no=? AND product_id=? AND status='pending' AND payment_session_id IS NULL
  `
    )
    .bind(Date.now(), orderNo, pack.id)
    .run();
}

export async function openSeedreamPackCheckout(params: {
  userId: string;
  email: string;
  appUrl: string;
  returnPath: string;
  provider: PaymentProvider;
  syncPayment: (session: PaymentSession) => Promise<void>;
}) {
  const { userId, email, appUrl, returnPath, provider } = params;
  const binding = storage();
  const now = Date.now();
  let reservation = await pendingReservation(userId);
  if (reservation?.payment_session_id) {
    const session = await provider.getPaymentSession({
      sessionId: reservation.payment_session_id,
    });
    if (session.paymentResult?.status === 'open' && reservation.checkout_url)
      return { checkoutUrl: reservation.checkout_url };
    await params.syncPayment(session);
    if (session.paymentStatus === PaymentStatus.SUCCESS)
      return { checkoutUrl: null };
  } else if (
    reservation &&
    now - reservation.created_at >= RESERVATION_RETRY_MS
  ) {
    // An unbound session URL was never returned to a customer. A request still
    // in flight can no longer attach it once this conditional update wins.
    await abandonUnattached(reservation.order_no);
  }

  const orderNo = `image-pack-${getUuid()}`;
  await binding
    .prepare(
      `
    INSERT INTO "order" (id,order_no,user_id,user_email,status,amount,currency,product_id,
      product_name,payment_type,payment_interval,payment_provider,credits_amount,credits_valid_days,
      checkout_info,callback_url,created_at,updated_at)
    SELECT ?,?,?,?,'pending',?,'usd',?,?,'one-time','one-time','stripe',?,0,'{}',?,?,?
    WHERE EXISTS (SELECT 1 FROM ai_task WHERE user_id=? AND ${successfulImage})
      AND NOT EXISTS (SELECT 1 FROM "order" WHERE user_id=? AND product_id=? AND status='pending')
      AND (SELECT COUNT(*) FROM "order" WHERE user_id=? AND product_id=? AND paid_at IS NOT NULL) < ?
  `
    )
    .bind(
      getUuid(),
      orderNo,
      userId,
      email,
      pack.priceInCents,
      pack.id,
      pack.name,
      packCredits,
      returnPath,
      now,
      now,
      userId,
      userId,
      pack.id,
      userId,
      pack.id,
      pack.purchaseLimit
    )
    .run();
  reservation = await pendingReservation(userId);
  if (!reservation) return { checkoutUrl: null };
  if (reservation.payment_session_id)
    return { checkoutUrl: reservation.checkout_url };

  const returnUrl = new URL(reservation.callback_url, appUrl);
  returnUrl.searchParams.set('image-pack', 'paid');
  const callback = new URL('/api/payment/callback', appUrl);
  callback.searchParams.set('order_no', reservation.order_no);
  callback.searchParams.set('redirect', returnUrl.toString());
  const cancel = new URL(reservation.callback_url, appUrl);
  cancel.searchParams.set('image-pack', 'canceled');
  const checkout = await provider.createPayment({
    order: {
      type: PaymentType.ONE_TIME,
      orderNo: reservation.order_no,
      productId: pack.id,
      price: { amount: pack.priceInCents, currency: 'usd' },
      description: pack.name,
      paymentMethodTypes: ['card'],
      customer: { email: reservation.user_email },
      successUrl: callback.toString(),
      cancelUrl: cancel.toString(),
      fixedCheckout: {
        idempotencyKey: reservation.order_no,
        expiresAt: Math.floor(
          (reservation.created_at + CHECKOUT_LIFETIME_MS) / 1000
        ),
      },
      metadata: {
        order_no: reservation.order_no,
        product_id: pack.id,
        user_id: userId,
      },
    },
  });
  const { sessionId, checkoutUrl } = checkout.checkoutInfo;
  const attached = await binding
    .prepare(
      `
    UPDATE "order" SET payment_session_id=?,checkout_url=?,updated_at=?
    WHERE order_no=? AND status='pending' AND (payment_session_id IS NULL OR payment_session_id=?)
  `
    )
    .bind(sessionId, checkoutUrl, Date.now(), reservation.order_no, sessionId)
    .run();
  if (attached.meta?.changes)
    await recordConversion({
      id: `checkout:${sessionId}`,
      userId,
      kind: 'checkout',
      reference: reservation.order_no,
      detail: { product: pack.id, provider: 'stripe' },
    });
  return { checkoutUrl: attached.meta?.changes ? checkoutUrl : null };
}

export async function settleSeedreamPackCheckout(session: PaymentSession) {
  const data = session.paymentResult;
  const orderNo = session.metadata?.order_no;
  const userId = session.metadata?.user_id;
  if (!orderNo || !userId || !data?.id || data.mode !== 'payment')
    throw new Error('Invalid image pack payment');
  const binding = storage();
  if (
    session.paymentStatus === PaymentStatus.CANCELED ||
    session.paymentStatus === PaymentStatus.FAILED
  ) {
    await binding
      .prepare(
        `
      UPDATE "order" SET status='failed',updated_at=?
      WHERE order_no=? AND user_id=? AND payment_session_id=? AND product_id=? AND status='pending'
    `
      )
      .bind(Date.now(), orderNo, userId, data.id, pack.id)
      .run();
    return false;
  }
  if (session.paymentStatus !== PaymentStatus.SUCCESS) return false;
  if (
    data.payment_status !== 'paid' ||
    data.amount_total !== pack.priceInCents ||
    data.currency !== 'usd'
  )
    throw new Error('Image pack payment does not match the reserved price');

  const now = Date.now();
  const [paid] = await binding.batch([
    binding
      .prepare(
        `
      UPDATE "order" SET status='paid',paid_at=?,updated_at=?,transaction_id=?,payment_intent_id=?,
        payment_amount=?,payment_currency='usd',payment_email=?,payment_result=?
      WHERE order_no=? AND user_id=? AND payment_session_id=? AND product_id=? AND status='pending'
    `
      )
      .bind(
        now,
        now,
        data.id,
        session.paymentInfo?.paymentIntentId ?? null,
        pack.priceInCents,
        session.paymentInfo?.paymentEmail ?? null,
        JSON.stringify(data),
        orderNo,
        userId,
        data.id,
        pack.id
      ),
    binding
      .prepare(
        `
      INSERT INTO credit (id,user_id,user_email,order_no,transaction_no,transaction_type,transaction_scene,
        credits,remaining_credits,status,description,created_at,updated_at)
      SELECT ?,user_id,user_email,order_no,?,'grant',?,?,?,'active',?,?,?
      FROM "order" WHERE order_no=? AND user_id=? AND transaction_id=? AND product_id=? AND status='paid'
      ON CONFLICT(transaction_no) DO NOTHING
    `
      )
      .bind(
        getUuid(),
        `image-pack:${orderNo}`,
        pack.scene,
        packCredits,
        packCredits,
        pack.name,
        now,
        now,
        orderNo,
        userId,
        data.id,
        pack.id
      ),
  ]);
  return Boolean(paid.meta?.changes);
}

export async function refundSeedreamImagePack(
  orderNo: string,
  charge: {
    amount_refunded?: number;
    refunded?: boolean;
  }
) {
  const binding = storage();
  const refunded = charge.refunded
    ? pack.priceInCents
    : (charge.amount_refunded ?? 0);
  if (!Number.isInteger(refunded) || refunded <= 0) return;
  const cents = Math.min(refunded, pack.priceInCents);
  const images = Math.ceil((cents * pack.images) / pack.priceInCents);
  const now = Date.now();
  const previous =
    "COALESCE(json_extract(payment_result,'$.amount_refunded'),0)";
  await binding.batch([
    binding
      .prepare(
        `
      UPDATE credit SET remaining_credits=remaining_credits-(
        SELECT (? - CAST((${previous} * ? + ? - 1) / ? AS INTEGER)) * ?
        FROM "order" WHERE order_no=credit.order_no AND product_id=? AND ${previous}<?
          AND status IN ('paid','partially_refunded','disputed')
      ),updated_at=?
      WHERE transaction_no=? AND EXISTS (SELECT 1 FROM "order" WHERE order_no=credit.order_no
        AND product_id=? AND ${previous}<? AND status IN ('paid','partially_refunded','disputed'))
    `
      )
      .bind(
        images,
        pack.images,
        pack.priceInCents,
        pack.priceInCents,
        pack.creditsPerImage,
        pack.id,
        cents,
        now,
        `image-pack:${orderNo}`,
        pack.id,
        cents
      ),
    binding
      .prepare(
        `
      UPDATE "order" SET status=CASE WHEN ? THEN 'refunded'
        WHEN status='disputed' THEN 'disputed' ELSE 'partially_refunded' END,
        payment_result=?,updated_at=?
      WHERE order_no=? AND product_id=? AND ${previous}<?
        AND status IN ('paid','partially_refunded','disputed')
    `
      )
      .bind(
        cents === pack.priceInCents ? 1 : 0,
        JSON.stringify({ ...charge, amount_refunded: cents }),
        now,
        orderNo,
        pack.id,
        cents
      ),
  ]);
}

export async function updateSeedreamPackDispute(
  orderNo: string,
  status: 'open' | 'won' | 'lost'
) {
  const binding = storage();
  if (status === 'open') {
    await binding
      .prepare(
        `
      UPDATE "order" SET status='disputed',updated_at=?
      WHERE order_no=? AND product_id=? AND status IN ('paid','partially_refunded')
    `
      )
      .bind(Date.now(), orderNo, pack.id)
      .run();
    return;
  }
  await binding
    .prepare(
      `
    UPDATE "order" SET status=CASE WHEN ?='lost' THEN 'refunded'
      WHEN COALESCE(json_extract(payment_result,'$.amount_refunded'),0)>0 THEN 'partially_refunded'
      ELSE 'paid' END,updated_at=?
    WHERE order_no=? AND product_id=? AND status='disputed'
  `
    )
    .bind(status, Date.now(), orderNo, pack.id)
    .run();
}
