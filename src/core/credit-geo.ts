import { AsyncLocalStorage } from 'node:async_hooks';
import { and, eq, inArray, like, or } from 'drizzle-orm';

import { networkPermanentlyDeniedRewards } from '@/core/credits/reward-policy';
import { db } from '@/core/db';
import { envConfigs } from '@/config';
import {
  credit,
  creditGeoBlock,
  user,
  userRegistrationLocation,
} from '@/config/db/schema';
import { rewardNetwork } from '@/lib/reward-network';

const context = new AsyncLocalStorage<{ country: string; userId?: string }>();
export function withCreditCountry<T>(country: string, action: () => T): T {
  return context.run({ country: country.toUpperCase() }, action);
}
export function currentCountryBlocksRewards() {
  return context.getStore()?.country === 'IN';
}
/** Call only for the authenticated/newly-created subject, never an admin's target. */
export async function observeCreditCountry(userId: string) {
  const current = context.getStore();
  if (!current) return;
  current.userId = userId;
  if (current.country !== 'IN') return;
  const insert = db()
    .insert(creditGeoBlock)
    .values({ userId, observedAt: new Date() });
  if (envConfigs.database_provider === 'mysql')
    await insert.onDuplicateKeyUpdate({ set: { userId } });
  else await insert.onConflictDoNothing();
}
export async function freeCreditsBlocked(
  userId: string,
  executor = db(),
  allowRegistration = false
) {
  const current = context.getStore();
  if (current?.userId === userId && current.country === 'IN') return true;
  const [row] = await executor
    .select({ userId: creditGeoBlock.userId })
    .from(creditGeoBlock)
    .where(eq(creditGeoBlock.userId, userId))
    .limit(1);
  if (row) return true;
  const [owner] = await executor
    .select({ ip: user.ip, registrationIp: userRegistrationLocation.ipAddress })
    .from(user)
    .leftJoin(
      userRegistrationLocation,
      eq(userRegistrationLocation.userId, user.id)
    )
    .where(eq(user.id, userId))
    .limit(1);
  const ip = owner?.registrationIp || owner?.ip || '';
  if (networkPermanentlyDeniedRewards(ip)) return true;
  if (allowRegistration || !ip) return false;
  const welcome = or(
    like(credit.transactionNo, 'signup-v2:%'),
    inArray(credit.transactionScene, ['signup', 'signup_v2'])
  );
  const [enrolled] = await executor
    .select({ id: credit.id })
    .from(credit)
    .where(
      and(
        eq(credit.userId, userId),
        eq(credit.transactionType, 'grant'),
        welcome
      )
    )
    .limit(1);
  if (enrolled) return false;
  const peers = await executor
    .select({
      id: user.id,
      ip: user.ip,
      registrationIp: userRegistrationLocation.ipAddress,
    })
    .from(user)
    .leftJoin(
      userRegistrationLocation,
      eq(userRegistrationLocation.userId, user.id)
    );
  const network = rewardNetwork(ip);
  const ids = peers
    .filter(
      (peer: { id: string; ip: string; registrationIp: string | null }) =>
        peer.id !== userId &&
        rewardNetwork(peer.registrationIp || peer.ip || '') === network
    )
    .map((peer: { id: string }) => peer.id);
  if (!ids.length) return false;
  const [duplicate] = await executor
    .select({ id: credit.id })
    .from(credit)
    .where(
      and(
        inArray(credit.userId, ids),
        eq(credit.transactionType, 'grant'),
        welcome
      )
    )
    .limit(1);
  return Boolean(duplicate);
}
export function isFreeCreditScene(scene?: string) {
  return ![
    'payment',
    'subscription',
    'renewal',
    'refund',
    'seedream_55_image_pack',
  ].includes(scene || 'gift');
}
export class FreeCreditsUnavailable extends Error {
  constructor() {
    super('Free credits are not available for this account.');
  }
}
