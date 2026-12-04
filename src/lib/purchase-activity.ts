export type PurchaseActivity = {
  key: string;
  name: string;
  product: string;
  period: 'month' | 'year' | 'pack';
  paidAt: string;
};

export function maskBuyerName(name: string | null): string {
  const value = (name || '').trim();
  if (!value || value.includes('@') || /https?:|[<>]/i.test(value))
    return 'User **';
  const first = value.split(/\s+/)[0].replace(/[^\p{L}\p{N}]/gu, '');
  // Never publish a complete name, email prefix, or payment billing name.
  const letters = Array.from(first);
  return letters.length > 1
    ? `${letters.slice(0, Math.min(2, letters.length - 1)).join('')}**`
    : 'User **';
}

export function isLivePurchase(row: {
  status: string;
  paymentType: string | null;
  paymentProvider: string;
  paymentAmount: number | null;
  paymentResult: string | null;
}): boolean {
  if (
    row.status !== 'paid' ||
    row.paymentType === 'renew' ||
    row.paymentProvider !== 'stripe' ||
    !row.paymentAmount ||
    row.paymentAmount <= 0
  )
    return false;
  try {
    const result = JSON.parse(row.paymentResult || '{}');
    return (
      result.object === 'checkout.session' &&
      result.livemode === true &&
      result.payment_status === 'paid' &&
      result.amount_total > 0
    );
  } catch {
    return false;
  }
}
