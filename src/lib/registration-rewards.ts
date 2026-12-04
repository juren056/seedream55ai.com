// Retired on this site by the owner. Keep implementation for reuse, never infer
// activation from a legacy database amount or a stale browser configuration.
export const GOOGLE_BINDING_REWARDS_ENABLED: boolean = false;

export const REGISTRATION_REWARD_SETTINGS = {
  signup: 'registration_reward_credits',
  google: 'google_verification_reward_credits',
  days: 'registration_reward_valid_days',
} as const;

/** One policy for future grants and offers. Old initial_credits_* values are ignored. */
export function registrationRewards(configs: Record<string, string> = {}) {
  const parse = (key: string, fallback: number, maximum: number) => {
    const value = configs[key];
    if (value === undefined) return fallback;
    if (
      !/^\d+$/.test(value.trim()) ||
      !Number.isSafeInteger(Number(value)) ||
      Number(value) < 1 ||
      Number(value) > maximum
    ) {
      throw new Error(
        `${key} must be a positive whole number from 1 to ${maximum}`
      );
    }
    return Number(value);
  };
  return {
    signupCredits: parse(REGISTRATION_REWARD_SETTINGS.signup, 100, 1_000_000),
    googleCredits: GOOGLE_BINDING_REWARDS_ENABLED
      ? parse(REGISTRATION_REWARD_SETTINGS.google, 50, 1_000_000)
      : 0,
    validDays: parse(REGISTRATION_REWARD_SETTINGS.days, 30, 36_500),
  };
}

export function publicRegistrationRewards(
  policy: ReturnType<typeof registrationRewards>
) {
  return {
    [REGISTRATION_REWARD_SETTINGS.signup]: String(policy.signupCredits),
    [REGISTRATION_REWARD_SETTINGS.google]: String(policy.googleCredits),
    [REGISTRATION_REWARD_SETTINGS.days]: String(policy.validDays),
    // Read-only compatibility aliases for existing sign-in and header consumers.
    initial_credits_enabled: 'true',
    initial_credits_amount: String(policy.signupCredits),
    initial_credits_valid_days: String(policy.validDays),
  };
}
