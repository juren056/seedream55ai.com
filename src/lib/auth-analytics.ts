import { trackFunnelEvent } from '@/lib/analytics-events';

const AUTH_INTENT_KEY = 'seedream:auth-intent:v1';
const SIGNUP_KEY = 'image-studio:signup-pending';
export const FIRST_CREATION_KEY = 'seedream:first-creation-pending';
type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
type AuthIntent = { method: string; confirmedSignup: boolean; at: number };

export function rememberAuthIntent(method: string, confirmedSignup = false) {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(
      AUTH_INTENT_KEY,
      JSON.stringify({
        method,
        confirmedSignup,
        at: Date.now(),
      } satisfies AuthIntent)
    );
  } catch {
    /* Storage restrictions must never block authentication. */
  }
}

export function consumeAuthIntent(storage: StorageLike, now = Date.now()) {
  try {
    const raw = storage.getItem(AUTH_INTENT_KEY);
    const legacy = storage.getItem(SIGNUP_KEY);
    storage.removeItem(AUTH_INTENT_KEY);
    storage.removeItem(SIGNUP_KEY);
    if (!raw)
      return legacy ? { method: 'unknown', confirmedSignup: false } : null;
    const parsed: AuthIntent = JSON.parse(raw);
    if (
      typeof parsed.at !== 'number' ||
      parsed.at > now ||
      now - parsed.at > 24 * 60 * 60 * 1000
    )
      return null;
    if (!['email', 'email_otp', 'google', 'github'].includes(parsed.method))
      return null;
    return {
      method: parsed.method,
      confirmedSignup: parsed.confirmedSignup === true,
    };
  } catch {
    return null;
  }
}

// Call only once a real session or a successful auth response is established.
export function completeAuthAnalytics() {
  if (typeof window === 'undefined') return;
  try {
    const intent = consumeAuthIntent(window.sessionStorage);
    if (!intent) return;
    if (intent.confirmedSignup)
      window.sessionStorage.setItem(FIRST_CREATION_KEY, '1');
    trackFunnelEvent('auth_completed', { method: intent.method });
    trackFunnelEvent(
      intent.confirmedSignup ? 'signup_success' : 'login_success',
      {
        method: intent.method,
        auth_method: intent.method,
      }
    );
  } catch {
    /* Optional analytics must not block a successful login. */
  }
}
