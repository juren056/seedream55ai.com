import { and, desc, eq, gt, gte, isNull, ne } from 'drizzle-orm';

import { db } from '@/core/db';
import { envConfigs } from '@/config';
import { order, user } from '@/config/db/schema';
import { getPricingProduct } from '@/config/pricing';
import {
  isLivePurchase,
  maskBuyerName,
  type PurchaseActivity,
} from '@/lib/purchase-activity';
import { SEEDREAM_IMAGE_PACK } from '@/lib/seedream-image-pack';

let cached: { until: number; items: PurchaseActivity[] } | undefined;

export async function listPurchaseActivity(): Promise<PurchaseActivity[]> {
  if (!envConfigs.auth_secret) return [];
  const now = Date.now();
  if (cached && cached.until > now) return cached.items;
  const rows = await db()
    .select({
      id: order.id,
      userId: order.userId,
      name: user.name,
      status: order.status,
      paymentType: order.paymentType,
      paymentProvider: order.paymentProvider,
      paymentAmount: order.paymentAmount,
      paymentResult: order.paymentResult,
      productId: order.productId,
      confirmedAt: order.updatedAt,
    })
    .from(order)
    .innerJoin(user, eq(order.userId, user.id))
    .where(
      and(
        eq(order.status, 'paid'),
        eq(order.paymentProvider, 'stripe'),
        ne(order.paymentType, 'renew'),
        gt(order.paymentAmount, 0),
        isNull(order.deletedAt),
        gte(order.updatedAt, new Date(now - 86400000))
      )
    )
    .orderBy(desc(order.updatedAt))
    .limit(60);
  const result: PurchaseActivity[] = [];
  const buyers = new Set<string>();
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(envConfigs.auth_secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  for (const row of rows) {
    if (
      !isLivePurchase(row) ||
      buyers.has(row.userId) ||
      row.confirmedAt.getTime() > now
    )
      continue;
    const pack = row.productId === SEEDREAM_IMAGE_PACK.id;
    const product = getPricingProduct(row.productId || '');
    if (!pack && !product) continue;
    const signature = await crypto.subtle.sign(
      'HMAC',
      key,
      encoder.encode(`purchase-activity:${row.id}`)
    );
    result.push({
      key: Array.from(new Uint8Array(signature))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('')
        .slice(0, 32),
      name: maskBuyerName(row.name),
      product: pack ? '$0.99' : product!.planName,
      period:
        pack || !product?.plan
          ? 'pack'
          : product.plan.interval === 'year'
            ? 'year'
            : 'month',
      // Checkout session.created is not payment time. Use the server's paid-status write time.
      paidAt: new Date(
        Math.floor(row.confirmedAt.getTime() / 60000) * 60000
      ).toISOString(),
    });
    buyers.add(row.userId);
    if (result.length === 10) break;
  }
  cached = { until: now + 60000, items: result };
  return result;
}
