import { GOOGLE_BINDING_REWARDS_ENABLED } from './registration-rewards';

export const GOOGLE_LINK_LOGIN_EVENT = 'google-link-password-login';
const key = 'seedream-google-link-login-v1';
const lifetime = 15 * 60 * 1000;
export function googleLinkReminderPending(
  providers: readonly string[],
  enabled: boolean
) {
  return (
    GOOGLE_BINDING_REWARDS_ENABLED &&
    enabled &&
    providers.includes('credential') &&
    !providers.includes('google')
  );
}
/** Only a UI hint for the current tab; server account state owns the persistent reminder. */
export function rememberGoogleLinkLogin(userId: string) {
  if (!GOOGLE_BINDING_REWARDS_ENABLED || typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(key, JSON.stringify({ userId, at: Date.now() }));
  } catch {
    return;
  }
  window.dispatchEvent(new Event(GOOGLE_LINK_LOGIN_EVENT));
}
export function hasGoogleLinkLogin(userId: string) {
  if (typeof window === 'undefined') return false;
  try {
    const value = JSON.parse(sessionStorage.getItem(key) || 'null');
    return (
      value?.userId === userId &&
      Number.isFinite(value.at) &&
      Date.now() - value.at >= 0 &&
      Date.now() - value.at < lifetime
    );
  } catch {
    return false;
  }
}
export function clearGoogleLinkLogin(userId: string) {
  if (!hasGoogleLinkLogin(userId)) return;
  try {
    sessionStorage.removeItem(key);
  } catch {
    /* Persistent reminder remains server-derived. */
  }
}
