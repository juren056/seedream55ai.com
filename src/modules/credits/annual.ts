import { and, asc, eq, gt, inArray, isNull, lte } from 'drizzle-orm';

import { db } from '@/core/db';
import { credit, order, subscription, user } from '@/config/db/schema';
import {
  ANNUAL_MONTHLY_PRODUCTS,
  annualTrancheNo,
  currentAnnualTranche,
  retainedAnnualFraction,
} from '@/lib/annual-credit-policy';

import { annualCreditInsert, annualD1 } from './annual-d1';
import { grant } from './service';

type TrancheParams = {
  userId: string;
  userEmail?: string;
  subscriptionNo: string;
  orderNo: string;
  periodStart: Date;
  periodEnd: Date;
  monthlyCredits: number;
  now?: Date;
  scene?: string;
  tx: any;
};

/** Called inside the paid order transaction. Month zero is the durable funding
 * marker for this exact paid year; an unpaid renewal has no such marker. */
export async function grantAnnualFirstTranche(params: TrancheParams) {
  const tranche = currentAnnualTranche(
    params.periodStart,
    params.periodEnd,
    params.now ?? new Date()
  );
  if (
    !tranche ||
    tranche.index !== 0 ||
    !Number.isSafeInteger(params.monthlyCredits) ||
    params.monthlyCredits <= 0
  )
    throw new Error('Invalid funded annual billing period');
  return grant({
    userId: params.userId,
    userEmail: params.userEmail,
    orderNo: params.orderNo,
    subscriptionNo: params.subscriptionNo,
    transactionNo: annualTrancheNo(
      params.subscriptionNo,
      params.periodStart,
      0
    ),
    credits: params.monthlyCredits,
    scene: params.scene ?? 'subscription',
    description: 'Annual subscription · monthly credits 1/12',
    expiresAt: tranche.expiresAt,
    metadata: JSON.stringify({
      kind: 'annual_monthly_v1',
      periodStart: params.periodStart.toISOString(),
      periodEnd: params.periodEnd.toISOString(),
      monthlyCredits: params.monthlyCredits,
      index: 0,
    }),
    tx: params.tx,
  });
}

async function settleSubscription(id: string, now: Date) {
  try {
    return await db().transaction(async (tx: any) => {
      const [initial] = await tx
        .select()
        .from(subscription)
        .where(eq(subscription.id, id))
        .limit(1);
      if (!initial) return false;
      const lock = tx
        .select({ id: user.id })
        .from(user)
        .where(eq(user.id, initial.userId))
        .limit(1);
      await (typeof lock.for === 'function' ? lock.for('update') : lock);
      const [sub] = await tx
        .select()
        .from(subscription)
        .where(eq(subscription.id, id))
        .limit(1);
      if (
        !sub ||
        !['active', 'pending_cancel'].includes(sub.status) ||
        !sub.currentPeriodStart ||
        !sub.currentPeriodEnd ||
        sub.deletedAt
      )
        return false;
      if (
        sub.canceledReasonType === 'refund' ||
        sub.canceledReasonType === 'payment_dispute'
      )
        return false;
      const tranche = currentAnnualTranche(
        sub.currentPeriodStart,
        sub.currentPeriodEnd,
        now
      );
      if (!tranche || tranche.index === 0) return false;
      const transactionNo = annualTrancheNo(
        sub.subscriptionNo,
        sub.currentPeriodStart,
        tranche.index
      );
      const [exists] = await tx
        .select({ id: credit.id })
        .from(credit)
        .where(eq(credit.transactionNo, transactionNo))
        .limit(1);
      if (exists) return false;
      const [funding] = await tx
        .select()
        .from(credit)
        .where(
          and(
            eq(
              credit.transactionNo,
              annualTrancheNo(sub.subscriptionNo, sub.currentPeriodStart, 0)
            ),
            eq(credit.userId, sub.userId)
          )
        )
        .limit(1);
      if (!funding?.orderNo) return false;
      const metadata = JSON.parse(funding.metadata || '{}');
      if (
        metadata.kind !== 'annual_monthly_v1' ||
        metadata.periodStart !== sub.currentPeriodStart.toISOString() ||
        metadata.periodEnd !== sub.currentPeriodEnd.toISOString()
      )
        return false;
      const [paid] = await tx
        .select()
        .from(order)
        .where(
          and(eq(order.orderNo, funding.orderNo), eq(order.userId, sub.userId))
        )
        .limit(1);
      if (!paid) return false;
      const amount = Math.floor(
        Number(metadata.monthlyCredits) *
          retainedAnnualFraction(paid.status, paid.paymentResult)
      );
      if (!Number.isSafeInteger(amount) || amount <= 0) return false;
      const binding = annualD1();
      if (binding) {
        const result = await binding.batch([
          annualCreditInsert(binding, {
            userId: sub.userId,
            userEmail: sub.userEmail || '',
            orderNo: paid.orderNo,
            subscriptionNo: sub.subscriptionNo,
            transactionNo,
            credits: amount,
            expiresAt: tranche.expiresAt,
            description: `Annual subscription · monthly credits ${tranche.index + 1}/12`,
            metadata: JSON.stringify({ ...metadata, index: tranche.index }),
            now,
            expectedOrderStatus: paid.status,
            expectedPaymentResult: paid.paymentResult || '',
          }),
        ]);
        return (result[0]?.meta?.changes ?? 0) > 0;
      }
      await grant({
        userId: sub.userId,
        userEmail: sub.userEmail || '',
        orderNo: paid.orderNo,
        subscriptionNo: sub.subscriptionNo,
        transactionNo,
        credits: amount,
        scene: 'subscription',
        description: `Annual subscription · monthly credits ${tranche.index + 1}/12`,
        expiresAt: tranche.expiresAt,
        metadata: JSON.stringify({
          ...metadata,
          index: tranche.index,
          baseMonthlyCredits: metadata.monthlyCredits,
        }),
        tx,
      });
      return true;
    });
  } catch (error) {
    // The deterministic unique ledger key is the final concurrent-delivery gate.
    if (
      error instanceof Error &&
      /unique constraint|duplicate key/i.test(error.message)
    )
      return false;
    throw error;
  }
}

/** Cron and account access share the same idempotent reconciliation. Missed,
 * expired monthly allotments never accumulate into a retroactive annual grant. */
export async function settleAnnualCreditTranches(
  userId?: string,
  now = new Date(),
  cursor?: string
) {
  const rows = await db()
    .select({ id: subscription.id })
    .from(subscription)
    .where(
      and(
        inArray(subscription.productId, [...ANNUAL_MONTHLY_PRODUCTS]),
        inArray(subscription.status, ['active', 'pending_cancel']),
        userId ? eq(subscription.userId, userId) : undefined,
        cursor ? gt(subscription.id, cursor) : undefined,
        lte(subscription.currentPeriodStart, now),
        gt(subscription.currentPeriodEnd, now),
        isNull(subscription.deletedAt)
      )
    )
    .orderBy(asc(subscription.id))
    .limit(userId ? 10 : 50);
  let granted = 0;
  for (const row of rows) if (await settleSubscription(row.id, now)) granted++;
  return {
    visited: rows.length,
    granted,
    nextCursor: !userId && rows.length === 50 ? rows[rows.length - 1].id : null,
  };
}
