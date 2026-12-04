import { createFileRoute } from '@tanstack/react-router';
import { eq } from 'drizzle-orm';

import { db } from '@/core/db';
import { deliverBusinessNotices } from '@/core/notifications/events';
import {
  reconcileExpiryNotices,
  safelyReconcileBusinessNotices,
} from '@/core/notifications/reconcile';
import { reconcileAccountRecoveryNotices } from '@/core/notifications/recovery';
import { settleBackgroundTaskNotices } from '@/core/notifications/task-watch';
import { envConfigs } from '@/config';
import { config } from '@/config/db/schema';
import { settleAnnualCreditTranches } from '@/modules/credits/annual';
import { dispatchDueImages } from '@/modules/images/service';
import { verifyAnnualCronSignature } from '@/lib/annual-cron-auth';
import { respData, respErr } from '@/lib/resp';

async function POST({ request }: { request: Request }) {
  if (
    !(await verifyAnnualCronSignature(
      envConfigs.auth_secret,
      request.headers.get('x-annual-time') || '',
      request.headers.get('x-annual-signature') || ''
    ))
  )
    return respErr('Unauthorized', { status: 401 });
  if (request.headers.get('x-image-queue') === '1')
    return respData(await dispatchDueImages(), {
      headers: { 'Cache-Control': 'no-store' },
    });
  const cursorKey = 'annual_credit_cron_cursor';
  const [state] = await db()
    .select()
    .from(config)
    .where(eq(config.name, cursorKey))
    .limit(1);
  const result = await settleAnnualCreditTranches(
    undefined,
    new Date(),
    state?.value || undefined
  );
  await db()
    .insert(config)
    .values({ name: cursorKey, value: result.nextCursor || '' })
    .onConflictDoUpdate({
      target: config.name,
      set: { value: result.nextCursor || '' },
    });
  await safelyReconcileBusinessNotices();
  try {
    await reconcileAccountRecoveryNotices();
    await reconcileExpiryNotices();
    await settleBackgroundTaskNotices();
    await deliverBusinessNotices();
  } catch {
    console.warn('[notifications] scheduled delivery deferred');
  }
  return respData(
    { visited: result.visited, granted: result.granted },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
export const Route = createFileRoute('/api/internal/annual-credits')({
  server: { handlers: { POST } },
});
