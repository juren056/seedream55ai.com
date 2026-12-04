import { buildGa4PurchaseEvent } from '@/lib/analytics-events';
import { isAnalyticsTestIdentity } from '@/lib/analytics-observation';

export const PAYMENT_ANALYTICS_COOKIE = 'seedream_payment_receipt';
export function purchaseObservation(
  row: {
    id: string;
    status: string;
    paymentAmount: number | null;
    paymentCurrency: string | null;
    paidAt: Date | null;
    paymentResult: string | null;
  },
  identity: { email?: string; name?: string },
  now = Date.now()
) {
  if (
    row.status !== 'paid' ||
    !row.paidAt ||
    now - row.paidAt.getTime() > 86_400_000 ||
    row.paidAt.getTime() > now ||
    isAnalyticsTestIdentity(identity.email, identity.name)
  )
    return null;
  try {
    if (row.paymentResult && JSON.parse(row.paymentResult).livemode === false)
      return null;
  } catch {
    return null;
  }
  if (
    row.paymentAmount === null ||
    row.paymentAmount <= 0 ||
    !row.paymentCurrency
  )
    return null;
  return buildGa4PurchaseEvent({
    transactionId: row.id,
    amountMinor: row.paymentAmount,
    currency: row.paymentCurrency,
  });
}
