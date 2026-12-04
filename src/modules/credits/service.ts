import {
  and,
  asc,
  desc,
  eq,
  gt,
  isNull,
  like,
  lte,
  ne,
  or,
  sql,
  sum,
} from 'drizzle-orm';

import { getRegistrationRewards } from '@/core/auth/registration-rewards';
import {
  freeCreditsBlocked,
  FreeCreditsUnavailable,
  isFreeCreditScene,
} from '@/core/credit-geo';
import { creditHistory } from '@/core/credits/history';
import { settleCreditRefund } from '@/core/credits/refunds';
import { insertGuardedReward } from '@/core/credits/reward-abuse';
import { db } from '@/core/db';
import { configuredD1Binding } from '@/core/db/d1';
import { publishBusinessNotice } from '@/core/notifications/events';
import { envConfigs } from '@/config';
import { credit, order, user } from '@/config/db/schema';
import { getSnowId, getUuid } from '@/lib/hash';
import { GOOGLE_BINDING_REWARDS_ENABLED } from '@/lib/registration-rewards';
import { SEEDREAM_IMAGE_PACK } from '@/lib/seedream-image-pack';
import { noticeGrantKind } from '@/lib/system-notifications';

// --- Enums ---

export enum CreditStatus {
  ACTIVE = 'active',
  REVERSED = 'reversed',
  EXPIRED = 'expired',
  DELETED = 'deleted',
}

export enum CreditTransactionType {
  GRANT = 'grant',
  CONSUME = 'consume',
}

export enum CreditTransactionScene {
  PAYMENT = 'payment',
  SUBSCRIPTION = 'subscription',
  RENEWAL = 'renewal',
  SIGNUP = 'signup',
  GIFT = 'gift',
  REWARD = 'reward',
  REFUND = 'refund',
  EXPIRATION = 'expiration',
}

type NewCredit = typeof credit.$inferInsert;

async function lockCreditAccount(executor: any, userId: string) {
  const query = executor
    .select({ id: user.id })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);

  if (typeof query.for === 'function') {
    await query.for('update');
  } else {
    await query;
  }
}

function forUpdate(query: any) {
  return typeof query.for === 'function' ? query.for('update') : query;
}

export function calculateExpirationBalanceSnapshots(
  spendableBalance: number,
  amounts: number[]
) {
  let runningBalance =
    spendableBalance +
    amounts.reduce((total, amount) => total + Math.max(0, amount), 0);

  return amounts.map((rawAmount) => {
    const amount = Math.max(0, rawAmount);
    const balanceBefore = runningBalance;
    const balanceAfter = balanceBefore - amount;
    runningBalance = balanceAfter;
    return { amount, balanceBefore, balanceAfter };
  });
}

// --- Expiration ---

export function calculateCreditExpirationTime(params: {
  creditsValidDays: number;
  currentPeriodEnd?: Date;
}): Date | null {
  const { creditsValidDays, currentPeriodEnd } = params;

  // Subscription credits always follow the paid billing period, even when a
  // separate valid-day value is not configured on the catalog product.
  if (currentPeriodEnd) {
    return new Date(currentPeriodEnd.getTime());
  }

  if (!creditsValidDays || creditsValidDays <= 0) {
    return null; // never expires
  }

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + creditsValidDays);
  return expiresAt;
}

function validCreditConditions(userId: string, now = new Date()) {
  return and(
    eq(credit.userId, userId),
    eq(credit.transactionType, CreditTransactionType.GRANT),
    eq(credit.status, CreditStatus.ACTIVE),
    or(
      isNull(credit.transactionScene),
      ne(credit.transactionScene, SEEDREAM_IMAGE_PACK.scene)
    ),
    gt(credit.remainingCredits, 0),
    or(isNull(credit.expiresAt), gt(credit.expiresAt, now))
  );
}

export async function getSeedreamPackImages(userId: string) {
  if (envConfigs.database_provider !== 'd1') return 0;
  const [row] = await db()
    .select({ total: sum(credit.remainingCredits) })
    .from(credit)
    .innerJoin(order, eq(credit.orderNo, order.orderNo))
    .where(
      and(
        eq(credit.userId, userId),
        eq(credit.transactionScene, SEEDREAM_IMAGE_PACK.scene),
        eq(credit.transactionType, CreditTransactionType.GRANT),
        eq(credit.status, CreditStatus.ACTIVE),
        isNull(credit.deletedAt),
        gt(credit.remainingCredits, 0),
        sql`${order.status} IN ('paid','partially_refunded')`
      )
    );
  return Math.floor(
    Number(row?.total ?? 0) / SEEDREAM_IMAGE_PACK.creditsPerImage
  );
}

