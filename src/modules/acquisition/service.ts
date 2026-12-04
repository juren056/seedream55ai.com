import { and, eq, isNull, sql, type SQL } from 'drizzle-orm';

import { db } from '@/core/db';
import { envConfigs } from '@/config';
import {
  user,
  userAcquisition,
  type UserAcquisition,
} from '@/config/db/schema';
import {
  acquisitionChannels,
  acquisitionTouch,
  acquisitionTouchSchema,
  type AcquisitionCookie,
  type AcquisitionView,
} from '@/lib/acquisition';

export function acquisitionMethod(request?: Request) {
  const path = request ? new URL(request.url).pathname : '';
  if (/one-tap/.test(path)) return 'google';
  const provider = path.match(/\/callback\/(google|github)(?:\/|$)/)?.[1];
  return provider || (/email/.test(path) ? 'email' : 'unknown');
}
export function acquisitionView(
  row: UserAcquisition | null
): AcquisitionView | null {
  if (!row) return null;
  return {
    first: acquisitionTouchSchema.parse(JSON.parse(row.firstTouch)),
    last: acquisitionTouchSchema.parse(JSON.parse(row.lastTouch)),
    signupPath: row.signupPath,
    signupMethod: row.signupMethod,
    status: row.status,
  };
}
export async function bindAcquisition(
  userId: string,
  state: AcquisitionCookie | null,
  method: string
) {
  const [existing] = await db()
    .select()
    .from(userAcquisition)
    .where(eq(userAcquisition.userId, userId))
    .limit(1);
  if (existing) return existing;
  const unknown = acquisitionTouch({ path: '/', referrer: '', utm: {} }, '');
  const values = (s: AcquisitionCookie | null, status: string) => ({
    userId,
    visitorId: s?.visitorId || crypto.randomUUID(),
    firstTouch: JSON.stringify(s?.first || unknown),
    lastTouch: JSON.stringify(s?.last || unknown),
    signupPath: s?.currentPath || '',
    signupMethod: method,
    status,
    source: s?.last.source || 'direct_unknown',
    channel: s?.last.channel || 'direct_unknown',
    campaign: s?.last.campaign || '',
    createdAt: new Date(),
  });
  // The visitor key can belong to only one account. A replay cannot copy attribution.
  const insert = (value: ReturnType<typeof values>) => {
    const query = db().insert(userAcquisition).values(value);
    return envConfigs.database_provider === 'mysql'
      ? query.onDuplicateKeyUpdate({
          set: { userId: sql`${userAcquisition.userId}` },
        })
      : query.onConflictDoNothing();
  };
  await insert(values(state, state ? 'recorded' : 'unavailable'));
  let [row] = await db()
    .select()
    .from(userAcquisition)
    .where(eq(userAcquisition.userId, userId))
    .limit(1);
  if (!row) {
    await insert(values(null, 'reused_cookie'));
    [row] = await db()
      .select()
      .from(userAcquisition)
      .where(eq(userAcquisition.userId, userId))
      .limit(1);
  }
  if (row)
    await db()
      .update(user)
      .set({ utmSource: row.source })
      .where(eq(user.id, userId));
  return row as UserAcquisition;
}
export function acquisitionFilters(params: URLSearchParams): SQL | undefined {
  const filters: SQL[] = [];
  const source = params.get('source')?.trim().slice(0, 100);
  const channel = params.get('channel');
  const campaign = params.get('campaign')?.trim().slice(0, 80);
  if (channel === 'unrecorded') filters.push(isNull(userAcquisition.userId));
  else if (
    acquisitionChannels.includes(
      channel as (typeof acquisitionChannels)[number]
    )
  )
    filters.push(eq(userAcquisition.channel, channel!));
  if (source) filters.push(eq(userAcquisition.source, source.toLowerCase()));
  if (campaign) filters.push(eq(userAcquisition.campaign, campaign));
  return filters.length ? and(...filters) : undefined;
}
