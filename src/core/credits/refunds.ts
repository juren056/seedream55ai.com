import { and, eq, gt, inArray, isNull, like, or, sql } from 'drizzle-orm';

import { db } from '@/core/db';
import { configuredD1Binding } from '@/core/db/d1';
import { publishBusinessNotice } from '@/core/notifications/events';
import { aiTask, credit, user } from '@/config/db/schema';
import { getUuid } from '@/lib/hash';
import { SEEDREAM_IMAGE_PACK } from '@/lib/seedream-image-pack';

type TaskUpdate = { id: string; values: Partial<typeof aiTask.$inferInsert> };

/** One final refund per debit. Spendable lots retain their original funding identity. */
export async function settleCreditRefund(input: {
  debitId: string;
  amount?: number;
  task?: TaskUpdate;
  executor?: any;
  /** Batch refunds historically retain even expired deadlines; ordinary refunds keep their existing seven-day recovery rule. */
  preserveExpiredSources?: boolean;
}) {
  const execute = async (executor: any) => {
    let query = executor
      .select()
      .from(credit)
      .where(eq(credit.id, input.debitId))
      .limit(1);
    let [debit] = await query;
    if (!debit || debit.transactionType !== 'consume')
      throw new Error('Refund debit missing');
    const owner = executor
      .select({ id: user.id })
      .from(user)
      .where(eq(user.id, debit.userId));
    await (typeof owner.for === 'function' ? owner.for('update') : owner);
    query = executor
      .select()
      .from(credit)
      .where(eq(credit.id, input.debitId))
      .limit(1);
    [debit] = await (typeof query.for === 'function'
      ? query.for('update')
      : query);
    if (debit.status !== 'active') return { restored: 0 };
    if (input.task) {
      const [task] = await executor
        .select()
        .from(aiTask)
        .where(eq(aiTask.id, input.task.id))
        .limit(1);
      if (!task || task.userId !== debit.userId)
        throw new Error('Refund task owner mismatch');
      if (!['pending', 'processing'].includes(task.status))
        return { restored: 0 };
    }
    const allocations = JSON.parse(debit.consumedDetail || '[]') as Array<{
      creditId: string;
      creditsConsumed: number;
    }>;
    const total = allocations.reduce((n, lot) => n + lot.creditsConsumed, 0);
    const amount = input.amount ?? Math.abs(debit.credits);
    if (
      !Number.isSafeInteger(amount) ||
      amount < 0 ||
      amount > total ||
      allocations.some(
        (lot) =>
          !Number.isSafeInteger(lot.creditsConsumed) || lot.creditsConsumed <= 0
      ) ||
      new Set(allocations.map((lot) => lot.creditId)).size !==
        allocations.length
    )
      throw new Error('Invalid refund allocation');
    const terminal = input.task
      ? db()
          .update(aiTask)
          .set(input.task.values)
          .where(
            and(
              eq(aiTask.id, input.task.id),
              inArray(aiTask.status, ['pending', 'processing'])
            )
          )
      : undefined;
    const binding = configuredD1Binding();
    if (!amount) {
      if (terminal) {
        if (binding) {
          const q = terminal.toSQL();
          await binding.batch([binding.prepare(q.sql).bind(...q.params)]);
        } else
          await executor
            .update(aiTask)
            .set(input.task!.values)
            .where(eq(aiTask.id, input.task!.id));
      }
      return { restored: 0 };
    }
    // Never silently complete a historical partially written refund.
    const prior = await executor
      .select({ id: credit.id })
      .from(credit)
      .where(like(credit.transactionNo, `restore:${debit.transactionNo}:%`))
      .limit(1);
    if (prior.length) {
      const [fresh] = await executor
        .select({ status: credit.status })
        .from(credit)
        .where(eq(credit.id, debit.id))
        .limit(1);
      if (fresh && fresh.status !== 'active') return { restored: 0 };
      throw new Error('Existing refund requires reconciliation');
    }
    let left = amount;
    const plan: Array<{ id: string; amount: number }> = [];
    for (const lot of [...allocations].reverse()) {
      const value = Math.min(left, lot.creditsConsumed);
      if (value) plan.push({ id: lot.creditId, amount: value });
      left -= value;
    }
    if (left) throw new Error('Incomplete refund allocation');
    const now = new Date();
    const status =
      amount === Math.abs(debit.credits) ? 'reversed' : 'partially_refunded';
    const metadata = JSON.stringify({
      ...JSON.parse(debit.metadata || '{}'),
      refundedCredits: amount,
      refundTaskId: input.task?.id ?? null,
    });
    if (binding) {
      const guard = `EXISTS(SELECT 1 FROM credit WHERE id=?1 AND status='active') AND (?2 IS NULL OR EXISTS(SELECT 1 FROM ai_task WHERE id=?2 AND status IN ('pending','processing')))`;
      const statements = [
        binding
          .prepare(
            `
        WITH raw_plan AS (SELECT json_extract(value,'$.id') id,json_extract(value,'$.amount') amount,CAST(key AS INTEGER) ordinal FROM json_each(?3)),
        sources AS MATERIALIZED (SELECT s.*,p.amount,p.ordinal,
          CASE WHEN s.expires_at IS NOT NULL AND s.expires_at<=?6 AND ?9>0 THEN ?6+?9 ELSE s.expires_at END refund_expiry
          FROM raw_plan p JOIN credit s ON s.id=p.id AND s.user_id=?4),
        plan AS (SELECT *,CASE WHEN refund_expiry IS NULL OR refund_expiry>?6 THEN amount ELSE 0 END available,
          COALESCE(SUM(CASE WHEN refund_expiry IS NULL OR refund_expiry>?6 THEN amount ELSE 0 END) OVER(ORDER BY ordinal ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING),0) preceding FROM sources),
        snapshot AS MATERIALIZED (SELECT COALESCE(SUM(remaining_credits),0) balance FROM credit WHERE user_id=?4 AND transaction_type='grant' AND status='active'
          AND transaction_scene IS NOT ?5 AND remaining_credits>0 AND (expires_at IS NULL OR expires_at>?6))
        INSERT INTO credit(id,user_id,user_email,order_no,subscription_no,transaction_no,transaction_type,transaction_scene,
          credits,remaining_credits,balance_before,balance_after,status,description,expires_at,metadata,created_at,updated_at)
        SELECT 'refund:'||?1||':'||p.id,?4,COALESCE(NULLIF(?7,''),p.user_email),p.order_no,p.subscription_no,
          'restore:'||?8||':'||p.id,'grant',p.transaction_scene,p.amount,p.amount,b.balance+p.preceding,b.balance+p.preceding+p.available,
          'active','Credits restored after failed task',p.refund_expiry,
          json_object('restoredFromConsumeId',?1,'restoredFromCreditId',p.id,'taskId',?2,'refundVersion',2),?6,?6
        FROM plan p CROSS JOIN snapshot b WHERE ${guard}
      `
          )
          .bind(
            debit.id,
            input.task?.id ?? null,
            JSON.stringify(plan),
            debit.userId,
            SEEDREAM_IMAGE_PACK.scene,
            now.getTime(),
            debit.userEmail || '',
            debit.transactionNo,
            input.preserveExpiredSources ? 0 : 604800000
          ),
        binding
          .prepare(
            `SELECT CASE WHEN NOT (${guard}) OR
        (SELECT COALESCE(SUM(credits),0) FROM credit WHERE transaction_no LIKE ?3)=?4
        THEN 1 ELSE json('refund allocation mismatch') END`
          )
          .bind(
            debit.id,
            input.task?.id ?? null,
            `restore:${debit.transactionNo}:%`,
            amount
          ),
        binding
          .prepare(
            `UPDATE credit SET status=?3,metadata=?4,updated_at=?5 WHERE id=?1 AND ${guard}`
          )
          .bind(
            debit.id,
            input.task?.id ?? null,
            status,
            metadata,
            now.getTime()
          ),
      ];
      if (terminal) {
        const guardedTerminal = db()
          .update(aiTask)
          .set(input.task!.values)
          .where(
            and(
              eq(aiTask.id, input.task!.id),
              inArray(aiTask.status, ['pending', 'processing']),
              sql`EXISTS(SELECT 1 FROM credit WHERE id=${debit.id} AND status=${status} AND json_extract(metadata,'$.refundTaskId')=${input.task!.id})`
            )
          )
          .toSQL();
        statements.push(
          binding.prepare(guardedTerminal.sql).bind(...guardedTerminal.params)
        );
      }
      const result = await binding.batch(statements);
      return { restored: result[0]?.meta?.changes ? amount : 0 };
    }
    const [balance] = await executor
      .select({
        value: sql<number>`COALESCE(SUM(${credit.remainingCredits}),0)`,
      })
      .from(credit)
      .where(
        and(
          eq(credit.userId, debit.userId),
          eq(credit.transactionType, 'grant'),
          eq(credit.status, 'active'),
          sql`(${credit.transactionScene} IS NULL OR ${credit.transactionScene} != ${SEEDREAM_IMAGE_PACK.scene})`,
          sql`${credit.remainingCredits}>0`,
          or(isNull(credit.expiresAt), gt(credit.expiresAt, now))
        )
      );
    let running = Number(balance.value);
    for (const lot of plan) {
      const [source] = await executor
        .select()
        .from(credit)
        .where(and(eq(credit.id, lot.id), eq(credit.userId, debit.userId)))
        .limit(1);
      if (!source) throw new Error('Refund source missing');
      const expiresAt =
        source.expiresAt &&
        source.expiresAt <= now &&
        !input.preserveExpiredSources
          ? new Date(now.getTime() + 604800000)
          : source.expiresAt;
      const available = !expiresAt || expiresAt > now ? lot.amount : 0;
      await executor.insert(credit).values({
        id: getUuid(),
        userId: debit.userId,
        userEmail: debit.userEmail || source.userEmail,
        orderNo: source.orderNo,
        subscriptionNo: source.subscriptionNo,
        transactionNo: `restore:${debit.transactionNo}:${source.id}`,
        transactionType: 'grant',
        transactionScene: source.transactionScene,
        credits: lot.amount,
        remainingCredits: lot.amount,
        balanceBefore: running,
        balanceAfter: running + available,
        status: 'active',
        description: 'Credits restored after failed task',
        expiresAt,
        metadata: JSON.stringify({
          restoredFromConsumeId: debit.id,
          restoredFromCreditId: source.id,
          taskId: input.task?.id,
          refundVersion: 2,
        }),
        createdAt: now,
        updatedAt: now,
      });
      running += available;
    }
    await executor
      .update(credit)
      .set({ status, metadata, updatedAt: now })
      .where(eq(credit.id, debit.id));
    if (input.task)
      await executor
        .update(aiTask)
        .set(input.task.values)
        .where(eq(aiTask.id, input.task.id));
    return { restored: amount };
  };
  if (input.executor) return execute(input.executor);
  const result = await db().transaction(execute);
  if (result.restored > 0) {
    try {
      const [debit] = await db()
        .select()
        .from(credit)
        .where(eq(credit.id, input.debitId))
        .limit(1);
      if (debit)
        await publishBusinessNotice({
          userId: debit.userId,
          type: 'credits_refunded',
          sourceId: debit.id,
          payload: { credits: result.restored, reference: debit.transactionNo },
        });
    } catch {
      console.warn('[notifications] refund delivery deferred');
    }
  }
  return result;
}