function paidCreditSource() {
  return sql`${credit.transactionScene} in ('payment', 'subscription', 'renewal')`;
}

export async function getPaidCreditBalance(
  userId: string,
  now = new Date(),
  executor = db()
) {
  const [row] = await executor
    .select({ total: sum(credit.remainingCredits) })
    .from(credit)
    .where(and(validCreditConditions(userId, now), paidCreditSource()));
  return Number(row?.total ?? 0);
}

async function getBalanceWithExecutor(
  executor: any,
  userId: string,
  now = new Date()
): Promise<number> {
  const [result] = await executor
    .select({ total: sum(credit.remainingCredits) })
    .from(credit)
    .where(validCreditConditions(userId, now));

  return Number.parseInt(String(result?.total ?? '0'), 10) || 0;
}

async function settleExpiredCreditsWithExecutor(
  executor: any,
  userId: string,
  now = new Date()
) {
  const expiredQuery = executor
    .select()
    .from(credit)
    .where(
      and(
        eq(credit.userId, userId),
        eq(credit.transactionType, CreditTransactionType.GRANT),
        eq(credit.status, CreditStatus.ACTIVE),
        gt(credit.remainingCredits, 0),
        lte(credit.expiresAt, now)
      )
    )
    .orderBy(asc(credit.expiresAt), asc(credit.createdAt));
  const expiredGrants = await forUpdate(expiredQuery);

  if (!expiredGrants.length) return;

  const spendableBalance = await getBalanceWithExecutor(executor, userId, now);
  const snapshots = calculateExpirationBalanceSnapshots(
    spendableBalance,
    expiredGrants.map((item: NewCredit) => item.remainingCredits || 0)
  );

  for (const [index, item] of expiredGrants.entries()) {
    const { amount, balanceBefore, balanceAfter } = snapshots[index];
    if (!amount) continue;

    await executor
      .update(credit)
      .set({
        remainingCredits: 0,
        status: CreditStatus.EXPIRED,
      })
      .where(eq(credit.id, item.id));
    await executor.insert(credit).values({
      id: getUuid(),
      userId,
      userEmail: item.userEmail || '',
      orderNo: item.orderNo || '',
      subscriptionNo: item.subscriptionNo || '',
      transactionNo: `expire:${item.transactionNo}`,
      transactionType: CreditTransactionType.CONSUME,
      transactionScene: CreditTransactionScene.EXPIRATION,
      credits: -amount,
      remainingCredits: balanceAfter,
      balanceBefore,
      balanceAfter,
      status: CreditStatus.ACTIVE,
      description: 'Credits expired',
      metadata: JSON.stringify({ expiredCreditId: item.id }),
    });
  }
}

// --- Balance ---

export async function getBalance(userId: string): Promise<number> {
  await (await import('./annual')).settleAnnualCreditTranches(userId);
  return db().transaction(async (tx: any) => {
    await lockCreditAccount(tx, userId);
    await settleExpiredCreditsWithExecutor(tx, userId);
    return getBalanceWithExecutor(tx, userId);
  });
}

export type CreditBalanceBreakdown = {
  balance: number;
  subscriptionCredits: number;
  purchasedCredits: number;
  promotionalCredits: number;
  nextExpiresAt: Date | null;
};

