export const RETENTION_KEYS = {
  intent: 'seedream:checkout-return:v1',
  cutoff: 'seedream:checkout-return-cutoff:v1',
  session: 'seedream:retention-session:v1',
  dialog: 'seedream:retention-dialog:v1',
  shown: 'seedream:retention-shown:v1',
  last: 'seedream:retention-last:v1',
  exitLast: 'seedream:checkout-last-page:v1',
  exitPending: 'seedream:checkout-exit-pending:v1',
  selectedProduct: 'seedream:retention-selected-product:v1',
} as const;
export const RETENTION_SUPPRESSED = 'seedream:retention-suppressed';
export const RETENTION_AVAILABLE = 'seedream:retention-available';
export const CHECKOUT_INTENT_CHANGED = 'seedream:checkout-intent-changed';
export const CHECKOUT_EXIT_BLOCKED = 'seedream:checkout-exit-blocked';
export const RETENTION_SELECTION_CHANGED =
  'seedream:retention-selection-changed';
export const RETENTION_DELAY_MS = 5_000;
// Session-reference validity is independent of offer display frequency.
export const CHECKOUT_INTENT_MAX_AGE_MS = 24 * 60 * 60 * 1000;
// This safety guard lasts only for the current navigation, never across entries.
let exitBlockedForEntry = false;
let offerDeliveredForEntry = false;
export const isCheckoutExitBlocked = () => exitBlockedForEntry;
export const wasRetentionDeliveredForEntry = () => offerDeliveredForEntry;
export function markRetentionDeliveredForEntry() {
  offerDeliveredForEntry = true;
}
export function resetCheckoutExitGuard() {
  exitBlockedForEntry = false;
  offerDeliveredForEntry = false;
}
export function blockCheckoutExitForEntry() {
  exitBlockedForEntry = true;
  window.dispatchEvent(new Event(CHECKOUT_EXIT_BLOCKED));
}
export type CheckoutReturnIntent = {
  userId: string;
  productId: string;
  sessionId: string;
  returnPath: string;
  savedAt: number;
};
export function readCheckoutIntent(
  userId: string
): CheckoutReturnIntent | null {
  try {
    const value = JSON.parse(
      sessionStorage.getItem(RETENTION_KEYS.intent) || 'null'
    );
    if (
      !value ||
      value.userId !== userId ||
      typeof value.sessionId !== 'string' ||
      !/^[a-zA-Z0-9_-]{8,240}$/.test(value.sessionId) ||
      typeof value.productId !== 'string' ||
      value.productId.length > 120 ||
      !Number.isFinite(value.savedAt) ||
      value.savedAt > Date.now() ||
      Date.now() - value.savedAt > CHECKOUT_INTENT_MAX_AGE_MS ||
      typeof value.returnPath !== 'string' ||
      !/^\/(?![/\\])/.test(value.returnPath) ||
      value.returnPath.includes('\\')
    )
      return null;
    return value;
  } catch {
    return null;
  }
}
export function saveCheckoutIntent(value: CheckoutReturnIntent) {
  try {
    const previous = JSON.parse(
      sessionStorage.getItem(RETENTION_KEYS.intent) || 'null'
    );
    const cutoff = Number(sessionStorage.getItem(RETENTION_KEYS.cutoff));
    if (value.savedAt < cutoff || previous?.savedAt > value.savedAt) return;
    sessionStorage.setItem(RETENTION_KEYS.intent, JSON.stringify(value));
    window.dispatchEvent(new Event(CHECKOUT_INTENT_CHANGED));
  } catch {
    /* Optional return assistance. */
  }
}
export function clearCheckoutIntent() {
  try {
    sessionStorage.setItem(RETENTION_KEYS.cutoff, String(Date.now()));
    sessionStorage.removeItem(RETENTION_KEYS.intent);
    window.dispatchEvent(new Event(CHECKOUT_INTENT_CHANGED));
  } catch {
    /* Optional storage. */
  }
}
/** Capture the explicit Back-to-plans action before SPA/full-page navigation. */
export function markCheckoutDeparture(userId: string, productId: string) {
  try {
    if (!userId || !productId || productId.length > 120) return;
    sessionStorage.setItem(
      RETENTION_KEYS.exitLast,
      JSON.stringify({ path: '/checkout', userId, productId, at: Date.now() })
    );
  } catch {
    /* Navigation must work even if storage is unavailable. */
  }
}
