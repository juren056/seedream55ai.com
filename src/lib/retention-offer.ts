import type { PricingProduct } from '@/config/pricing';

export const RETENTION_OFFER_MS = 10 * 60_000;
export const RETENTION_OFFER_EVENT = 'seedream:retention-offer-changed';
export type RetentionOfferView = {
  state: 'active' | 'expired' | 'reserved';
  startsAt: number;
  expiresAt: number;
  serverNow: number;
  percentOff: 30;
};
export type StoredRetentionOffer = RetentionOfferView & {
  token: string;
  applied: boolean;
};
export function retentionProduct(product: PricingProduct) {
  return !!product.membership || product.productId.startsWith('credits_');
}
export function retentionPrice(amount: number) {
  return Math.round((amount * 70) / 100);
}
export function readStoredRetentionOffer(userId: string) {
  try {
    const value = JSON.parse(
      localStorage.getItem(`seedream:retention-offer:v1:${userId}`) || 'null'
    );
    if (
      !value ||
      typeof value.token !== 'string' ||
      value.token.length > 4096 ||
      !Number.isFinite(value.startsAt) ||
      !Number.isFinite(value.expiresAt) ||
      value.expiresAt - value.startsAt !== RETENTION_OFFER_MS
    )
      return null;
    return value as StoredRetentionOffer;
  } catch {
    return null;
  }
}
export function storeRetentionOffer(
  userId: string,
  value: StoredRetentionOffer
) {
  try {
    localStorage.setItem(
      `seedream:retention-offer:v1:${userId}`,
      JSON.stringify(value)
    );
    window.dispatchEvent(new Event(RETENTION_OFFER_EVENT));
    return true;
  } catch {
    return false;
  }
}
