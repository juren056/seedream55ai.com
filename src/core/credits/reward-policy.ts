import { rewardNetwork } from '@/lib/reward-network';

// Owner-directed permanent promotional-credit denial, 2026-12-01.
// Immutable registration metadata keeps the decision stable after an IP change.
const PERMANENTLY_DENIED_NETWORKS = new Set([
  rewardNetwork('2800:860:703a:7fff::'),
]);

export function networkPermanentlyDeniedRewards(ip: string) {
  return PERMANENTLY_DENIED_NETWORKS.has(rewardNetwork(ip));
}

export const SIGNUP_NETWORK_LIMITS = [
  { days: 7, grants: 1 },
  { days: 30, grants: 2 },
  { days: null, grants: 2 },
] as const;
