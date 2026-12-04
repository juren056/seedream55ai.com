// First production release requiring verification for password registration.
// Cloudflare version 66d43581-6bb4-4cf6-ba78-08e3290c71a8.
export const PASSWORD_VERIFICATION_STARTED_AT = Date.parse(
  '2026-11-23T12:27:16.701Z'
);

export function mayUseUnverifiedLegacyPassword(
  createdAt: Date,
  enrolledForVerification: boolean
) {
  const timestamp = createdAt.getTime();
  return (
    !enrolledForVerification &&
    Number.isFinite(timestamp) &&
    timestamp < PASSWORD_VERIFICATION_STARTED_AT
  );
}
