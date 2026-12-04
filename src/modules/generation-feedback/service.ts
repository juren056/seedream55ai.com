import { and, asc, eq, isNull, ne } from 'drizzle-orm';

import { db } from '@/core/db';
import { configuredD1Binding } from '@/core/db/d1';
import {
  aiTask,
  generationFeedback,
  ticket,
  ticketMessage,
  user,
} from '@/config/db/schema';
import { CreditTransactionScene, grant } from '@/modules/credits/service';
import { feedbackQuality } from '@/lib/feedback-quality';
import { getUuid } from '@/lib/hash';

export const FEEDBACK_OPTIONS = [
  'great',
  'usable_with_edits',
  'prompt_mismatch',
  'detail_error',
  'too_slow',
  'credits_too_high',
  'moderation_issue',
  'other',
] as const;

export const FEEDBACK_SCENES = [
  'product_photo',
  'poster',
  'teaching_material',
  'social_media',
  'personal_creative',
  'other',
] as const;

export type FeedbackOption = (typeof FEEDBACK_OPTIONS)[number];
export type FeedbackScene = (typeof FEEDBACK_SCENES)[number];

type EligibilityParams = {
  userId: string;
  taskId: string;
  enabled: boolean;
  launchAt?: Date;
};

async function eligibleTask(params: EligibilityParams) {
  if (!params.enabled) return { eligible: false as const, reason: 'disabled' };

  const [account] = await db()
    .select({ emailVerified: user.emailVerified })
    .from(user)
    .where(eq(user.id, params.userId))
    .limit(1);
  if (!account?.emailVerified)
    return { eligible: false as const, reason: 'email_unverified' };

  const [existing] = await db()
    .select({ id: generationFeedback.id, status: generationFeedback.status })
    .from(generationFeedback)
    .where(
      and(
        eq(generationFeedback.userId, params.userId),
        isNull(generationFeedback.deletedAt)
      )
    )
    .limit(1);
  if (existing)
    return {
      eligible: false as const,
      reason: 'already_seen',
      status: existing.status,
    };

  const [task] = await db()
    .select({
      id: aiTask.id,
      userId: aiTask.userId,
      status: aiTask.status,
      taskResult: aiTask.taskResult,
      costCredits: aiTask.costCredits,
      model: aiTask.model,
      createdAt: aiTask.createdAt,
    })
    .from(aiTask)
    .where(eq(aiTask.id, params.taskId))
    .limit(1);

  if (!task || task.userId !== params.userId)
    return { eligible: false as const, reason: 'task_not_found' };
  if (task.status !== 'success' || !task.taskResult)
    return { eligible: false as const, reason: 'task_not_successful' };
  if (task.costCredits <= 0)
    return { eligible: false as const, reason: 'non_billable_task' };
  if (params.launchAt && task.createdAt < params.launchAt)
    return { eligible: false as const, reason: 'task_before_launch' };

  return { eligible: true as const, task };
}

export async function checkEligibility(params: EligibilityParams) {
  const result = await eligibleTask(params);
  return {
    eligible: result.eligible,
    reason: 'reason' in result ? result.reason : null,
  };
}

export async function isFirstSuccessfulImage(userId: string, taskId: string) {
  const [first] = await db()
    .select({ id: aiTask.id })
    .from(aiTask)
    .where(
      and(
        eq(aiTask.userId, userId),
        eq(aiTask.mediaType, 'image'),
        eq(aiTask.status, 'success'),
        ne(aiTask.taskResult, '')
      )
    )
    .orderBy(asc(aiTask.updatedAt), asc(aiTask.id))
    .limit(1);
  return first?.id === taskId;
}

