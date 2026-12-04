import { and, eq } from 'drizzle-orm';

import { hasCurrentPaidRights } from '@/core/ai/current-paid-rights';
import { db } from '@/core/db';
import { userDownloadUsage } from '@/config/db/schema';

export const DOWNLOAD_LIMIT_CODE = 40201;
export class DownloadLimitError extends Error {
  constructor() {
    super('A paid plan or purchased credits are required for more downloads.');
  }
}
export async function downloadAllowance(userId: string) {
  if (await hasCurrentPaidRights(userId))
    return { paid: true, remaining: null };
  const [used] = await db()
    .select({ id: userDownloadUsage.userId })
    .from(userDownloadUsage)
    .where(eq(userDownloadUsage.userId, userId))
    .limit(1);
  return { paid: false, remaining: used ? 0 : 1 };
}
function duplicateKey(error: unknown): boolean {
  const seen = new Set<unknown>();
  while (error && typeof error === 'object' && !seen.has(error)) {
    seen.add(error);
    const e = error as {
      code?: string;
      errno?: number;
      message?: string;
      cause?: unknown;
    };
    if (
      [
        '23505',
        'ER_DUP_ENTRY',
        'SQLITE_CONSTRAINT_PRIMARYKEY',
        'SQLITE_CONSTRAINT_UNIQUE',
      ].includes(e.code || '') ||
      e.errno === 1062 ||
      /UNIQUE constraint failed: user_download_usage\.user_id/.test(
        e.message || ''
      )
    )
      return true;
    error = e.cause;
  }
  return false;
}
/** A primary-key INSERT arbitrates concurrent requests. Fail closed on database errors. */
export async function claimArtworkDownload(userId: string) {
  if (await hasCurrentPaidRights(userId)) return { paid: true };
  const usedAt = new Date();
  try {
    await db().insert(userDownloadUsage).values({ userId, usedAt });
  } catch (error) {
    if (duplicateKey(error)) throw new DownloadLimitError();
    throw error;
  }
  return { paid: false, usedAt };
}

/** Only an upstream transport failure may refund this exact free download receipt. */
export async function releaseFailedArtworkDownload(
  userId: string,
  usedAt: Date
) {
  await db()
    .delete(userDownloadUsage)
    .where(
      and(
        eq(userDownloadUsage.userId, userId),
        eq(userDownloadUsage.usedAt, usedAt)
      )
    );
}