/** Return a user-facing balance split without changing the credit ledger. */
export async function getBalanceBreakdown(
  userId: string
): Promise<CreditBalanceBreakdown> {
  await (await import('./annual')).settleAnnualCreditTranches(userId);
  const grants = await db().transaction(async (tx: any) => {
    await lockCreditAccount(tx, userId);
    await settleExpiredCreditsWithExecutor(tx, userId);
    return tx
      .select({
        transactionScene: credit.transactionScene,
        remainingCredits: credit.remainingCredits,
        expiresAt: credit.expiresAt,
      })
      .from(credit)
      .where(validCreditConditions(userId));
  });

  let subscriptionCredits = 0;
  let purchasedCredits = 0;
  let promotionalCredits = 0;
  let nextExpiresAt: Date | null = null;

  for (const item of grants) {
    const amount = Math.max(0, item.remainingCredits || 0);
    if (
      item.transactionScene === CreditTransactionScene.SUBSCRIPTION ||
      item.transactionScene === CreditTransactionScene.RENEWAL
    ) {
      subscriptionCredits += amount;
    } else if (item.transactionScene === CreditTransactionScene.PAYMENT) {
      purchasedCredits += amount;
    } else {
      promotionalCredits += amount;
    }

    if (
      item.expiresAt &&
      (!nextExpiresAt || item.expiresAt.getTime() < nextExpiresAt.getTime())
    ) {
      nextExpiresAt = item.expiresAt;
    }
  }

  return {
    balance: subscriptionCredits + purchasedCredits + promotionalCredits,
    subscriptionCredits,
    purchasedCredits,
    promotionalCredits,
    nextExpiresAt,
  };
}

// --- Grant ---

export async function grant(params: {
  userId: string;
  userEmail?: string;
  transactionNo?: string;
  credits: number;
  description?: string;
  orderNo?: string;
  subscriptionNo?: string;
  scene?: string;
  expiresAt?: Date | null;
  metadata?: string;
  tx?: any;
}) {
  const amount = Math.floor(params.credits);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('Credits to grant must be a positive integer');
  }

  const execute = async (executor: any) => {
    if (
      isFreeCreditScene(params.scene) &&
      (await freeCreditsBlocked(
        params.userId,
        executor,
        Boolean(params.transactionNo?.startsWith('signup-v2:'))
      ))
    )
      throw new FreeCreditsUnavailable();
    await lockCreditAccount(executor, params.userId);
    await settleExpiredCreditsWithExecutor(executor, params.userId);
    const balanceBefore = await getBalanceWithExecutor(executor, params.userId);
    const newCredit: NewCredit = {
      id: getUuid(),
      userId: params.userId,
      userEmail: params.userEmail || '',
      transactionNo: params.transactionNo || getSnowId(),
      transactionType: CreditTransactionType.GRANT,
      transactionScene: params.scene || CreditTransactionScene.GIFT,
      credits: amount,
      remainingCredits: amount,
      balanceBefore,
      balanceAfter: balanceBefore + amount,
      status: CreditStatus.ACTIVE,
      description: params.description || 'Grant credit',
      orderNo: params.orderNo || '',
      subscriptionNo: params.subscriptionNo || '',
      expiresAt: params.expiresAt !== undefined ? params.expiresAt : null,
      metadata: params.metadata || '',
    };

    const automaticSignup = params.transactionNo?.startsWith('signup-v2:');
    const automaticCheckIn = params.description === 'Daily check-in reward';
    if (
      envConfigs.database_provider === 'd1' &&
      (automaticSignup || automaticCheckIn)
    )
      await insertGuardedReward(newCredit, automaticCheckIn);
    else await executor.insert(credit).values(newCredit);
    return newCredit;
  };

  if (params.tx) return execute(params.tx);
  const result = await db().transaction(execute);
  await publishBusinessNotice({
    userId: result.userId,
    type: 'credits_received',
    sourceId: result.id,
    payload: {
      grantKind: noticeGrantKind(result.transactionScene),
      credits: result.credits,
      until: result.expiresAt?.toISOString() || null,
      reference: result.transactionNo,
    },
  });
  return result;
}

/** Idempotent grant for retries from webhooks and growth flows. */
export async function grantOnce(
  params: Parameters<typeof grant>[0] & { transactionNo: string }
) {
  const [existing] = await db()
    .select()
    .from(credit)
    .where(eq(credit.transactionNo, params.transactionNo))
    .limit(1);
  if (existing) return existing;
  try {
    return await grant(params);
  } catch (error) {
    const [raced] = await db()
      .select()
      .from(credit)
      .where(eq(credit.transactionNo, params.transactionNo))
      .limit(1);
    if (raced) return raced;
    throw error;
  }
}

const DAILY_CHECK_IN_REWARDS = [3, 4, 4, 5, 5, 6, 6] as const;

function checkInDateKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

function checkInTransactionNo(userId: string, dateKey: string) {
  return `checkin:${userId}:${dateKey}`;
}

