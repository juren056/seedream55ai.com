import { annualCreditInsert, annualD1 } from '@/modules/credits/annual-d1';
import {
  annualAnniversary,
  annualTrancheNo,
  currentAnnualTranche,
  isMonthlyTrancheAnnual,
} from '@/lib/annual-credit-policy';
import { getUuid } from '@/lib/hash';

/** Verified Stripe events only. Order, subscription and first monthly funding
 * marker commit together in an actual D1 batch; duplicate callbacks are safe. */
export async function fulfillAnnualD1(p: {
  source: any;
  session: any;
  provider: string;
  renewal?: boolean;
}) {
  const binding = annualD1();
  if (!binding || !isMonthlyTrancheAnnual(p.source.productId)) return false;
  const info = p.session.subscriptionInfo;
  if (
    !['stripe', 'waffo'].includes(p.provider) ||
    p.session.paymentStatus !== 'paid' ||
    !p.session.subscriptionId ||
    !info?.currentPeriodStart ||
    !info?.currentPeriodEnd
  )
    throw new Error(
      'Annual payment requires a verified successful billing period'
    );
  const start = new Date(info.currentPeriodStart),
    end = new Date(info.currentPeriodEnd),
    now = new Date();
  const tranche = currentAnnualTranche(start, end, now);
  const monthly = p.source.creditsAmount;
  if (!tranche || !Number.isSafeInteger(monthly) || monthly <= 0)
    throw new Error('Invalid annual monthly credit entitlement');
  const subNo = p.renewal ? p.source.subscriptionNo : `ANN-${p.source.orderNo}`;
  const orderNo = p.renewal
    ? `ANR-${p.session.subscriptionId}-${start.getTime()}`
    : p.source.orderNo;
  const result = JSON.stringify(p.session.paymentResult ?? {});
  const subscriptionResult = JSON.stringify(p.session.subscriptionResult ?? {});
  const pi = p.session.paymentInfo ?? {};
  const customer = pi.paymentUserId ?? p.source.paymentUserId;
  if (typeof customer !== 'string' || !customer)
    throw new Error('Verified annual billing customer is missing');
  const queries = [];
  if (p.renewal) {
    queries.push(
      binding
        .prepare(
          `INSERT INTO "order" (id,order_no,user_id,user_email,status,amount,currency,product_id,product_name,plan_name,credits_amount,payment_type,payment_interval,payment_provider,checkout_info,payment_result,payment_amount,payment_currency,paid_at,subscription_no,subscription_id,transaction_id,invoice_id,payment_intent_id,charge_id)
      VALUES (?,?,?,?,'paid',?,?,?,?,?,?,'subscription','year',?,'',?,?,?,?,?,?,?,?,?,?) ON CONFLICT(order_no) DO NOTHING`
        )
        .bind(
          getUuid(),
          orderNo,
          p.source.userId,
          p.source.userEmail || '',
          p.source.amount,
          p.source.currency,
          p.source.productId,
          p.source.productName,
          p.source.planName,
          monthly,
          p.provider,
          result,
          pi.paymentAmount ?? p.source.amount,
          pi.paymentCurrency ?? p.source.currency,
          new Date(pi.paidAt ?? now).getTime(),
          subNo,
          p.session.subscriptionId,
          pi.transactionId ?? null,
          pi.invoiceId ?? null,
          pi.paymentIntentId ?? null,
          pi.chargeId ?? null
        )
    );
    queries.push(
      binding
        .prepare(
          `UPDATE subscription SET current_period_start=?,current_period_end=?,status='active',updated_at=? WHERE subscription_no=? AND current_period_start<? AND EXISTS(SELECT 1 FROM "order" WHERE order_no=? AND status='paid')`
        )
        .bind(
          start.getTime(),
          end.getTime(),
          now.getTime(),
          subNo,
          start.getTime(),
          orderNo
        )
    );
  } else {
    queries.push(
      binding
        .prepare(
          `UPDATE "order" SET status='paid',payment_result=?,payment_amount=?,payment_currency=?,paid_at=?,subscription_no=?,subscription_id=?,subscription_result=?,transaction_id=?,invoice_id=?,payment_intent_id=?,charge_id=?,updated_at=? WHERE order_no=? AND payment_provider=? AND status IN ('created','pending')`
        )
        .bind(
          result,
          pi.paymentAmount ?? p.source.amount,
          pi.paymentCurrency ?? p.source.currency,
          new Date(pi.paidAt ?? now).getTime(),
          subNo,
          p.session.subscriptionId,
          subscriptionResult,
          pi.transactionId ?? null,
          pi.invoiceId ?? null,
          pi.paymentIntentId ?? null,
          pi.chargeId ?? null,
          now.getTime(),
          orderNo,
          p.provider
        )
    );
    queries.push(
      binding
        .prepare(
          `INSERT INTO subscription (id,subscription_no,user_id,user_email,status,payment_provider,subscription_id,subscription_result,product_id,amount,currency,interval,interval_count,current_period_start,current_period_end,plan_name,product_name,credits_amount)
      SELECT ?,?,?,?,'active',?,?,?,?,?,?,'year',1,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM "order" WHERE order_no=? AND status='paid' AND subscription_no=?) ON CONFLICT(payment_provider,subscription_id) DO NOTHING`
        )
        .bind(
          getUuid(),
          subNo,
          p.source.userId,
          p.source.userEmail || '',
          p.provider,
          p.session.subscriptionId,
          subscriptionResult,
          p.source.productId,
          p.source.amount,
          p.source.currency,
          start.getTime(),
          end.getTime(),
          p.source.planName,
          p.source.productName,
          monthly,
          orderNo,
          subNo
        )
    );
  }
  // Retain the provider customer required by the billing portal and receipt links.
  queries.push(
    binding
      .prepare(
        `UPDATE "order" SET payment_user_id=?,payment_user_name=?,payment_email=?,invoice_url=? WHERE order_no=? AND status='paid' AND payment_result=?`
      )
      .bind(
        customer,
        pi.paymentUserName ?? null,
        pi.paymentEmail ?? p.source.userEmail ?? null,
        pi.invoiceUrl ?? null,
        orderNo,
        result
      )
  );
  queries.push(
    binding
      .prepare(
        `UPDATE subscription SET payment_user_id=?,billing_url=COALESCE(?,billing_url),payment_product_id=COALESCE(?,payment_product_id) WHERE subscription_no=? AND EXISTS(SELECT 1 FROM "order" WHERE order_no=? AND status='paid' AND payment_result=?)`
      )
      .bind(
        customer,
        info.billingUrl ?? null,
        p.source.paymentProductId ?? null,
        subNo,
        orderNo,
        result
      )
  );
  const metadata = {
    kind: 'annual_monthly_v1',
    periodStart: start.toISOString(),
    periodEnd: end.toISOString(),
    monthlyCredits: monthly,
    index: 0,
  };
  queries.push(
    annualCreditInsert(binding, {
      userId: p.source.userId,
      userEmail: p.source.userEmail || '',
      orderNo,
      subscriptionNo: subNo,
      transactionNo: annualTrancheNo(subNo, start, 0),
      credits: tranche.index === 0 ? monthly : 0,
      expiresAt: annualAnniversary(start, 1),
      description: 'Annual subscription · monthly credits 1/12',
      metadata: JSON.stringify(metadata),
      now,
      expectedOrderStatus: 'paid',
      expectedPaymentResult: result,
    })
  );
  if (tranche.index > 0)
    queries.push(
      annualCreditInsert(binding, {
        userId: p.source.userId,
        userEmail: p.source.userEmail || '',
        orderNo,
        subscriptionNo: subNo,
        transactionNo: annualTrancheNo(subNo, start, tranche.index),
        credits: monthly,
        expiresAt: tranche.expiresAt,
        description: `Annual subscription · monthly credits ${tranche.index + 1}/12`,
        metadata: JSON.stringify({ ...metadata, index: tranche.index }),
        now,
        expectedOrderStatus: 'paid',
        expectedPaymentResult: result,
      })
    );
  const [orderWrite] = await binding.batch(queries);
  return { orderNo, recorded: (orderWrite?.meta?.changes ?? 0) > 0 };
}

