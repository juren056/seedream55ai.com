import {
  publicRegistrationRewards,
  registrationRewards,
} from '@/lib/registration-rewards';

/** Owner-approved methods: password, email OTP, Google OAuth and Google One Tap. */
export function applySiteAuthPolicy(
  configs: Record<string, string>
): Record<string, string> {
  return {
    ...configs,
    ...publicRegistrationRewards(registrationRewards(configs)),
    github_auth_enabled: 'false',
    email_otp_sign_in_enabled: configs.email_otp_sign_in_enabled ?? 'true',
    email_verification_enabled: 'true',
  };
}

export const SITE_ACCOUNT_LINKING = {
  enabled: true,
  allowDifferentEmails: false,
  updateUserInfoOnLink: false,
  // Both the existing site email and the provider email must be verified.
  // Do not trust a provider name alone to bypass its email_verified claim.
  requireLocalEmailVerified: true,
  trustedProviders: [] as string[],
  disableImplicitLinking: false,
} as const;