export type DailyCheckInState = {
  claimedToday: boolean;
  streak: number;
  cycleDay: number;
  nextReward: number;
  cycleTotal: number;
  cycleRewards: number[];
  history: Array<{ date: string; reward: number }>;
};

type DailyCheckInLedgerRow = Pick<
  typeof credit.$inferSelect,
  'transactionNo' | 'credits' | 'metadata'
>;

/** Read the current UTC-based daily reward streak from the credit ledger. */
export async function getDailyCheckInState(
  userId: string,
  now = new Date()
): Promise<DailyCheckInState> {
  const rows = (await db()
    .select({
      transactionNo: credit.transactionNo,
      credits: credit.credits,
      metadata: credit.metadata,
    })
    .from(credit)
    .where(
      and(
        eq(credit.userId, userId),
        eq(credit.transactionType, CreditTransactionType.GRANT),
        eq(credit.transactionScene, CreditTransactionScene.REWARD),
        like(credit.transactionNo, `checkin:${userId}:%`)
      )
    )
    .orderBy(desc(credit.createdAt))
    .limit(14)) as DailyCheckInLedgerRow[];

  const claimedDates = new Set(
    rows
      .map((item) => item.transactionNo.split(':').at(-1) || '')
      .filter(Boolean)
  );
  const todayKey = checkInDateKey(now);
  const claimedToday = claimedDates.has(todayKey);
  let streak = 0;
  const cursor = new Date(now);
  cursor.setUTCHours(0, 0, 0, 0);
  if (!claimedToday) cursor.setUTCDate(cursor.getUTCDate() - 1);

  while (streak < 14 && claimedDates.has(checkInDateKey(cursor))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  const rewardIndex = claimedToday
    ? Math.max(0, (streak - 1) % DAILY_CHECK_IN_REWARDS.length)
    : streak % DAILY_CHECK_IN_REWARDS.length;
  const activeCycleDay = claimedToday
    ? ((Math.max(streak, 1) - 1) % DAILY_CHECK_IN_REWARDS.length) + 1
    : streak % DAILY_CHECK_IN_REWARDS.length;
  const latestRecordedCycleDay = (() => {
    try {
      const value = Number(JSON.parse(rows[0]?.metadata || '{}')?.streakDay);
      return Number.isInteger(value) && value >= 1 && value <= 7 ? value : 0;
    } catch {
      return 0;
    }
  })();

  // Keep the most recently completed cycle days visible after a missed day.
  // The consecutive streak may correctly reset to zero, but hiding every
  // previously checked day makes the progress row contradict the ledger and
  // the history shown immediately below it. A new claim starts at day one and
  // replaces this retained display progress through its stored streakDay.
  const cycleDay = activeCycleDay || latestRecordedCycleDay;

  return {
    claimedToday,
    streak,
    cycleDay,
    nextReward: DAILY_CHECK_IN_REWARDS[rewardIndex],
    cycleTotal: DAILY_CHECK_IN_REWARDS.reduce(
      (total, value) => total + value,
      0
    ),
    cycleRewards: [...DAILY_CHECK_IN_REWARDS],
    history: rows.map((item) => ({
      date: item.transactionNo.split(':').at(-1) || '',
      reward: item.credits,
    })),
  };
}

/** Claim one idempotent daily reward. A full seven-day cycle grants 33 credits. */
export async function claimDailyCheckIn(params: {
  userId: string;
  userEmail?: string;
  now?: Date;
}) {
  const now = params.now ?? new Date();
  const before = await getDailyCheckInState(params.userId, now);
  if (before.claimedToday) return { claimed: false, reward: 0, ...before };

  const reward = before.nextReward;
  const expiresAt = new Date(now.getTime() + 30 * 86_400_000);
  await grantOnce({
    userId: params.userId,
    userEmail: params.userEmail,
    transactionNo: checkInTransactionNo(params.userId, checkInDateKey(now)),
    credits: reward,
    scene: CreditTransactionScene.REWARD,
    description: 'Daily check-in reward',
    expiresAt,
    metadata: JSON.stringify({ streakDay: (before.streak % 7) + 1 }),
  });

  const after = await getDailyCheckInState(params.userId, now);
  return { claimed: true, reward, ...after };
}

// --- Consume (FIFO with batching) ---

export async function consume(params: {
  userId: string;
  userEmail?: string;
  credits: number;
  scene?: string;
  description?: string;
  metadata?: string;
  paidOnly?: boolean;
  tx?: any;
}): Promise<{ success: boolean; consumedCredit?: any }> {
  const {
    userId,
    userEmail,
    credits: requestedAmount,
    scene,
    description,
    metadata,
    tx,
  } = params;
  const amount = Math.floor(requestedAmount);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('Credits to consume must be a positive integer');
  }
  const now = new Date();

  const execute = async (tx: any) => {
    await lockCreditAccount(tx, userId);
    await settleExpiredCreditsWithExecutor(tx, userId, now);
    // 1. Check balance
    const balanceBefore = await getBalanceWithExecutor(tx, userId, now);

    if (
      balanceBefore < amount ||
      (params.paidOnly &&
        (await getPaidCreditBalance(userId, now, tx)) < amount)
    ) {
      return { success: false };
    }

    // 2. FIFO consumption with batching
    let remainingToConsume = amount;
    const batchSize = 1000;
    const maxBatches = 10;
    let batchNo = 0;
    const consumedItems: any[] = [];

    while (remainingToConsume > 0 && batchNo < maxBatches) {
      const batchQuery = tx
        .select()
        .from(credit)
        .where(
          and(
            eq(credit.userId, userId),
            eq(credit.transactionType, CreditTransactionType.GRANT),
            eq(credit.status, CreditStatus.ACTIVE),
            gt(credit.remainingCredits, 0),
            or(
              isNull(credit.transactionScene),
              ne(credit.transactionScene, SEEDREAM_IMAGE_PACK.scene)
            ),
            params.paidOnly ? paidCreditSource() : undefined,
            or(isNull(credit.expiresAt), gt(credit.expiresAt, now))
          )
        )
        // Expiring grants are consumed first. Never-expiring grants sort last.
        .orderBy(
          sql`${credit.expiresAt} is null`,
          asc(credit.expiresAt),
          asc(credit.createdAt)
        )
        .limit(batchSize);
      const batchCredits = await forUpdate(batchQuery);

      if (!batchCredits || batchCredits.length === 0) break;

      for (const item of batchCredits) {
        if (remainingToConsume <= 0) break;
        const toConsume = Math.min(remainingToConsume, item.remainingCredits);

        await tx
          .update(credit)
          .set({ remainingCredits: item.remainingCredits - toConsume })
          .where(eq(credit.id, item.id));

        consumedItems.push({
          creditId: item.id,
          transactionNo: item.transactionNo,
          creditsConsumed: toConsume,
          creditsBefore: item.remainingCredits,
          creditsAfter: item.remainingCredits - toConsume,
        });

        remainingToConsume -= toConsume;
      }

      batchNo++;
    }

    if (remainingToConsume > 0) {
      throw new Error('Failed to consume the full credit amount');
    }

    // Snapshot the user's total spendable balance after every source grant has
    // been updated. Keeping this query in the same transaction makes the
    // history row match the balance users actually had after this operation.
    const balanceAfter = await getBalanceWithExecutor(tx, userId, now);

    // 3. Create consumption record
    const consumedCredit: NewCredit = {
      id: getUuid(),
      userId,
      userEmail: userEmail || '',
      transactionNo: getSnowId(),
      transactionType: CreditTransactionType.CONSUME,
      transactionScene: scene || '',
      status: CreditStatus.ACTIVE,
      description: description || '',
      credits: -amount,
      remainingCredits: balanceAfter,
      balanceBefore,
      balanceAfter,
      consumedDetail: JSON.stringify(consumedItems),
      metadata: metadata || '',
    };
    await tx.insert(credit).values(consumedCredit);

    return { success: true, consumedCredit };
  };

  if (tx) return execute(tx);
  return db().transaction(execute);
}

