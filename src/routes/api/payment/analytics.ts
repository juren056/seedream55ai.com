import { createFileRoute } from '@tanstack/react-router';
import { and, eq, isNull } from 'drizzle-orm';

import { getAuth } from '@/core/auth';
import { db } from '@/core/db';
import { order } from '@/config/db/schema';
import {
  PAYMENT_ANALYTICS_COOKIE,
  purchaseObservation,
} from '@/lib/payment-analytics';
import { respData } from '@/lib/resp';

async function GET({ request }: { request: Request }) {
  const headers = { 'Cache-Control': 'private, no-store', Vary: 'Cookie' };
  const reference = request.headers
    .get('cookie')
    ?.split(';')
    .map((v) => v.trim())
    .find((v) => v.startsWith(PAYMENT_ANALYTICS_COOKIE + '='))
    ?.slice(PAYMENT_ANALYTICS_COOKIE.length + 1);
  if (!reference || !/^[a-zA-Z0-9_-]{6,120}$/.test(reference))
    return respData({ state: 'none' }, { headers });
  const session = await getAuth().api.getSession({ headers: request.headers });
  if (!session?.user) return respData({ state: 'none' }, { headers });
  const [row] = await db()
    .select({
      id: order.id,
      status: order.status,
      paymentAmount: order.paymentAmount,
      paymentCurrency: order.paymentCurrency,
      paidAt: order.paidAt,
      paymentResult: order.paymentResult,
    })
    .from(order)
    .where(
      and(
        eq(order.orderNo, reference),
        eq(order.userId, session.user.id),
        isNull(order.deletedAt)
      )
    )
    .limit(1);
  const event = row ? purchaseObservation(row, session.user) : null;
  return respData(
    {
      state: event
        ? 'paid'
        : row && ['pending', 'created'].includes(row.status)
          ? 'pending'
          : 'none',
      event,
    },
    { headers }
  );
}
export const Route = createFileRoute('/api/payment/analytics')({
  server: { handlers: { GET } },
});
