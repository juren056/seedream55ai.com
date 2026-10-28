import { eq } from 'drizzle-orm';

import { db } from '@/core/db';
import { envConfigs } from '@/config';
import { welcomeOffer } from '@/config/db/schema';
import { WELCOME_OFFER_MS, welcomeOfferView } from '@/lib/welcome-offer';

/** Pricing reads do not start or extend an account window. */
export async function readWelcomeOffer(userId: string, now = Date.now()) {
  const [row] = await db()
    .select()
    .from(welcomeOffer)
    .where(eq(welcomeOffer.userId, userId))
    .limit(1);
  return welcomeOfferView(row ? new Date(row.startsAt).getTime() : null, now);
}

/** One immutable account window. Concurrent logins cannot move the original start. */
export async function ensureWelcomeOffer(userId: string, now = Date.now()) {
  const database = db();
  const [existing] = await database
    .select()
    .from(welcomeOffer)
    .where(eq(welcomeOffer.userId, userId))
    .limit(1);
  if (existing)
    return welcomeOfferView(new Date(existing.startsAt).getTime(), now);
  const values = {
    userId,
    startsAt: new Date(now),
    expiresAt: new Date(now + WELCOME_OFFER_MS),
  };
  const insert = database.insert(welcomeOffer).values(values);
  if (envConfigs.database_provider === 'mysql') {
    await insert.onDuplicateKeyUpdate({ set: { userId } });
  } else {
    await insert.onConflictDoNothing();
  }
  const [row] = await database
    .select()
    .from(welcomeOffer)
    .where(eq(welcomeOffer.userId, userId))
    .limit(1);
  if (!row) throw new Error('Account offer is unavailable');
  return welcomeOfferView(new Date(row.startsAt).getTime(), now);
}
