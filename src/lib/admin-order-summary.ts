export interface StripeOrderObservation {
  sessionId: string;
  paymentIntentId?: string;
  status: 'created' | 'pending' | 'failed' | 'canceled' | 'expired' | 'paid';
  originalAmount: number | null;
  discountAmount: number | null;
  payableAmount: number | null;
  currency: string;
  failureCode?: string;
  declineCode?: string;
  riskLevel?: string;
  cancellationReason?: string;
  checkedAt: number;
}

export function jsonRecord(value: unknown): Record<string, any> {
  try {
    const parsed = typeof value === 'string' ? JSON.parse(value) : value;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? parsed
      : {};
  } catch {
    return {};
  }
}

const money = (value: unknown): number | null =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
    ? value
    : null;

export function adminOrderSummary(source: {
  status: string;
  amount: number;
  currency: string;
  paymentProvider: string;
  checkoutResult?: unknown;
  paymentResult?: unknown;
  discountAmount?: number | null;
  paymentAmount?: number | null;
  paymentCurrency?: string | null;
}) {
  const checkout = jsonRecord(source.checkoutResult);
  const payment = jsonRecord(source.paymentResult);
  const savedObservation = checkout._adminStripe as
    | StripeOrderObservation
    | undefined;
  const settled = [
    'paid',
    'refunded',
    'partially_refunded',
    'disputed',
  ].includes(source.status);
  const stripe = source.paymentProvider === 'stripe';
  const observation = !settled && stripe ? savedObservation : undefined;
  const latest =
    stripe && payment.object === 'checkout.session' ? payment : checkout;
  const originalAmount = stripe
    ? (money(observation?.originalAmount) ??
      money(latest.amount_subtotal) ??
      source.amount)
    : source.amount;
  const discountAmount = stripe
    ? (money(observation?.discountAmount) ??
      money(latest.total_details?.amount_discount) ??
      money(source.discountAmount) ??
      0)
    : (money(source.discountAmount) ?? 0);
  const payableAmount = stripe
    ? (money(observation?.payableAmount) ??
      money(latest.amount_total) ??
      Math.max(0, originalAmount - discountAmount))
    : Math.max(0, originalAmount - discountAmount);
  return {
    // Observation is intentionally separate from fulfillment: a declined attempt
    // must not make a later successful Checkout ineligible for its benefits.
    status: settled
      ? source.status
      : observation?.status === 'paid'
        ? 'pending'
        : (observation?.status ?? source.status),
    originalAmount,
    discountAmount,
    payableAmount,
    amountCurrency: observation?.currency || latest.currency || source.currency,
    paidAmount: settled ? money(source.paymentAmount) : null,
    paidCurrency: source.paymentCurrency || source.currency,
    failureCode: observation?.failureCode || null,
    declineCode: observation?.declineCode || null,
    riskLevel: observation?.riskLevel || null,
    cancellationReason: observation?.cancellationReason || null,
    stripeCheckedAt: observation?.checkedAt || null,
  };
}
