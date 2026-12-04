import { getPricingProduct, pricingCatalog } from '@/config/pricing';

export const ANNUAL_MONTHLY_PRODUCTS = Object.values(pricingCatalog)
  .filter((product) => product.creditSchedule)
  .map((product) => product.productId);

export function isMonthlyTrancheAnnual(productId?: string | null) {
  return Boolean(productId && getPricingProduct(productId)?.creditSchedule);
}
/** Anchor every anniversary to the original day/time, clamping month ends. */
export function annualAnniversary(start: Date, months: number) {
  const value = new Date(start);
  const day = value.getUTCDate();
  value.setUTCDate(1);
  value.setUTCMonth(value.getUTCMonth() + months);
  const last = new Date(
    Date.UTC(value.getUTCFullYear(), value.getUTCMonth() + 1, 0)
  ).getUTCDate();
  value.setUTCDate(Math.min(day, last));
  return value;
}
export function currentAnnualTranche(start: Date, end: Date, now = new Date()) {
  if (
    ![start, end, now].every((d) => Number.isFinite(d.getTime())) ||
    end <= start ||
    now < start ||
    now >= end
  )
    return null;
  for (let index = 0; index < 12; index++) {
    const availableAt = annualAnniversary(start, index);
    const expiresAt = new Date(
      Math.min(annualAnniversary(start, index + 1).getTime(), end.getTime())
    );
    if (now >= availableAt && now < expiresAt)
      return { index, availableAt, expiresAt };
  }
  return null;
}
export function annualTrancheNo(
  subscriptionNo: string,
  start: Date,
  index: number
) {
  return `annual:${subscriptionNo}:${start.getTime()}:${index}`;
}
export function retainedAnnualFraction(
  status: string,
  paymentResult?: string | null
) {
  if (status === 'paid') return 1;
  if (status !== 'partially_refunded') return 0;
  try {
    const payload = JSON.parse(paymentResult || '{}');
    const amount = Number(payload.amount),
      refunded = Number(payload.amount_refunded);
    if (
      !Number.isFinite(amount) ||
      amount <= 0 ||
      !Number.isFinite(refunded) ||
      refunded < 0
    )
      return 0;
    return Math.max(0, Math.min(1, 1 - refunded / amount));
  } catch {
    return 0;
  }
}
