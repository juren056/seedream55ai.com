import { createFileRoute } from '@tanstack/react-router';
import { and, desc, eq } from 'drizzle-orm';

import { getAuth } from '@/core/auth';
import { getAccountAccessState } from '@/core/auth/account-access';
import { readStatusAccess } from '@/core/auth/status-access';
import { db } from '@/core/db';
import { observeAccountNotification } from '@/core/notifications/account-state';
import { userSafetyState, userStatusAudit } from '@/config/db/schema';
import { getUserViolationCooldown } from '@/modules/images/content-safety';
import {
  effectiveGenerationStatus,
  unpackStatusReason,
  type PublicAccountStatus,
} from '@/lib/account-status-view';
import { respData, respErr } from '@/lib/resp';

async function GET({ request }: { request: Request }) {
  const headers = {
    'Cache-Control': 'private, no-store',
    'CDN-Cache-Control': 'no-store',
    Vary: 'Cookie',
  };
  try {
    const session = await getAuth().api.getSession({
      headers: request.headers,
    });
    const userId = session?.user?.id || (await readStatusAccess(request));
    if (!userId) return respErr('Unauthorized', { status: 401, headers });
    const now = new Date();
    const [account, cooldown, rows, audit] = await Promise.all([
      getAccountAccessState(userId),
      getUserViolationCooldown(userId),
      db()
        .select()
        .from(userSafetyState)
        .where(eq(userSafetyState.userId, userId))
        .limit(1),
      db()
        .select()
        .from(userStatusAudit)
        .where(
          and(
            eq(userStatusAudit.userId, userId),
            eq(userStatusAudit.scope, 'generation')
          )
        )
        .orderBy(desc(userStatusAudit.createdAt))
        .limit(1),
    ]);
    const state = rows[0];
    const generation = effectiveGenerationStatus(
      {
        status: state?.status || 'active',
        restrictedUntil: state?.restrictedUntil || null,
      },
      cooldown.restrictedUntil,
      now
    );
    const last = audit[0];
    if (
      generation.reason !== 'repeated_violations' &&
      last?.nextStatus === generation.status &&
      (!state || +last.createdAt >= +state.updatedAt - 2000)
    )
      generation.reason = unpackStatusReason(last.reason).publicReasonCode;
    const data: PublicAccountStatus = {
      serverNow: now.toISOString(),
      limitedAccess: !session?.user,
      account: {
        scope: 'account',
        status: account.status,
        until: account.suspendedUntil?.toISOString() || null,
        reason:
          account.reasonCode === 'repeated_confirmed_unsafe_image'
            ? 'repeated_violations'
            : unpackStatusReason(account.reason).publicReasonCode,
      },
      generation,
      canGenerate:
        account.status === 'active' &&
        ['active', 'warned'].includes(generation.status),
    };
    await observeAccountNotification(userId, data.account);
    await observeAccountNotification(userId, data.generation);
    return respData(data, { headers });
  } catch {
    return respErr('Unable to load account status', { status: 503, headers });
  }
}
export const Route = createFileRoute('/api/account-status')({
  server: { handlers: { GET } },
});
