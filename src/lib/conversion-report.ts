export const conversionSteps = [
  'signup',
  'first_generation',
  'purchase_click',
  'checkout',
  'paid',
] as const;
export const purchaseSteps = [
  'signup',
  'purchase_click',
  'checkout',
  'paid',
] as const;
export type ConversionEventView = {
  id: string;
  userId: string;
  kind: string;
  reference: string;
  detail: string;
  occurredAt: string | Date;
  recordedAt?: string | Date;
};
export type ConversionUser = {
  id: string;
  email: string;
  createdAt: string | Date;
  source: string | null;
  method: string | null;
  country: string | null;
};
export function summarizeConversion(
  users: ConversionUser[],
  events: ConversionEventView[],
  windowDays: number,
  now = Date.now()
) {
  const byUser = new Map<string, ConversionEventView[]>();
  for (const event of events) {
    const list = byUser.get(event.userId) || [];
    list.push(event);
    byUser.set(event.userId, list);
  }
  const purchaseCounts = purchaseSteps.map(() => 0);
  const actualCounts = purchaseSteps.map(() => 0);
  const paths = {
    generatedBeforePaid: 0,
    noGenerationRecorded: 0,
    generatedAfterPaid: 0,
    missingPurchaseEvents: 0,
  };
  let generatedUsers = 0;
  const counts = conversionSteps.map(() => 0);
  let paidUsers = 0,
    loginUsers = 0,
    matureUsers = 0,
    maturePaidUsers = 0;
  const rows = users.map((user) => {
    const start = +new Date(user.createdAt),
      end = Math.min(now, start + windowDays * 86400000);
    const all = (byUser.get(user.id) || []).sort(
      (a, b) => +new Date(a.occurredAt) - +new Date(b.occurredAt)
    );
    const eligible = all.filter(
      (e) => +new Date(e.occurredAt) >= start && +new Date(e.occurredAt) <= end
    );
    counts[0]++;
    let cursor = start;
    for (let i = 1; i < conversionSteps.length; i++) {
      const next = eligible.find(
        (e) =>
          e.kind === conversionSteps[i] && +new Date(e.occurredAt) >= cursor
      );
      if (!next) break;
      counts[i]++;
      cursor = +new Date(next.occurredAt);
    }
    const reached = purchaseSteps.map(() => false);
    reached[0] = true;
    // Stripe payment timestamps have second precision while server observations
    // have milliseconds. Events in the same second cannot be ordered reliably.
    const second = (value: string | Date | number) =>
      Math.floor(+new Date(value) / 1000);
    let purchaseCursor = second(start);
    let missingStep: string | null = null;
    for (let i = 1; i < purchaseSteps.length; i++) {
      const next = eligible.find(
        (e) =>
          e.kind === purchaseSteps[i] && second(e.occurredAt) >= purchaseCursor
      );
      if (!next) {
        missingStep = purchaseSteps[i];
        break;
      }
      reached[i] = true;
      purchaseCursor = second(next.occurredAt);
    }
    reached.forEach((yes, i) => {
      if (yes) purchaseCounts[i]++;
    });
    const actual = purchaseSteps.map(
      (kind) => kind === 'signup' || eligible.some((e) => e.kind === kind)
    );
    actual.forEach((yes, i) => {
      if (yes) actualCounts[i]++;
    });
    const generation = eligible.find((e) => e.kind === 'first_generation');
    if (generation) generatedUsers++;
    const paid = eligible.find((e) => e.kind === 'paid');
    let paidPath: string | null = null;
    if (paid) {
      paidPath = !generation
        ? 'noGenerationRecorded'
        : +new Date(generation.occurredAt) <= +new Date(paid.occurredAt)
          ? 'generatedBeforePaid'
          : 'generatedAfterPaid';
      paths[
        paidPath as
          | 'noGenerationRecorded'
          | 'generatedBeforePaid'
          | 'generatedAfterPaid'
      ]++;
      if (!reached[3]) paths.missingPurchaseEvents++;
    }
    if (paid) paidUsers++;
    if (eligible.some((e) => e.kind === 'login')) loginUsers++;
    if (start + windowDays * 86400000 <= now) {
      matureUsers++;
      if (paid) maturePaidUsers++;
    }
    const first = (kind: string) =>
      all.find((e) => e.kind === kind)?.occurredAt || null;
    const last = (kind: string) =>
      all.filter((e) => e.kind === kind).at(-1)?.occurredAt || null;
    const payment = all
      .filter((e) =>
        [
          'paid',
          'failed',
          'canceled',
          'expired',
          'refunded',
          'checkout',
        ].includes(e.kind)
      )
      .at(-1);
    return {
      ...user,
      reached,
      actual,
      missingStep,
      paidPath,
      loginAt: last('login'),
      generationAt: first('first_generation'),
      checkoutAt: last('checkout'),
      paidAt: first('paid'),
      paymentStatus: payment?.kind || null,
    };
  });
  return {
    counts,
    purchaseCounts,
    actualCounts,
    generatedUsers,
    paths,
    paidUsers,
    loginUsers,
    matureUsers,
    maturePaidUsers,
    total: users.length,
    rows,
  };
}
export type ConversionReport = ReturnType<typeof summarizeConversion> & {
  previous: { total: number; paidUsers: number };
  rowTotal: number;
  page: number;
  pages: number;
};