export async function claimImpression(
  params: EligibilityParams & {
    modelId?: string;
    pagePath?: string;
    locale?: string;
    rewardCredits: number;
  }
) {
  const result = await eligibleTask(params);
  if (!result.eligible) return { show: false, reason: result.reason };

  try {
    const [row] = await db()
      .insert(generationFeedback)
      .values({
        id: getUuid(),
        userId: params.userId,
        taskId: result.task.id,
        status: 'shown',
        modelId: (params.modelId || result.task.model).slice(0, 191),
        pagePath: (params.pagePath || '').slice(0, 500),
        locale: (params.locale || 'en').slice(0, 20),
        usageScene: '',
        feedbackOption: '',
        customText: '',
        rewardTransactionNo: '',
        rewardCredits: params.rewardCredits,
        shownAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();
    return { show: true, feedbackId: row.id };
  } catch (error) {
    const [existing] = await db()
      .select({ id: generationFeedback.id })
      .from(generationFeedback)
      .where(
        and(
          eq(generationFeedback.userId, params.userId),
          isNull(generationFeedback.deletedAt)
        )
      )
      .limit(1);
    if (existing) return { show: false, reason: 'already_seen' };
    throw error;
  }
}

export async function dismissFeedback(params: {
  userId: string;
  taskId: string;
}) {
  const [row] = await db()
    .update(generationFeedback)
    .set({ status: 'dismissed', updatedAt: new Date() })
    .where(
      and(
        eq(generationFeedback.userId, params.userId),
        eq(generationFeedback.taskId, params.taskId),
        eq(generationFeedback.status, 'shown')
      )
    )
    .returning();
  return Boolean(row);
}

export async function submitFeedback(params: {
  userId: string;
  userEmail?: string;
  taskId: string;
  usageScene: FeedbackScene;
  feedbackOption: FeedbackOption;
  customText?: string;
  rewardValidDays: number;
}) {
  const customText = (params.customText || '').trim();

  return db().transaction(async (tx: any) => {
    const [feedback] = await tx
      .select()
      .from(generationFeedback)
      .where(
        and(
          eq(generationFeedback.userId, params.userId),
          eq(generationFeedback.taskId, params.taskId),
          isNull(generationFeedback.deletedAt)
        )
      )
      .limit(1);
    if (!feedback) throw new Error('Feedback invitation is unavailable');
    if (feedback.status === 'rewarded') {
      return {
        ticketId: feedback.ticketId,
        rewardCredits: feedback.rewardCredits,
        alreadyRewarded: true,
      };
    }
    if (feedback.status === 'pending')
      return {
        ticketId: feedback.ticketId,
        rewardCredits: feedback.rewardCredits,
        status: 'pending',
        alreadyRewarded: false,
      };
    if (feedback.status !== 'shown')
      throw new Error('Feedback invitation is no longer available');
    const quality = feedbackQuality(customText);
    if (quality) throw new Error(`feedback_quality_${quality}`);

    const now = new Date();
    const ticketId = getUuid();

    const metadata = JSON.stringify({
      source: 'first_generation_feedback',
      taskId: feedback.taskId,
      modelId: feedback.modelId,
      pagePath: feedback.pagePath,
      locale: feedback.locale,
      usageScene: params.usageScene,
      feedbackOption: params.feedbackOption,
      rewardCredits: feedback.rewardCredits,
      rewardValidDays: params.rewardValidDays,
      reviewPolicy: 'manual-v1',
      reviewStatus: 'pending',
    });
    const content = [
      `Usage scene: ${params.usageScene}`,
      `Feedback: ${params.feedbackOption}`,
      `Model: ${feedback.modelId || 'unknown'}`,
      `Task: ${feedback.taskId}`,
      customText ? `Comment: ${customText}` : 'Comment: (none)',
    ].join('\n');

    const binding = configuredD1Binding();
    if (binding) {
      const stamp = Math.floor(now.getTime() / 1000);
      await binding.batch([
        binding
          .prepare(
            `INSERT INTO ticket(id,user_id,title,status,category,metadata,created_at,updated_at) SELECT ?,?,'[Product feedback] First successful generation','open','feedback',?,?,? WHERE EXISTS(SELECT 1 FROM generation_feedback WHERE id=? AND status='shown')`
          )
          .bind(ticketId, params.userId, metadata, stamp, stamp, feedback.id),
        binding
          .prepare(
            `INSERT INTO ticket_message(id,ticket_id,user_id,role,content,attachments,created_at) SELECT ?,?,?,'user',?,'[]',? WHERE EXISTS(SELECT 1 FROM ticket WHERE id=?)`
          )
          .bind(getUuid(), ticketId, params.userId, content, stamp, ticketId),
        binding
          .prepare(
            `UPDATE generation_feedback SET status='pending',usage_scene=?,feedback_option=?,custom_text=?,ticket_id=?,submitted_at=?,updated_at=? WHERE id=? AND status='shown' AND EXISTS(SELECT 1 FROM ticket WHERE id=?)`
          )
          .bind(
            params.usageScene,
            params.feedbackOption,
            customText,
            ticketId,
            stamp,
            stamp,
            feedback.id,
            ticketId
          ),
      ]);
      const [saved] = await tx
        .select()
        .from(generationFeedback)
        .where(eq(generationFeedback.id, feedback.id))
        .limit(1);
      if (saved?.status !== 'pending')
        throw new Error('Feedback invitation is no longer available');
      return {
        ticketId: saved.ticketId,
        rewardCredits: saved.rewardCredits,
        status: 'pending',
        alreadyRewarded: false,
      };
    }

    await tx.insert(ticket).values({
      id: ticketId,
      userId: params.userId,
      title: '[Product feedback] First successful generation',
      status: 'open',
      category: 'feedback',
      metadata,
      createdAt: now,
      updatedAt: now,
    });
    await tx.insert(ticketMessage).values({
      id: getUuid(),
      ticketId,
      userId: params.userId,
      role: 'user',
      content,
      attachments: '[]',
      createdAt: now,
    });

    await tx
      .update(generationFeedback)
      .set({
        status: 'pending',
        usageScene: params.usageScene,
        feedbackOption: params.feedbackOption,
        customText,
        ticketId,
        rewardTransactionNo: null,
        submittedAt: now,
        rewardedAt: null,
        updatedAt: now,
      })
      .where(eq(generationFeedback.id, feedback.id));

    return {
      ticketId,
      rewardCredits: feedback.rewardCredits,
      status: 'pending',
      alreadyRewarded: false,
    };
  });
}

export async function feedbackForTicket(ticketId: string, ownerId?: string) {
  const [row] = await db()
    .select()
    .from(generationFeedback)
    .where(
      and(
        eq(generationFeedback.ticketId, ticketId),
        ownerId ? eq(generationFeedback.userId, ownerId) : undefined,
        isNull(generationFeedback.deletedAt)
      )
    )
    .limit(1);
  if (!row) return null;
  const [t] = await db()
    .select({ metadata: ticket.metadata })
    .from(ticket)
    .where(eq(ticket.id, ticketId))
    .limit(1);
  let note = '';
  try {
    const meta = JSON.parse(t?.metadata || '{}');
    if (meta.reviewStatus === row.status && typeof meta.reviewNote === 'string')
      note = meta.reviewNote;
  } catch {}
  return {
    status: row.status,
    rewardCredits: row.rewardCredits,
    customText: row.customText,
    note,
  };
}

export async function reviewFeedback(params: {
  ticketId: string;
  actorId: string;
  action: 'approve' | 'needs_changes' | 'reject' | 'supplement';
  text: string;
  ownerId?: string;
  expectedText?: string;
}) {
  return db().transaction(async (tx: any) => {
    const [row] = await tx
      .select()
      .from(generationFeedback)
      .where(
        and(
          eq(generationFeedback.ticketId, params.ticketId),
          isNull(generationFeedback.deletedAt)
        )
      )
      .limit(1);
    if (!row || (params.ownerId && row.userId !== params.ownerId))
      throw new Error('Feedback not found');
    if (row.status === 'rewarded') {
      if (params.action === 'approve' && !params.ownerId)
        return { status: 'rewarded', alreadyRewarded: true };
      throw new Error('Reward already issued');
    }
    if (
      params.expectedText !== undefined &&
      params.expectedText !== row.customText
    )
      throw new Error('Feedback changed; refresh before reviewing');
    if (!Number.isInteger(row.rewardCredits) || row.rewardCredits <= 0)
      throw new Error('Invalid reward amount');
    const supplement = params.action === 'supplement';
    if (supplement && (!params.ownerId || row.status !== 'needs_changes'))
      throw new Error('Supplement is not available');
    if (!supplement && row.status !== 'pending')
      throw new Error('Feedback is not awaiting review');
    if (supplement || params.action === 'approve') {
      const quality = feedbackQuality(
        supplement ? params.text : row.customText
      );
      if (quality) throw new Error(`feedback_quality_${quality}`);
    }
    if (!supplement && params.text.trim().length < 4)
      throw new Error('A review reason is required');
    const now = new Date();
    const status = supplement
      ? 'pending'
      : params.action === 'approve'
        ? 'rewarded'
        : params.action === 'reject'
          ? 'rejected'
          : 'needs_changes';
    const binding = configuredD1Binding();
    if (binding) return reviewFeedbackD1(binding, row, params, status, now);
    const [claimed] = await tx
      .update(generationFeedback)
      .set({
        status,
        updatedAt: now,
        ...(supplement
          ? { customText: params.text.trim(), submittedAt: now }
          : {}),
        ...(status === 'rewarded'
          ? {
              rewardedAt: now,
              rewardTransactionNo: `feedback:first-generation:${row.userId}`,
            }
          : {}),
      })
      .where(
        and(
          eq(generationFeedback.id, row.id),
          eq(generationFeedback.status, row.status),
          eq(generationFeedback.customText, row.customText)
        )
      )
      .returning();
    if (!claimed) throw new Error('Feedback changed; refresh before reviewing');
    const [ticketRow] = await tx
      .select()
      .from(ticket)
      .where(eq(ticket.id, params.ticketId))
      .limit(1);
    if (!ticketRow) throw new Error('Ticket not found');
    let metadata: Record<string, unknown> = {};
    try {
      metadata = JSON.parse(ticketRow.metadata || '{}');
    } catch {}
    if (status === 'rewarded') {
      const [owner] = await tx
        .select({ email: user.email })
        .from(user)
        .where(eq(user.id, row.userId))
        .limit(1);
      const days = Number(metadata.rewardValidDays);
      const validDays =
        Number.isInteger(days) && days >= 1 && days <= 365 ? days : 30;
      const expiresAt = new Date(now.getTime() + validDays * 86400000);
      await grant({
        userId: row.userId,
        userEmail: owner?.email || '',
        transactionNo: `feedback:first-generation:${row.userId}`,
        credits: row.rewardCredits,
        description: 'Product feedback reward',
        scene: CreditTransactionScene.REWARD,
        expiresAt,
        metadata: JSON.stringify({
          ...metadata,
          reviewedBy: params.actorId,
          reviewedAt: now.toISOString(),
        }),
        tx,
      });
    }
    await tx.insert(ticketMessage).values({
      id: getUuid(),
      ticketId: params.ticketId,
      userId: params.actorId,
      role: supplement ? 'user' : 'admin',
      content: supplement
        ? params.text.trim()
        : `[Feedback reward review: ${status}] ${params.text.trim()}`,
      attachments: '[]',
      createdAt: now,
    });
    await tx
      .update(ticket)
      .set({ updatedAt: now, ...(supplement ? { status: 'open' } : {}) })
      .where(eq(ticket.id, params.ticketId));
    return { status, alreadyRewarded: false };
  });
}

// D1's compatibility transaction callback is not an actual transaction. Use a
// single atomic batch for credit, audit and state changes on the deployed DB.
async function reviewFeedbackD1(
  binding: NonNullable<ReturnType<typeof configuredD1Binding>>,
  row: any,
  params: Parameters<typeof reviewFeedback>[0],
  status: string,
  now: Date
) {
  const [t] = await db()
    .select()
    .from(ticket)
    .where(eq(ticket.id, params.ticketId))
    .limit(1);
  if (!t) throw new Error('Ticket not found');
  let metadata: Record<string, unknown> = {};
  try {
    metadata = JSON.parse(t.metadata || '{}');
  } catch {}
  const days = Number(metadata.rewardValidDays);
  const validDays =
    Number.isInteger(days) && days >= 1 && days <= 365 ? days : 30;
  const stamp = now.getTime(),
    seconds = Math.floor(stamp / 1000),
    rewardId = getUuid();
  const transactionNo = `feedback:first-generation:${row.userId}`;
  const statements: any[] = [];
  const gate = `EXISTS (SELECT 1 FROM generation_feedback WHERE id=? AND status=? AND custom_text=?)`;
  if (status === 'rewarded') {
    const { freeCreditsBlocked } = await import('@/core/credit-geo');
    if (await freeCreditsBlocked(row.userId))
      throw new Error('This reward is unavailable');
    const balance = `COALESCE((SELECT SUM(remaining_credits) FROM credit WHERE user_id=? AND status='active' AND transaction_type='grant' AND remaining_credits>0 AND (transaction_scene IS NULL OR transaction_scene!='seedream_55_image_pack') AND (expires_at IS NULL OR expires_at>?)),0)`;
    statements.push(
      binding
        .prepare(
          `INSERT INTO credit (id,user_id,user_email,transaction_no,transaction_type,transaction_scene,credits,remaining_credits,balance_before,balance_after,description,expires_at,status,created_at,updated_at,metadata) SELECT ?,?,(SELECT email FROM user WHERE id=?),?,'grant','reward',?,?,${balance},${balance}+?,'Product feedback reward',?,'active',?,?,? WHERE ${gate} ON CONFLICT(transaction_no) DO NOTHING`
        )
        .bind(
          rewardId,
          row.userId,
          row.userId,
          transactionNo,
          row.rewardCredits,
          row.rewardCredits,
          row.userId,
          stamp,
          row.userId,
          stamp,
          row.rewardCredits,
          stamp + validDays * 86400000,
          stamp,
          stamp,
          JSON.stringify({
            ...metadata,
            reviewedBy: params.actorId,
            reviewedAt: now.toISOString(),
          }),
          row.id,
          row.status,
          row.customText
        )
    );
  }
  const rewardGate =
    status === 'rewarded' ? ` AND EXISTS(SELECT 1 FROM credit WHERE id=?)` : '';
  const args = status === 'rewarded' ? [rewardId] : [];
  statements.push(
    binding
      .prepare(
        `INSERT INTO ticket_message(id,ticket_id,user_id,role,content,attachments,created_at) SELECT ?,?,?,?,?, '[]',? WHERE ${gate}${rewardGate}`
      )
      .bind(
        getUuid(),
        params.ticketId,
        params.actorId,
        params.action === 'supplement' ? 'user' : 'admin',
        params.action === 'supplement'
          ? params.text.trim()
          : `[Feedback reward review: ${status}] ${params.text.trim()}`,
        seconds,
        row.id,
        row.status,
        row.customText,
        ...args
      )
  );
  statements.push(
    binding
      .prepare(
        `UPDATE ticket SET metadata=?, updated_at=? ${params.action === 'supplement' ? ", status='open'" : ''} WHERE id=? AND ${gate}${rewardGate}`
      )
      .bind(
        JSON.stringify({
          ...metadata,
          reviewStatus: status,
          reviewNote: params.text.trim(),
          reviewedBy: params.actorId,
          reviewedAt: now.toISOString(),
        }),
        seconds,
        params.ticketId,
        row.id,
        row.status,
        row.customText,
        ...args
      )
  );
  statements.push(
    binding
      .prepare(
        `UPDATE generation_feedback SET status=?,updated_at=?,custom_text=?,submitted_at=?,rewarded_at=?,reward_transaction_no=? WHERE id=? AND status=? AND custom_text=?${rewardGate}`
      )
      .bind(
        status,
        seconds,
        params.action === 'supplement' ? params.text.trim() : row.customText,
        params.action === 'supplement'
          ? seconds
          : row.submittedAt
            ? Math.floor(+row.submittedAt / 1000)
            : null,
        status === 'rewarded' ? seconds : null,
        status === 'rewarded' ? transactionNo : null,
        row.id,
        row.status,
        row.customText,
        ...args
      )
  );
  const result = await binding.batch(statements);
  if (!result.at(-1)?.meta?.changes) {
    const current = await feedbackForTicket(params.ticketId, params.ownerId);
    if (current?.status === 'rewarded' && params.action === 'approve')
      return { status: 'rewarded', alreadyRewarded: true };
    throw new Error('Feedback changed; refresh before reviewing');
  }
  return { status, alreadyRewarded: false };
}
