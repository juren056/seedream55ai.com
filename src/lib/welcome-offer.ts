import type { PricingProduct } from '@/config/pricing';

export const WELCOME_OFFER_MS = 24 * 60 * 60 * 1000;
export function offerClock(milliseconds: number) {
  const seconds = Math.ceil(Math.max(0, milliseconds) / 1000);
  return [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
}
export type WelcomeOfferView = {
  state: 'preview' | 'active' | 'expired';
  startsAt: number | null;
  expiresAt: number | null;
  serverNow: number;
  percentOff: 50;
};

export function welcomeOfferView(
  start: number | null,
  now = Date.now()
): WelcomeOfferView {
  return {
    state:
      start === null
        ? 'preview'
        : now >= start && now < start + WELCOME_OFFER_MS
          ? 'active'
          : 'expired',
    startsAt: start,
    expiresAt: start === null ? null : start + WELCOME_OFFER_MS,
    serverNow: now,
    percentOff: 50,
  };
}

export function membershipOfferPrice(
  product: PricingProduct,
  offer?: WelcomeOfferView
) {
  const discounted =
    !!product.membership && !!offer && offer.state !== 'expired';
  return discounted
    ? Math.round(product.priceInCents / 2)
    : product.priceInCents;
}