// --- Revoke (restore credits from a consumed record) ---

export async function revoke(consumeCreditId: string, tx?: any) {
  return settleCreditRefund({ debitId: consumeCreditId, executor: tx });
}

/**
 * Remove unused credits that came from a specific paid order. This is used for
 * refunds and disputes so unrelated signup gifts or top-ups are never touched.
 */
export async function revokeByOrder(params: {
  orderNo: string;
  credits: number;
  scene: 'refund' | 'dispute';
  description: string;
}) {
  const amount = Math.max(0, Math.floor(params.credits));
  if (!amount) return { revoked: 0, shortfall: 0 };

  return db().transaction(async (tx: any) => {
    const now = new Date();
    const [owner] = await tx
      .select({ userId: credit.userId })
      .from(credit)
      .where(
        and(
          eq(credit.orderNo, params.orderNo),
          eq(credit.transactionType, CreditTransactionType.GRANT),
          eq(credit.status, CreditStatus.ACTIVE),
          gt(credit.remainingCredits, 0),
          or(isNull(credit.expiresAt), gt(credit.expiresAt, now))
        )
      )
      .limit(1);
    if (!owner) return { revoked: 0, shortfall: amount };

    await lockCreditAccount(tx, owner.userId);

    const grantsQuery = tx
      .select()
      .from(credit)
      .where(
        and(
          eq(credit.orderNo, params.orderNo),
          eq(credit.transactionType, CreditTransactionType.GRANT),
          eq(credit.status, CreditStatus.ACTIVE),
          gt(credit.remainingCredits, 0),
          or(isNull(credit.expiresAt), gt(credit.expiresAt, now))
        )
      )
      .orderBy(asc(credit.createdAt));
    const grants = await forUpdate(grantsQuery);

    let remaining = amount;
    const consumedItems: any[] = [];
    for (const item of grants) {
      if (remaining <= 0) break;
      const deducted = Math.min(remaining, item.remainingCredits);
      await tx
        .update(credit)
        .set({ remainingCredits: item.remainingCredits - deducted })
        .where(eq(credit.id, item.id));
      consumedItems.push({
        creditId: item.id,
        transactionNo: item.transactionNo,
        creditsConsumed: deducted,
        creditsBefore: item.remainingCredits,
        creditsAfter: item.remainingCredits - deducted,
      });
      remaining -= deducted;
    }

    const revoked = amount - remaining;
    if (revoked > 0) {
      const balanceAfter = await getBalanceWithExecutor(tx, grants[0].userId);
      await tx.insert(credit).values({
        id: getUuid(),
        userId: grants[0].userId,
        userEmail: grants[0].userEmail || '',
        orderNo: params.orderNo,
        transactionNo: getSnowId(),
        transactionType: CreditTransactionType.CONSUME,
        transactionScene: params.scene,
        credits: -revoked,
        remainingCredits: balanceAfter,
        balanceBefore: balanceAfter + revoked,
        balanceAfter,
        status: CreditStatus.ACTIVE,
        description: params.description,
        consumedDetail: JSON.stringify(consumedItems),
      });
    }

    return { revoked, shortfall: remaining };
  });
}

