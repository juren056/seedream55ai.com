import { FreeCreditsUnavailable } from '@/core/credit-geo';
import { configuredD1Binding } from '@/core/db/d1';
import { envConfigs } from '@/config';
import { rewardNetwork } from '@/lib/reward-network';
import { trialEmailIdentity, trialIdentityHash } from '@/lib/trial-policy';

import {
  networkPermanentlyDeniedRewards,
  SIGNUP_NETWORK_LIMITS,
} from './reward-policy';

export { rewardNetwork } from '@/lib/reward-network';

/** Atomic conditional insert: competing accounts cannot pass a read-then-write race.
 * Historical account IDs cover grants made before risk metadata was introduced.
 * Only automatic signup/check-in grants use this gate; refunds and paid credits do not.
 */
export async function insertGuardedReward(
  row: Record<string, unknown>,
  checkIn: boolean
) {
  const binding = configuredD1Binding();
  if (!binding) throw new Error('Reward verification unavailable');
  const users = (
    await binding
      .prepare(
        `SELECT u.id,u.email,coalesce(r.ip_address,nullif(u.ip,''),'') AS ip
    FROM user u LEFT JOIN user_registration_location r ON r.user_id=u.id`
      )
      .all()
  ).results as Array<{ id: string; email: string; ip: string }>;
  const owner = users.find((u) => u.id === row.userId);
  if (!owner) throw new Error('Reward verification unavailable');
  if (networkPermanentlyDeniedRewards(owner.ip)) {
    console.info('[reward-abuse] grant_withheld', {
      userId: row.userId,
      kind: checkIn ? 'checkin' : 'signup',
      reason: 'permanent_network_denial',
    });
    throw new FreeCreditsUnavailable();
  }
  const identity = trialEmailIdentity(owner.email);
  const network = rewardNetwork(owner.ip);
  const hash = (s: string) => trialIdentityHash(s, envConfigs.auth_secret);
  const emailKey = hash(identity);
  const networkKey = network ? hash(network) : '';
  const emailIds = users
    .filter((u) => trialEmailIdentity(u.email) === identity)
    .map((u) => u.id);
  const networkIds = network
    ? users.filter((u) => rewardNetwork(u.ip) === network).map((u) => u.id)
    : [];
  const now = Date.now();
  const start = checkIn
    ? Math.floor(now / 86400000) * 86400000
    : now - 86400000;
  const scene = checkIn
    ? "transaction_no LIKE 'checkin:%'"
    : "transaction_no LIKE 'signup-v2:%' OR transaction_scene='signup'";
  const placeholders = (xs: string[]) => xs.map(() => '?').join(',') || 'NULL';
  const identityScope = `(user_id IN (${placeholders(emailIds)}) OR json_extract(CASE WHEN json_valid(metadata) THEN metadata ELSE '{}' END,'$.rewardEmailKey')=?)`;
  const networkScope = `(user_id IN (${placeholders(networkIds)}) OR json_extract(CASE WHEN json_valid(metadata) THEN metadata ELSE '{}' END,'$.rewardNetworkKey')=?)`;
  const metadata = JSON.stringify({
    ...JSON.parse(String(row.metadata || '{}')),
    rewardEmailKey: emailKey,
    rewardNetworkKey: networkKey,
  });
  const cols: Record<string, string> = {
    id: 'id',
    userId: 'user_id',
    userEmail: 'user_email',
    transactionNo: 'transaction_no',
    transactionType: 'transaction_type',
    transactionScene: 'transaction_scene',
    credits: 'credits',
    remainingCredits: 'remaining_credits',
    balanceBefore: 'balance_before',
    balanceAfter: 'balance_after',
    status: 'status',
    description: 'description',
    orderNo: 'order_no',
    subscriptionNo: 'subscription_no',
    expiresAt: 'expires_at',
    metadata: 'metadata',
  };
  const values = Object.keys(cols).map((k) =>
    k === 'metadata'
      ? metadata
      : row[k] instanceof Date
        ? (row[k] as Date).getTime()
        : (row[k] ?? null)
  );
  const args: unknown[] = [...values, ...emailIds, emailKey];
  const emailTime = checkIn ? ' AND created_at>=?' : '';
  if (checkIn) args.push(start);
  let guard = `NOT EXISTS(SELECT 1 FROM credit WHERE (${scene}) AND ${identityScope}${emailTime})`;
  if (networkKey && checkIn) {
    guard += ` AND (SELECT count(DISTINCT user_id) FROM credit WHERE (${scene}) AND ${networkScope} AND created_at>=?)<1`;
    args.push(...networkIds, networkKey, start);
    // A repeated account without its own welcome grant cannot use check-in
    // as an alternative reward path, including simultaneous signup/check-in.
    const signup =
      "transaction_no LIKE 'signup-v2:%' OR transaction_scene IN ('signup','signup_v2')";
    guard += ` AND (EXISTS(SELECT 1 FROM credit WHERE (${signup}) AND user_id=?) OR NOT EXISTS(SELECT 1 FROM credit WHERE (${signup}) AND ${networkScope}))`;
    args.push(row.userId, ...networkIds, networkKey);
  }
  if (!checkIn) {
    if (networkKey)
      for (const limit of SIGNUP_NETWORK_LIMITS) {
        const time = limit.days === null ? '' : ' AND created_at>=?';
        guard += ` AND (SELECT count(DISTINCT user_id) FROM credit WHERE (${scene}) AND ${networkScope}${time})<?`;
        args.push(...networkIds, networkKey);
        if (limit.days !== null) args.push(now - limit.days * 86400000);
        args.push(limit.grants);
      }
    guard += ` AND (SELECT count(*) FROM credit WHERE (${scene}) AND created_at>=?)<20`;
    args.push(Math.floor(now / 86400000) * 86400000);
  }
  const result = await binding
    .prepare(
      `INSERT INTO credit (${Object.values(cols).join(',')}) SELECT ${values.map(() => '?').join(',')} WHERE ${guard}`
    )
    .bind(...args)
    .run();
  if (!result.meta?.changes) {
    console.info('[reward-abuse] grant_withheld', {
      userId: row.userId,
      kind: checkIn ? 'checkin' : 'signup',
    });
    throw new FreeCreditsUnavailable();
  }
}
