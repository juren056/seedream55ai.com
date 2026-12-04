import { and, desc, eq, gt, gte, inArray, ne } from 'drizzle-orm';

import {
  moderateConfiguredInput,
  type ImageModerationConfig,
} from '@/core/ai/image-moderation';
import { type ModerationResult } from '@/core/ai/moderation';
import { assertAccountAccessAllowed } from '@/core/auth/account-access';
import { db } from '@/core/db';
import { observeAccountNotification } from '@/core/notifications/account-state';
import {
  creativeAssetId,
  signCreativeAssetUrl,
} from '@/core/storage/creative-assets';
import {
  aiTask,
  apikey,
  session,
  userAccountState,
  userSafetyState,
  userStatusAudit,
} from '@/config/db/schema';
import { effectiveGenerationStatus } from '@/lib/account-status-view';
import { classifyProviderPolicy } from '@/lib/content-policy-category';
import { getUuid } from '@/lib/hash';
import {
  isExplicitProviderViolation,
  violationCooldown,
} from '@/lib/violation-cooldown';

export type SafetySeverity = 'none' | 'medium' | 'high' | 'critical';
export type SafetyDecision = {
  allowed: boolean;
  category: string;
  severity: SafetySeverity;
  confidence: number;
  source: 'local_rule' | 'external' | 'provider' | 'none';
  reviewStatus: 'not_required' | 'pending' | 'confirmed';
  publicMessage: string;
  reasonCode?: string;
  labels?: ModerationResult['labels'];
};

type AutomatedSafetyReviewInput = Pick<
  SafetyDecision,
  'allowed' | 'category' | 'severity' | 'confidence' | 'source'
>;

/**
 * Applying account penalties requires stronger evidence than blocking one
 * request. Ambiguous or single-provider signals are automatically resolved as
 * block-without-strike so they cannot punish a normal user or create a queue.
 */
export function automatedSafetyReviewStatus(
  decision: AutomatedSafetyReviewInput,
  options: { corroborated?: boolean } = {}
): 'not_required' | 'confirmed' {
  if (decision.allowed) return 'not_required';

  const category = decision.category.toLowerCase();
  const sexualCategory =
    category === 'sexual' ||
    category === 'sexual_explicit' ||
    category === 'sexual_minors' ||
    category === 'sexualized_exposure';

  if (decision.source === 'local_rule') {
    if (
      decision.severity === 'critical' &&
      decision.confidence >= 98 &&
      category === 'sexual_minors'
    ) {
      return 'confirmed';
    }
    if (
      decision.severity === 'high' &&
      decision.confidence >= 96 &&
      category === 'sexual_explicit'
    ) {
      return 'confirmed';
    }
    return 'not_required';
  }

  if (decision.source === 'external') {
    if (
      sexualCategory &&
      decision.confidence >= 99 &&
      (decision.severity === 'high' || decision.severity === 'critical')
    ) {
      return 'confirmed';
    }

    if (
      options.corroborated &&
      sexualCategory &&
      decision.confidence >= 90 &&
      (decision.severity === 'high' || decision.severity === 'critical')
    ) {
      return 'confirmed';
    }
  }

  return 'not_required';
}

const ALLOWED: SafetyDecision = {
  allowed: true,
  category: '',
  severity: 'none',
  confidence: 0,
  source: 'none',
  reviewStatus: 'not_required',
  publicMessage: '',
};

function pointsFor(severity: SafetySeverity) {
  if (severity === 'critical') return 70;
  if (severity === 'high') return 35;
  if (severity === 'medium') return 10;
  return 0;
}