/** Refund claim, unused monthly-credit adjustment and order state are atomic.
 * The unique cumulative refund key makes replays and out-of-order events safe. */
export async function refundAnnualD1(
  source: any,
  charge: any,
  includeWaffo = false
) {
  const binding = annualD1();
  if (!binding || (!isMonthlyTrancheAnnual(source.productId) && !includeWaffo))
    return false;
  const paid = Math.max(
    1,
    Number(charge.amount ?? source.paymentAmount ?? source.amount)
  );
  const refunded = Math.min(
    paid,
    Math.max(0, Number(charge.amount_refunded ?? 0))
  );
  if (!Number.isSafeInteger(paid) || !Number.isSafeInteger(refunded))
    throw new Error('Invalid annual refund amount');
  let previous = 0;
  try {
    previous = Number(
      JSON.parse(source.paymentResult || '{}').amount_refunded ?? 0
    );
  } catch {}
  if (refunded <= previous) return true;
  const delta = refunded - previous,
    now = new Date(),
    id = getUuid();
  const key = `${includeWaffo ? 'waffo' : 'annual'}-refund:${source.orderNo}:${refunded}`;
  const valid = `user_id=? AND transaction_type='grant' AND status='active' AND remaining_credits>0 AND deleted_at IS NULL AND (expires_at IS NULL OR expires_at>?)`;
  const original = `COALESCE(json_extract(CASE WHEN json_valid(metadata) THEN metadata ELSE '{}' END,'$.monthlyCredits'),credits)`;
  const rounded = `CAST((${original}*?+?-1)/? AS INTEGER)`;
  const deduct = `MIN(remaining_credits,${includeWaffo ? `${rounded}-${rounded}` : rounded})`;
  const deductionParams = includeWaffo
    ? [refunded, paid, paid, previous, paid, paid]
    : [delta, paid, paid];
  const total = `COALESCE((SELECT SUM(${deduct}) FROM credit WHERE order_no=? AND ${valid}),0)`;
  const balance = `COALESCE((SELECT SUM(remaining_credits) FROM credit WHERE ${valid}),0)`;
  const totalParams = [
    ...deductionParams,
    source.orderNo,
    source.userId,
    now.getTime(),
  ];
  const balanceParams = [source.userId, now.getTime()];
  const insert = binding
    .prepare(
      `INSERT INTO credit(id,user_id,order_no,transaction_no,transaction_type,transaction_scene,credits,remaining_credits,balance_before,balance_after,status,description,metadata,created_at,updated_at)
    SELECT ?,?,?,?,'consume','refund',-${total},${balance}-${total},${balance},${balance}-${total},'active',?,?,?,?
    WHERE EXISTS(SELECT 1 FROM "order" WHERE order_no=? AND user_id=? AND status IN ('paid','partially_refunded') AND COALESCE(json_extract(payment_result,'$.amount_refunded'),0)=?)
    ON CONFLICT(transaction_no) DO NOTHING`
    )
    .bind(
      id,
      source.userId,
      source.orderNo,
      key,
      ...totalParams,
      ...balanceParams,
      ...totalParams,
      ...balanceParams,
      ...balanceParams,
      ...totalParams,
      includeWaffo ? 'Waffo payment refund' : 'Annual payment refund',
      JSON.stringify({
        annualRefund: isMonthlyTrancheAnnual(source.productId),
        refundedAmount: refunded,
      }),
      now.getTime(),
      now.getTime(),
      source.orderNo,
      source.userId,
      previous
    );
  const updateGrants = binding
    .prepare(
      `UPDATE credit SET remaining_credits=remaining_credits-${deduct},updated_at=? WHERE order_no=? AND ${valid} AND EXISTS(SELECT 1 FROM credit WHERE id=?)`
    )
    .bind(
      ...deductionParams,
      now.getTime(),
      source.orderNo,
      ...balanceParams,
      id
    );
  const updateOrder = binding
    .prepare(
      `UPDATE "order" SET status=?,payment_result=?,updated_at=? WHERE order_no=? AND EXISTS(SELECT 1 FROM credit WHERE id=?)`
    )
    .bind(
      refunded >= paid ? 'refunded' : 'partially_refunded',
      JSON.stringify(charge),
      now.getTime(),
      source.orderNo,
      id
    );
  const [claim] = await binding.batch([insert, updateGrants, updateOrder]);
  if (includeWaffo && !claim.meta?.changes)
    throw new Error('Concurrent Waffo refund; retry');
  return true;
}