/** Remove only unused welcome credits from an abusive signup. */
export async function revokeSignupCreditsForAbuse(params: {
  userId: string;
  userEmail?: string;
}) {
  return db().transaction(async (tx: any) => {
    const now = new Date();
    await lockCreditAccount(tx, params.userId);

    const grantsQuery = tx
      .select()
      .from(credit)
      .where(
        and(
          eq(credit.userId, params.userId),
          eq(credit.transactionType, CreditTransactionType.GRANT),
          eq(credit.transactionScene, CreditTransactionScene.SIGNUP),
          eq(credit.status, CreditStatus.ACTIVE),
          gt(credit.remainingCredits, 0),
          or(isNull(credit.expiresAt), gt(credit.expiresAt, now))
        )
      )
      .orderBy(asc(credit.createdAt));
    const grants = await forUpdate(grantsQuery);
    if (!grants.length) return { revoked: 0 };

    const balanceBefore = await getBalanceWithExecutor(tx, params.userId, now);
    const consumedItems = [];
    let revoked = 0;
    for (const item of grants) {
      const deducted = Math.max(0, item.remainingCredits);
      if (!deducted) continue;
      await tx
        .update(credit)
        .set({ remainingCredits: 0 })
        .where(eq(credit.id, item.id));
      consumedItems.push({
        creditId: item.id,
        transactionNo: item.transactionNo,
        creditsConsumed: deducted,
        creditsBefore: item.remainingCredits,
        creditsAfter: 0,
      });
      revoked += deducted;
    }

    if (revoked > 0) {
      const balanceAfter = await getBalanceWithExecutor(tx, params.userId, now);
      await tx.insert(credit).values({
        id: getUuid(),
        userId: params.userId,
        userEmail: params.userEmail || grants[0].userEmail || '',
        transactionNo: getSnowId(),
        transactionType: CreditTransactionType.CONSUME,
        transactionScene: 'admin_deduct',
        credits: -revoked,
        remainingCredits: balanceAfter,
        balanceBefore,
        balanceAfter,
        status: CreditStatus.ACTIVE,
        description: 'Disposable-email signup abuse cleanup',
        consumedDetail: JSON.stringify(consumedItems),
      });
    }

    return { revoked };
  });
}