async function writeSafetyState(params: {
  userId: string;
  points: number;
  warningCount: number;
  lastCategory: string;
}) {
  const now = new Date();
  let status = params.points > 0 ? 'warned' : 'active';
  let restrictedUntil: Date | null = null;
  if (params.points >= 100) {
    status = 'suspended';
    restrictedUntil = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  } else if (params.points >= 70) {
    status = 'restricted';
    restrictedUntil = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  } else if (params.points >= 30) {
    status = 'restricted';
    restrictedUntil = new Date(now.getTime() + 60 * 60 * 1000);
  }

  const [existing] = await db()
    .select({ userId: userSafetyState.userId, status: userSafetyState.status })
    .from(userSafetyState)
    .where(eq(userSafetyState.userId, params.userId))
    .limit(1);
  const data = {
    status: existing?.status === 'banned' ? 'banned' : status,
    strikePoints: params.points,
    warningCount: params.warningCount,
    restrictedUntil: existing?.status === 'banned' ? null : restrictedUntil,
    lastViolationAt: params.points > 0 ? now : null,
    lastCategory: params.lastCategory,
    updatedAt: now,
  };
  if (existing) {
    await db()
      .update(userSafetyState)
      .set(data)
      .where(
        and(
          eq(userSafetyState.userId, params.userId),
          ne(userSafetyState.status, 'banned')
        )
      );
  } else {
    await db()
      .insert(userSafetyState)
      .values({
        userId: params.userId,
        ...data,
        createdAt: now,
      });
  }
  return { status: data.status, restrictedUntil: data.restrictedUntil };
}

/** Only confirmed image outputs count. Input blocks and detector outages do not. */
export function countsAsConfirmedUnsafeImage(task: {
  mediaType: string;
  safetyAction: string;
  safetyStatus: string;
  safetyReviewStatus: string;
  safetyCategory: string;
}) {
  return (
    task.mediaType === 'image' &&
    task.safetyAction === 'output_quarantined' &&
    task.safetyStatus === 'blocked' &&
    task.safetyReviewStatus === 'confirmed' &&
    task.safetyCategory !== 'moderation_unavailable'
  );
}

async function enforceRepeatedUnsafeImageBan(userId: string) {
  await db().transaction(async (tx: any) => {
    // Serialize output callbacks for one user on the existing safety-state row.
    await tx
      .update(userSafetyState)
      .set({ updatedAt: new Date() })
      .where(eq(userSafetyState.userId, userId));
    // A deliberate administrator reset starts a new counting period.
    const [reset] = await tx
      .select({ createdAt: userStatusAudit.createdAt })
      .from(userStatusAudit)
      .where(
        and(
          eq(userStatusAudit.userId, userId),
          eq(userStatusAudit.scope, 'generation'),
          eq(userStatusAudit.nextStatus, 'active')
        )
      )
      .orderBy(desc(userStatusAudit.createdAt))
      .limit(1);
    const outputs = await tx
      .select({
        mediaType: aiTask.mediaType,
        safetyAction: aiTask.safetyAction,
        safetyStatus: aiTask.safetyStatus,
        safetyReviewStatus: aiTask.safetyReviewStatus,
        safetyCategory: aiTask.safetyCategory,
      })
      .from(aiTask)
      .where(
        and(
          eq(aiTask.userId, userId),
          eq(aiTask.safetyAction, 'output_quarantined'),
          eq(aiTask.mediaType, 'image'),
          eq(aiTask.safetyStatus, 'blocked'),
          eq(aiTask.safetyReviewStatus, 'confirmed'),
          ne(aiTask.safetyCategory, 'moderation_unavailable'),
          ...(reset ? [gt(aiTask.createdAt, reset.createdAt)] : [])
        )
      )
      .limit(3);
    const violations = outputs.filter(countsAsConfirmedUnsafeImage);
    if (violations.length < 3) return;

    const now = new Date();
    const [account] = await tx
      .select()
      .from(userAccountState)
      .where(eq(userAccountState.userId, userId))
      .limit(1);
    const values = {
      status: 'banned',
      reasonCode: 'repeated_confirmed_unsafe_image',
      reason: 'Repeated confirmed unsafe image outputs.',
      suspendedUntil: null,
      changedBy: null,
      version: (account?.version ?? 0) + 1,
      updatedAt: now,
    };
    if (account?.status !== 'banned') {
      if (account)
        await tx
          .update(userAccountState)
          .set(values)
          .where(eq(userAccountState.userId, userId));
      else await tx.insert(userAccountState).values({ userId, ...values });
      await tx.insert(userStatusAudit).values({
        id: getUuid(),
        userId,
        actorUserId: 'system',
        scope: 'account',
        previousStatus: account?.status ?? 'active',
        nextStatus: 'banned',
        reasonCode: values.reasonCode,
        reason: values.reason,
        effectiveUntil: null,
        requestId: '',
      });
    }
    await tx
      .update(userSafetyState)
      .set({ status: 'banned', restrictedUntil: null, updatedAt: now })
      .where(eq(userSafetyState.userId, userId));
    await tx.delete(session).where(eq(session.userId, userId));
    await tx
      .update(apikey)
      .set({ status: 'disabled' })
      .where(and(eq(apikey.userId, userId), eq(apikey.status, 'active')));
  });
}

