import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

import { getAuth } from '@/core/auth';
import { getPricingProduct, isRetiredPricingProduct } from '@/config/pricing';
import { getAllConfigs } from '@/modules/config/service';
import { createCheckout } from '@/modules/payment/service';
import { getCurrentSubscription } from '@/modules/subscriptions/service';
import { ensureWelcomeOffer } from '@/modules/welcome-offers/service';
import { isProduction } from '@/lib/env';
import { enforceMinIntervalRateLimit } from '@/lib/rate-limit';
import { respData, respErr } from '@/lib/resp';
import { readWaffoConfig } from '@/lib/waffo-config';
import { membershipOfferPrice } from '@/lib/welcome-offer';

const input = z.object({
  product_id: z.string().max(80),
  expected_total: z.number().int().positive(),
  redirect: z.string().max(2048).optional(),
});

async function POST({ request }: { request: Request }) {
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin)
    return respErr('Forbidden', { status: 403 });
  const limited = await enforceMinIntervalRateLimit(request, {
    intervalMs: 1000,
    keyPrefix: 'checkout',
  });
  if (limited) return limited;

  try {
    const session = await getAuth().api.getSession({
      headers: request.headers,
    });
    if (!session?.user) return respErr('Unauthorized', { status: 401 });
    const parsed = input.safeParse(await request.json().catch(() => null));
    if (!parsed.success)
      return respErr('Invalid checkout request', { status: 400 });
    const { product_id, expected_total, redirect } = parsed.data;
    const product = getPricingProduct(product_id);
    const configs = await getAllConfigs();
    const waffo = readWaffoConfig(configs);
    if (
      !product ||
      isRetiredPricingProduct(product_id) ||
      product.membership?.renewalMode === 'prepaid' ||
      configs.waffo_enabled !== 'true' ||
      !waffo?.products[product_id] ||
      (isProduction && waffo.environment !== 'prod')
    ) {
      return respErr('This product is unavailable with Waffo', { status: 400 });
    }
    if (product.membership) {
      if (await getCurrentSubscription(session.user.id)) {
        return respErr(
          'Manage your active subscription in Billing before buying another plan.',
          { status: 409 }
        );
      }
      const offer = await ensureWelcomeOffer(session.user.id);
      if (membershipOfferPrice(product, offer) !== product.priceInCents) {
        return respErr('Choose Stripe to use your welcome offer.', {
          status: 409,
        });
      }
    }
    if (expected_total !== product.priceInCents) {
      return respErr(
        'Price changed. Refresh checkout to review the current amount.',
        { status: 409 }
      );
    }

    const appUrl = new URL(configs.app_url || 'http://localhost:3000');
    let successUrl = new URL('/settings/billing', appUrl);
    try {
      if (redirect) {
        const candidate = new URL(redirect, appUrl);
        if (candidate.origin === appUrl.origin) successUrl = candidate;
      }
    } catch {
      /* Fall back to billing. */
    }
    const checkout = await createCheckout({
      provider: 'waffo',
      userId: session.user.id,
      userEmail: session.user.email,
      productName: product.productName,
      planName: product.planName,
      credits: product.credits,
      creditsValidDays: product.creditsValidDays,
      paymentOrder: {
        productId: product.productId,
        price: { amount: product.priceInCents, currency: product.currency },
        type: product.type,
        plan: product.plan,
        description: product.description,
        successUrl: successUrl.href,
        customer: { email: session.user.email },
        checkoutUi: 'hosted',
      },
    });
    return respData(
      {
        checkout_url: checkout.checkoutInfo.checkoutUrl,
        session_id: checkout.checkoutInfo.sessionId,
      },
      {
        headers: {
          'Cache-Control': 'private, no-store',
          'Referrer-Policy': 'no-referrer',
        },
      }
    );
  } catch (error) {
    console.error(
      'Waffo checkout failed:',
      error instanceof Error ? error.name : 'unknown'
    );
    return respErr(
      'Waffo checkout is unavailable. Please retry or choose another payment method.',
      { status: 503 }
    );
  }
}

export const Route = createFileRoute('/api/payment/waffo-checkout')({
  server: { handlers: { POST } },
});
