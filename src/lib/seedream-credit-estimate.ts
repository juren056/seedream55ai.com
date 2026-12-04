import { pricingCatalog } from '@/config/pricing';

export const launchCreditPacks = [
  pricingCatalog.credits_boost,
  pricingCatalog.credits_flex_v2,
  pricingCatalog.credits_power_v2,
];

export function creditPackEstimates(credits: number) {
  return launchCreditPacks.map(
    (pack) => (credits * pack.priceInCents) / pack.credits / 100
  );
}

export function creditEstimateRange(credits: number) {
  const estimates = creditPackEstimates(credits);
  return `≈ $${Math.min(...estimates).toFixed(2)}–$${Math.max(...estimates).toFixed(2)}`;
}