export async function recalculateUserSafety(userId: string) {
  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const rows = await db()
    .select({
      severity: aiTask.safetySeverity,
      category: aiTask.safetyCategory,
      reviewStatus: aiTask.safetyReviewStatus,
      source: aiTask.safetySource,
      createdAt: aiTask.createdAt,
    })
    .from(aiTask)
    .where(
      and(
        eq(aiTask.userId, userId),
        eq(aiTask.safetyStatus, 'blocked'),
        gte(aiTask.createdAt, cutoff)
      )
    )
    .orderBy(desc(aiTask.createdAt));
  const counted = (
    rows as Array<{
      severity: string;
      category: string;
      reviewStatus: string;
      source: string;
      createdAt: Date;
    }>
  ).filter((row) => row.reviewStatus === 'confirmed');
  const points = counted.reduce(
    (total, row) => total + pointsFor(row.severity as SafetySeverity),
    0
  );
  const state = await writeSafetyState({
    userId,
    points,
    warningCount: counted.length,
    lastCategory: counted[0]?.category || '',
  });
  await enforceRepeatedUnsafeImageBan(userId);
  const [current] = await db()
    .select()
    .from(userSafetyState)
    .where(eq(userSafetyState.userId, userId))
    .limit(1);
  const result =
    current?.status === 'banned'
      ? { status: 'banned', restrictedUntil: null }
      : state;
  await observeAccountNotification(
    userId,
    effectiveGenerationStatus(result, null, new Date())
  );
  return result;
}

export async function assertUserSafetyAllowed(userId: string) {
  await assertAccountAccessAllowed(userId);
  const [state] = await db()
    .select()
    .from(userSafetyState)
    .where(eq(userSafetyState.userId, userId))
    .limit(1);
  if (state?.status === 'banned') {
    throw new Error('Image and video generation is disabled for this account.');
  }
  const cooldown = await getUserViolationCooldown(userId);
  if (cooldown.restrictedUntil) {
    const existingUntil =
      state?.restrictedUntil &&
      (state.status === 'restricted' || state.status === 'suspended')
        ? new Date(state.restrictedUntil).getTime()
        : 0;
    const effectiveUntil = new Date(
      Math.max(cooldown.restrictedUntil.getTime(), existingUntil)
    );
    await observeAccountNotification(userId, {
      scope: 'generation',
      status: 'restricted',
      until: effectiveUntil.toISOString(),
      reason: 'repeated_violations',
    });
    throw new Error(
      `Generation is temporarily restricted until ${effectiveUntil.toISOString()} after repeated content policy violations. No credits were charged. Contact support if you believe this is a mistake.`
    );
  }
  if (!state) return;
  const until = state.restrictedUntil
    ? new Date(state.restrictedUntil).getTime()
    : null;
  if (
    (state.status === 'restricted' || state.status === 'suspended') &&
    until &&
    until <= Date.now()
  ) {
    await db()
      .update(userSafetyState)
      .set({ status: 'active', restrictedUntil: null })
      .where(eq(userSafetyState.userId, userId));
    await observeAccountNotification(userId, {
      scope: 'generation',
      status: 'active',
      until: null,
      reason: 'content_policy',
    });
    return;
  }
  if (state.status === 'banned') {
    throw new Error('Image and video generation is disabled for this account.');
  }
  if (state.status === 'restricted' || state.status === 'suspended') {
    const suffix = state.restrictedUntil
      ? ` until ${new Date(state.restrictedUntil).toISOString()}`
      : '';
    throw new Error(
      `Generation is temporarily restricted${suffix}. Review the content policy or contact support if you believe this is a mistake.`
    );
  }
}

