import type { PaymentSession } from '@/core/payment/types';
import { annualD1 } from '@/modules/credits/annual-d1';
import { getUuid } from '@/lib/hash';

type Purchase = {
  orderNo?: string;
  subscriptionNo?: string;
  userId: string;
  userEmail: string | null;
  productId: string | null;
  productName: string | null;
  planName: string | null;
  paymentProductId: string | null;
  amount: number | null;
  currency: string | null;
  creditsAmount: number | null;
  creditsValidDays: number | null;
};

/** D1 only supports atomic batches; Drizzle's transaction shim is not atomic. */
export async function fulfillWaffoD1(
  source: Purchase,
  session: PaymentSession,
  renewal = false
) {
  const db = annualD1();
  if (!db) return false;
  const paid = session.paymentInfo;
  const info = session.subscriptionInfo;
  const subId = info?.subscriptionId;
  const paymentId = paid?.transactionId;
  const now = Date.now();
  const orderNo = renewal ? `WFR-${paymentId}` : source.orderNo;
  const subNo = renewal
    ? source.subscriptionNo
    : subId
      ? `WFS-${orderNo}`
      : null;
  if (
    !paid ||
    !paymentId ||
    !orderNo ||
    !source.creditsAmount ||
    (renewal && (!subNo || !info))
  ) {
    throw new Error('Waffo order is missing payment or credit details');
  }
  const credits = source.creditsAmount;
  const result = JSON.stringify(session.paymentResult);
  const periodStart = info?.currentPeriodStart.getTime();
  const periodEnd = info?.currentPeriodEnd.getTime();
  const expiresAt =
    periodEnd ??
    (source.creditsValidDays
      ? now + source.creditsValidDays * 86_400_000
      : null);
  const paidAt = paid.paidAt?.getTime() ?? now;
  const writes = [];

  if (renewal) {
    writes.push(
      db
        .prepare(
          `INSERT INTO "order" (id,order_no,user_id,user_email,status,amount,currency,product_id,product_name,plan_name,credits_amount,credits_valid_days,payment_type,payment_interval,payment_provider,payment_product_id,checkout_info,payment_result,payment_amount,payment_currency,paid_at,subscription_no,subscription_id,transaction_id,payment_intent_id,payment_user_id,payment_email)
      VALUES (?,?,?,?,'paid',?,?,?,?,?,?,?,'renew','month','waffo',?,'',?,?,?,?,?,?,?,?,?,?) ON CONFLICT(order_no) DO NOTHING`
        )
        .bind(
          getUuid(),
          orderNo,
          source.userId,
          source.userEmail || '',
          source.amount,
          source.currency,
          source.productId,
          source.productName,
          source.planName,
          credits,
          source.creditsValidDays,
          source.paymentProductId,
          result,
          paid.paymentAmount,
          paid.paymentCurrency,
          paidAt,
          subNo,
          subId,
          paymentId,
          paymentId,
          source.userId,
          paid.paymentEmail ?? null
        )
    );
    writes.push(
      db
        .prepare(
          `UPDATE subscription SET current_period_start=?,current_period_end=?,updated_at=? WHERE subscription_no=? AND payment_provider='waffo' AND current_period_start<?`
        )
        .bind(periodStart, periodEnd, now, subNo, periodStart)
    );
  } else {
    writes.push(
      db
        .prepare(
          `UPDATE "order" SET status='paid',payment_result=?,payment_amount=?,payment_currency=?,paid_at=?,subscription_no=?,subscription_id=?,subscription_result=?,transaction_id=?,payment_intent_id=?,payment_user_id=?,payment_email=?,updated_at=? WHERE order_no=? AND payment_provider='waffo' AND status IN ('created','pending')`
        )
        .bind(
          result,
          paid.paymentAmount,
          paid.paymentCurrency,
          paidAt,
          subNo,
          subId ?? null,
          info ? JSON.stringify(session.subscriptionResult) : null,
          paymentId,
          paymentId,
          source.userId,
          paid.paymentEmail ?? null,
          now,
          orderNo
        )
    );
    if (info && subId) {
      writes.push(
        db
          .prepare(
            `INSERT INTO subscription (id,subscription_no,user_id,user_email,status,payment_provider,subscription_id,subscription_result,product_id,amount,currency,interval,interval_count,current_period_start,current_period_end,plan_name,product_name,credits_amount,payment_product_id,payment_user_id)
        SELECT ?,?,?,?,'active','waffo',?,?,?,?,?,'month',1,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM "order" WHERE order_no=? AND status='paid' AND transaction_id=?) ON CONFLICT(payment_provider,subscription_id) DO NOTHING`
          )
          .bind(
            getUuid(),
            subNo,
            source.userId,
            source.userEmail || '',
            subId,
            JSON.stringify(session.subscriptionResult),
            source.productId,
            source.amount,
            source.currency,
            periodStart,
            periodEnd,
            source.planName,
            source.productName,
            credits,
            source.paymentProductId,
            source.userId,
            orderNo,
            paymentId
          )
      );
    }
  }
  const balance = `COALESCE((SELECT SUM(remaining_credits) FROM credit WHERE user_id=? AND transaction_type='grant' AND status='active' AND remaining_credits>0 AND deleted_at IS NULL AND (expires_at IS NULL OR expires_at>?)),0)`;
  writes.push(
    db
      .prepare(
        `INSERT INTO credit (id,user_id,user_email,order_no,subscription_no,transaction_no,transaction_type,transaction_scene,credits,remaining_credits,balance_before,balance_after,expires_at,status,description,created_at,updated_at)
    SELECT ?,?,?,?,?,?,'grant',?,?,?,${balance},${balance}+?,?,'active','Waffo purchase',?,?
    WHERE EXISTS(SELECT 1 FROM "order" WHERE order_no=? AND user_id=? AND payment_provider='waffo' AND status='paid' AND transaction_id=?) ON CONFLICT(transaction_no) DO NOTHING`
      )
      .bind(
        getUuid(),
        source.userId,
        source.userEmail || '',
        orderNo,
        subNo,
        `WFC-${paymentId}`,
        subNo ? (renewal ? 'renewal' : 'subscription') : 'payment',
        credits,
        credits,
        source.userId,
        now,
        source.userId,
        now,
        credits,
        expiresAt,
        now,
        now,
        orderNo,
        source.userId,
        paymentId
      )
  );
  const [orderWrite] = await db.batch(writes);
  return { orderNo, recorded: (orderWrite.meta?.changes ?? 0) > 0 };
}