/** Restore a temporary dispute deduction when Stripe closes the dispute as won. */
export async function restoreOrderDisputeCredits(orderNo: string) {
  const rows = await db()
    .select({ id: credit.id })
    .from(credit)
    .where(
      and(
        eq(credit.orderNo, orderNo),
        eq(credit.transactionType, CreditTransactionType.CONSUME),
        eq(credit.transactionScene, 'dispute'),
        eq(credit.status, CreditStatus.ACTIVE)
      )
    );

  for (const row of rows) await revoke(row.id);
}

// --- Auto-grant for new user ---

export async function welcomeTrialNeedsChallenge(_userId: string) {
  // Registration rewards no longer require a post-registration challenge.
  return false;
}

/** New registrations only. Each reward has its own unique ledger transaction. */
export async function welcomeRewardForGoogleLink(
  userId: string,
  _configs: Record<string, string>
) {
  if (!GOOGLE_BINDING_REWARDS_ENABLED || (await freeCreditsBlocked(userId)))
    return { status: 'unavailable' as const, credits: 0 };
  const [signup] = await db()
    .select()
    .from(credit)
    .where(eq(credit.transactionNo, `signup-v2:${userId}`))
    .limit(1);
  if (!signup) return { status: 'unavailable' as const, credits: 0 };
  const [bonus] = await db()
    .select()
    .from(credit)
    .where(eq(credit.transactionNo, `google-verification-v2:${userId}`))
    .limit(1);
  const rewards = await getRegistrationRewards();
  return {
    status: bonus ? ('claimed' as const) : ('available' as const),
    credits: bonus ? bonus.credits : rewards.googleCredits,
    signupCredits: signup.credits,
    validDays: rewards.validDays,
  };
}

export async function grantForNewUser(params: {
  userId: string;
  configs: Record<string, string>;
  verifiedChallenge?: string;
  registration?: boolean;
}) {
  // Only the registration hook enrolls an account; login/verification never enrolls old users.
  if (!params.registration) return;
  if (await freeCreditsBlocked(params.userId, db(), true)) return;
  const [owner] = await db()
    .select()
    .from(user)
    .where(eq(user.id, params.userId))
    .limit(1);
  if (!owner) return;
  const rewards = await getRegistrationRewards();
  return grantOnce({
    userId: owner.id,
    userEmail: owner.email,
    transactionNo: `signup-v2:${owner.id}`,
    credits: rewards.signupCredits,
    scene: 'signup_v2',
    description: 'Registration reward',
    expiresAt: calculateCreditExpirationTime({
      creditsValidDays: rewards.validDays,
    }),
  });
}

/** Call only after the server has verified Google token claims and matched the user's email. */
export async function grantGoogleVerificationReward(userId: string) {
  if (!GOOGLE_BINDING_REWARDS_ENABLED) return;
  if (await freeCreditsBlocked(userId)) return;
  const [signup] = await db()
    .select()
    .from(credit)
    .where(eq(credit.transactionNo, `signup-v2:${userId}`))
    .limit(1);
  if (!signup) return;
  const [owner] = await db()
    .select()
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);
  if (!owner?.emailVerified) return;
  const rewards = await getRegistrationRewards();
  return grantOnce({
    userId,
    userEmail: owner.email,
    transactionNo: `google-verification-v2:${userId}`,
    credits: rewards.googleCredits,
    scene: 'google_verification_v2',
    description: 'Google email verification reward',
    expiresAt: calculateCreditExpirationTime({
      creditsValidDays: rewards.validDays,
    }),
  });
}

// --- History ---

export async function getHistory(userId: string, limit = 50) {
  return (await creditHistory({ userId, pageSize: limit })).items;
}