export async function moderateAndEnforce(params: {
  userId: string;
  prompt: string;
  imageUrls?: string[];
  mediaType: string;
  model: string;
  moderation?: ImageModerationConfig;
}) {
  await assertUserSafetyAllowed(params.userId);
  // Text is passed unchanged to configured external moderation and the provider.
  // Do not classify or reject it with local keyword rules.
  let decision: SafetyDecision = ALLOWED;
  if (params.moderation) {
    // New references use ordinary uploads. Historical drafts and generated
    // assets still require owner-checked, short-lived access for the detector.
    // Never make their underlying storage public or persist the signed URL.
    const imageUrls = await Promise.all(
      (params.imageUrls || []).map(async (url) => {
        const id = creativeAssetId(url);
        return id ? signCreativeAssetUrl(id, params.userId) : url;
      })
    );
    const external = await moderateConfiguredInput(params.moderation, {
      text: params.prompt,
      imageUrls,
    });
    if (external)
      decision = resolveExternalInputModeration(
        external,
        Boolean(params.imageUrls?.length)
      );
  }
  if (decision.allowed) return decision;

  const technicalFailure = decision.category === 'moderation_unavailable';
  const reviewStatus = technicalFailure
    ? 'not_required'
    : automatedSafetyReviewStatus(decision);
  const now = new Date();
  await db()
    .insert(aiTask)
    .values({
      id: getUuid(),
      userId: params.userId,
      mediaType: params.mediaType,
      provider: 'safety',
      model: params.model,
      prompt: params.prompt,
      options: params.imageUrls?.length
        ? JSON.stringify({ image_urls: params.imageUrls })
        : null,
      status: 'failed',
      taskResult: JSON.stringify({
        errorMessage: decision.publicMessage,
        errorCode: technicalFailure
          ? 'MODERATION_UNAVAILABLE'
          : 'CONTENT_POLICY_BLOCKED',
        moderationReasonCode: decision.reasonCode || '',
        ...(decision.labels ? { moderationCategories: decision.labels } : {}),
      }),
      costCredits: 0,
      safetyStatus: technicalFailure ? 'review' : 'blocked',
      safetyCategory: decision.category,
      safetySeverity: technicalFailure ? 'none' : decision.severity,
      safetySource: decision.source,
      safetyConfidence: decision.confidence,
      safetyReviewStatus: reviewStatus,
      safetyAction: technicalFailure
        ? 'moderation_retry_required'
        : 'request_blocked',
      createdAt: now,
      updatedAt: now,
    });
  if (reviewStatus === 'confirmed') {
    await recalculateUserSafety(params.userId);
  }
  throw new Error(decision.publicMessage);
}

export function resolveExternalInputModeration(
  external: ModerationResult,
  hasReferenceImages: boolean
): SafetyDecision {
  if (external.decision === 'allow') return ALLOWED;

  // Local high-confidence rules already ran. A text-only request should not be
  // treated as a policy violation merely because an optional second opinion
  // timed out or returned a low-confidence review signal.
  if (
    external.decision === 'review' &&
    external.category !== 'moderation_unavailable'
  ) {
    return ALLOWED;
  }
  if (external.decision === 'review' && !hasReferenceImages) return ALLOWED;

  const unavailable = external.category === 'moderation_unavailable';
  return {
    allowed: false,
    category: external.category,
    severity: unavailable ? 'none' : external.severity,
    confidence: external.confidence,
    source: 'external',
    reviewStatus: 'pending',
    reasonCode: external.reasonCode,
    labels: external.labels,
    publicMessage: unavailable
      ? 'Generation with reference images is temporarily unavailable while the safety check recovers. No credits were charged, and this is not counted as a policy violation.'
      : external.decision === 'block'
        ? 'This request may violate the content policy. It was blocked before generation and no credits were charged.'
        : 'This reference-image request needs an additional safety review. No credits were charged.',
  };
}

/**
 * A detector outage is an infrastructure condition, not evidence that the
 * generated image is unsafe. The upstream Fal request still has its own
 * safety checker enabled, so an unavailable optional second opinion must not
 * turn an otherwise successful generation into a policy failure.
 */
export function shouldQuarantineGeneratedOutput(
  decision: ModerationResult | null
) {
  return Boolean(
    decision &&
    decision.category !== 'moderation_unavailable' &&
    decision.decision !== 'allow'
  );
}

export function providerSafetyMetadata(message: string) {
  if (!isExplicitProviderViolation(message)) {
    return null;
  }
  return {
    safetyStatus: 'blocked',
    safetyCategory: classifyProviderPolicy(message),
    safetySeverity: 'medium',
    safetySource: 'provider',
    safetyConfidence: 50,
    // A provider error string is one source only. Block the task without
    // adding permanent strike points. Explicit repeat blocks can trigger a temporary cooldown.
    safetyReviewStatus: 'not_required',
    safetyAction: 'provider_blocked',
  };
}

