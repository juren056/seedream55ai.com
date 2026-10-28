import { createFileRoute } from '@tanstack/react-router';
import type { CheckoutProduct } from '@/types/checkout';

import { getAuth } from '@/core/auth';
import { PaymentType } from '@/core/payment/types';
import { listPricingProducts } from '@/config/pricing';
import {
  ensureWelcomeOffer,
  readWelcomeOffer,
} from '@/modules/welcome-offers/service';
import { respData, respErr } from '@/lib/resp';
import {
  membershipOfferPrice,
  welcomeOfferView,
  type WelcomeOfferView,
} from '@/lib/welcome-offer';

async function GET({ request }: { request: Request }) {
  try {
    const session = await getAuth().api.getSession({
      headers: request.headers,
    });
    return productsResponse(
      session?.user
        ? await readWelcomeOffer(session.user.id)
        : welcomeOfferView(null)
    );
  } catch {
    return respErr('Pricing is temporarily unavailable. Please retry.', {
      status: 503,
    });
  }
}

async function POST({ request }: { request: Request }) {
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin)
    return respErr('Forbidden', { status: 403 });
  try {
    const session = await getAuth().api.getSession({
      headers: request.headers,
    });
    if (!session?.user) return respErr('Unauthorized', { status: 401 });
    return productsResponse(await ensureWelcomeOffer(session.user.id));
  } catch {
    return respErr('Pricing is temporarily unavailable. Please retry.', {
      status: 503,
    });
  }
}

function productsResponse(offer: WelcomeOfferView) {
  return respData(
    listPricingProducts().map(
      (product): CheckoutProduct => ({
        productId: product.productId,
        productName: product.productName,
        priceInCents: membershipOfferPrice(product, offer),
        listPriceInCents: product.priceInCents,
        offer: product.membership ? offer : undefined,
        currency: product.currency,
        credits: product.credits,
        creditsValidDays: product.creditsValidDays,
        recurring: product.type === PaymentType.SUBSCRIPTION,
        billingInterval: product.plan?.interval,
        creditSchedule: product.creditSchedule,
        prepaidMonths: product.membership?.durationMonths,
        paymentMethods: product.paymentMethodTypes ?? ['card'],
      })
    ),
    { headers: { 'Cache-Control': 'private, no-store', Vary: 'Cookie' } }
  );
}
export const Route = createFileRoute('/api/payment/products')({
  server: { handlers: { GET, POST } },
});
