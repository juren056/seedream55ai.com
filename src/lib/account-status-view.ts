export const PUBLIC_STATUS_REASONS = [
  'content_policy',
  'repeated_violations',
  'account_security',
  'abuse',
  'payment_review',
  'manual_review',
] as const;
export type PublicStatusReason = (typeof PUBLIC_STATUS_REASONS)[number];
export function publicStatusReason(value: unknown): PublicStatusReason {
  return PUBLIC_STATUS_REASONS.includes(value as PublicStatusReason)
    ? (value as PublicStatusReason)
    : 'manual_review';
}
/** Old free-text reasons are internal. Only an explicit public category may leave the server. */
export function unpackStatusReason(raw: string) {
  try {
    const data = JSON.parse(raw);
    if (
      data.format === 'status-reason-v1' &&
      typeof data.internalReason === 'string'
    )
      return {
        internalReason: data.internalReason,
        publicReasonCode: publicStatusReason(data.publicReasonCode),
      };
  } catch {}
  return {
    internalReason: raw,
    publicReasonCode: 'manual_review' as PublicStatusReason,
  };
}
export function packStatusReason(
  internalReason: string,
  code?: PublicStatusReason
) {
  return code
    ? JSON.stringify({
        format: 'status-reason-v1',
        internalReason,
        publicReasonCode: code,
      })
    : internalReason;
}
export type PublicRestriction = {
  scope: 'account' | 'generation';
  status: string;
  until: string | null;
  reason: PublicStatusReason;
};
export type PublicAccountStatus = {
  serverNow: string;
  account: PublicRestriction;
  generation: PublicRestriction;
  canGenerate: boolean;
  limitedAccess: boolean;
};
export function effectiveGenerationStatus(
  state: { status: string; restrictedUntil: Date | null },
  cooldown: Date | null,
  now: Date
): PublicRestriction {
  if (state.status === 'banned')
    return {
      scope: 'generation',
      status: 'banned',
      until: null,
      reason: 'content_policy',
    };
  const manualUntil = state.restrictedUntil?.getTime() || 0,
    repeatUntil = cooldown?.getTime() || 0;
  if (repeatUntil > now.getTime() && repeatUntil >= manualUntil)
    return {
      scope: 'generation',
      status: 'restricted',
      until: new Date(repeatUntil).toISOString(),
      reason: 'repeated_violations',
    };
  if (
    ['restricted', 'suspended'].includes(state.status) &&
    (!manualUntil || manualUntil > now.getTime())
  )
    return {
      scope: 'generation',
      status: state.status,
      until: manualUntil ? new Date(manualUntil).toISOString() : null,
      reason: 'content_policy',
    };
  return {
    scope: 'generation',
    status: state.status === 'warned' ? 'warned' : 'active',
    until: null,
    reason: 'content_policy',
  };
}