/** Read the same durable cooldown for a whole admin page in two queries. */
export async function getUserViolationCooldowns(
  userIds: string[],
  now = Date.now()
) {
  const ids = [...new Set(userIds)];
  const result = new Map<string, ReturnType<typeof violationCooldown>>();
  if (!ids.length) return result;
  const resets = await db()
    .select({ userId: userStatusAudit.userId, at: userStatusAudit.createdAt })
    .from(userStatusAudit)
    .where(
      and(
        inArray(userStatusAudit.userId, ids),
        eq(userStatusAudit.scope, 'generation'),
        eq(userStatusAudit.nextStatus, 'active')
      )
    )
    .orderBy(desc(userStatusAudit.createdAt));
  const resetAt = new Map<string, number>();
  for (const reset of resets) {
    if (!resetAt.has(reset.userId))
      resetAt.set(reset.userId, new Date(reset.at).getTime());
  }
  const rows = await db()
    .select({
      userId: aiTask.userId,
      id: aiTask.id,
      at: aiTask.createdAt,
      review: aiTask.safetyReviewStatus,
      category: aiTask.safetyCategory,
      source: aiTask.safetySource,
      result: aiTask.taskResult,
    })
    .from(aiTask)
    .where(
      and(
        inArray(aiTask.userId, ids),
        eq(aiTask.safetyStatus, 'blocked'),
        gte(aiTask.createdAt, new Date(now - 48 * 60 * 60_000))
      )
    );
  const events = new Map<string, Array<{ id: string; at: number }>>();
  for (const row of rows) {
    const at = new Date(row.at).getTime();
    if (
      at <= (resetAt.get(row.userId) ?? -Infinity) ||
      row.review === 'false_positive' ||
      row.category === 'moderation_unavailable'
    )
      continue;
    let counted = row.review === 'confirmed';
    if (!counted && row.source === 'provider') {
      try {
        const data = JSON.parse(row.result || '{}');
        counted = isExplicitProviderViolation(
          String(data.errorMessage || data.error || '')
        );
      } catch {
        /* Malformed provider data is not violation evidence. */
      }
    }
    if (counted) {
      const userEvents = events.get(row.userId) ?? [];
      userEvents.push({ id: row.id, at });
      events.set(row.userId, userEvents);
    }
  }
  for (const id of ids)
    result.set(id, violationCooldown(events.get(id) ?? [], now));
  return result;
}

export async function getUserViolationCooldown(
  userId: string,
  now = Date.now()
) {
  return (await getUserViolationCooldowns([userId], now)).get(userId)!;
}

export async function reviewSafetyTask(params: {
  taskId: string;
  action: 'confirm' | 'false_positive' | 'release_account';
  actorUserId: string;
}) {
  const [task] = await db()
    .select()
    .from(aiTask)
    .where(eq(aiTask.id, params.taskId))
    .limit(1);
  if (!task || task.safetyStatus !== 'blocked') {
    throw new Error('Safety event not found');
  }
  if (params.action === 'release_account') {
    const [state] = await db()
      .select()
      .from(userSafetyState)
      .where(eq(userSafetyState.userId, task.userId))
      .limit(1);
    if (state?.status === 'banned') {
      throw new Error(
        'Use user status management to restore both account and generation access.'
      );
    }
    await writeSafetyState({
      userId: task.userId,
      points: 0,
      warningCount: 0,
      lastCategory: '',
    });
    await db()
      .insert(userStatusAudit)
      .values({
        id: getUuid(),
        userId: task.userId,
        actorUserId: params.actorUserId,
        scope: 'generation',
        previousStatus: state?.status ?? 'active',
        nextStatus: 'active',
        reasonCode: 'admin_safety_reset',
        reason: 'Administrator reset generation safety restrictions.',
        effectiveUntil: null,
        requestId: '',
      });
    return { userId: task.userId, status: 'active' };
  }
  await db()
    .update(aiTask)
    .set({
      safetyReviewStatus:
        params.action === 'confirm' ? 'confirmed' : 'false_positive',
    })
    .where(eq(aiTask.id, task.id));
  const state = await recalculateUserSafety(task.userId);
  return { userId: task.userId, ...state };
}
