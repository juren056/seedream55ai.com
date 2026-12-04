import { and, eq, gte, isNull, or } from 'drizzle-orm';

import { db } from '@/core/db';
import { StripeProvider } from '@/core/payment';
import { order } from '@/config/db/schema';
import { getPricingProduct } from '@/config/pricing';
import {
  RETENTION_OFFER_MS,
  retentionPrice,
  retentionProduct,
} from '@/lib/retention-offer';

import { getPaymentManager } from './service';

/** Read only: ownership checked before contacting the provider; never creates or settles an order. */
export async function inspectCheckoutRecovery(
  userId: string,
  sessionId: string
) {
  const [source] = await db()
    .select()
    .from(order)
    .where(
      and(
        eq(order.userId, userId),
        eq(order.paymentSessionId, sessionId),
        isNull(order.deletedAt)
      )
    )
    .limit(1);
  if (!source || !['stripe', 'waffo'].includes(source.paymentProvider))
    return null;
  const product = getPricingProduct(source.productId);
  if (!product) return null;
  if (source.status === 'paid') return { state: 'paid' as const, product };
  const [paid] = await db()
    .select({ id: order.id })
    .from(order)
    .where(
      and(
        eq(order.userId, userId),
        eq(order.productId, product.productId),
        eq(order.status, 'paid'),
        or(
          gte(order.createdAt, source.createdAt),
          gte(order.paidAt, source.createdAt)
        ),
        isNull(order.deletedAt)
      )
    )
    .limit(1);
  if (paid) return { state: 'paid' as const, product };
  if (!['created', 'pending', 'failed'].includes(source.status))
    return { state: 'closed' as const, product };
  // This provider confirms settlement by webhook only; never invite another charge while unconfirmed.
  if (source.paymentProvider === 'waffo')
    return {
      state:
        source.status === 'failed'
          ? ('expired' as const)
          : ('processing' as const),
      product,
    };
  const provider = (await getPaymentManager()).getProvider('stripe');
  if (!(provider instanceof StripeProvider))
    throw new Error('Recovery unavailable');
  const observation = await provider.observeOrder(sessionId);
  if (observation.sessionId !== sessionId)
    throw new Error('Recovery unavailable');
  const state =
    observation.status === 'paid'
      ? 'paid'
      : ['pending', 'processing'].includes(observation.status)
        ? 'processing'
        : ['expired', 'canceled'].includes(observation.status)
          ? 'expired'
          : 'ready';
  const amount =
    observation.originalAmount === null
      ? observation.payableAmount
      : observation.originalAmount - (observation.discountAmount ?? 0);
  let reservedRetention;
  try {
    const saved = JSON.parse(source.checkoutResult || '{}');
    const meta = saved.metadata || {};
    const startsAt = Number(meta.offer_started_at),
      offerExpires = Number(meta.offer_expires_at);
    if (
      meta.offer === 'retention-30-v1' &&
      retentionProduct(product) &&
      Number(meta.original_amount) === product.priceInCents &&
      Number(meta.expected_amount) === retentionPrice(product.priceInCents) &&
      Number.isSafeInteger(startsAt) &&
      offerExpires - startsAt === RETENTION_OFFER_MS &&
      saved.created * 1000 >= startsAt - 1000 &&
      saved.created * 1000 < offerExpires &&
      Number.isFinite(saved.expires_at) &&
      saved.expires_at * 1000 > Date.now()
    ) {
      reservedRetention = {
        state: 'reserved' as const,
        startsAt,
        expiresAt: saved.expires_at * 1000,
        serverNow: Date.now(),
        percentOff: 30 as const,
      };
    }
  } catch {
    /* A missing or malformed reservation never authorizes a discount. */
  }
  return {
    state,
    product,
    provider,
    amount,
    reservedRetention,
    currency: observation.currency,
    checkoutUrl: source.checkoutUrl,
  };
}
