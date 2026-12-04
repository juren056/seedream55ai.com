import { createFileRoute } from '@tanstack/react-router';
import { and, count, desc, eq, isNull, like, or, type SQL } from 'drizzle-orm';

import { getAuth } from '@/core/auth';
import { db } from '@/core/db';
import { StripeProvider } from '@/core/payment/stripe';
import { order, type Order } from '@/config/db/schema';
import { syncStripeOrderObservation } from '@/modules/payment/order-observation';
import { getPaymentManager } from '@/modules/payment/service';
import { hasPermission } from '@/modules/rbac/service';
import { adminOrderSummary } from '@/lib/admin-order-summary';
import { respErr, respPage } from '@/lib/resp';

async function GET({ request }: { request: Request }) {
  try {
    const auth = getAuth();
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session?.user) return respErr('Unauthorized', { status: 401 });

    const isAdmin = await hasPermission(session.user.id, 'admin.payments.read');
    if (!isAdmin) return respErr('Forbidden', { status: 403 });

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const pageSize = Math.min(
      100,
      Math.max(1, parseInt(searchParams.get('pageSize') || '10'))
    );
    const offset = (page - 1) * pageSize;

    const status = searchParams.get('status');
    const paymentType = searchParams.get('paymentType');
    const search = searchParams.get('search');

    const conditions: SQL[] = [isNull(order.deletedAt)];
    if (status) conditions.push(eq(order.status, status));
    if (paymentType) conditions.push(eq(order.paymentType, paymentType));
    if (search)
      conditions.push(
        or(
          like(order.orderNo, `%${search.slice(0, 200)}%`),
          like(order.userEmail, `%${search.slice(0, 200)}%`)
        )!
      );

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const [totalResult] = await db()
      .select({ count: count() })
      .from(order)
      .where(where);
    const total = totalResult.count;

    const orders: Order[] = await db()
      .select()
      .from(order)
      .where(where)
      .orderBy(desc(order.createdAt))
      .limit(pageSize)
      .offset(offset);

    let stripe: StripeProvider | undefined;
    if (
      orders.some(
        (o) =>
          o.paymentProvider === 'stripe' &&
          ['created', 'pending', 'failed'].includes(o.status)
      )
    ) {
      try {
        const provider = (await getPaymentManager()).getProvider('stripe');
        if (provider instanceof StripeProvider) stripe = provider;
      } catch {
        /* Show the saved snapshot if the provider is temporarily unavailable. */
      }
    }
    // Bounded read-only provider calls; snapshot persistence cannot settle orders.
    const items = await Promise.all(
      orders.map(async (source, index) => {
        let current = source;
        let syncUnavailable = false;
        if (stripe && index < 10) {
          try {
            current = await syncStripeOrderObservation(source, stripe);
          } catch {
            syncUnavailable = true;
          }
        } else if (
          source.paymentProvider === 'stripe' &&
          ['created', 'pending', 'failed'].includes(source.status)
        )
          syncUnavailable = true;
        const o = current;
        return {
          ...adminOrderSummary(o),
          syncUnavailable,
          id: o.id,
          orderNo: o.orderNo,
          userId: o.userId,
          userEmail: o.userEmail,
          currency: o.currency,
          amount: o.amount,
          paymentType: o.paymentType,
          paymentProvider: o.paymentProvider,
          productName: o.productName,
          description: o.description,
          createdAt: o.createdAt,
          paidAt: o.paidAt,
        };
      })
    );
    return respPage(items, total);
  } catch (error: any) {
    return respErr(error.message || 'Internal error');
  }
}

export const Route = createFileRoute('/api/admin/orders')({
  server: {
    handlers: { GET },
  },
});
