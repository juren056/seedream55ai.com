import { createFileRoute } from '@tanstack/react-router';

import { getAuth } from '@/core/auth';
import { inspectCheckoutRecovery } from '@/modules/payment/recovery';
import { readWelcomeOffer } from '@/modules/welcome-offers/service';
import { enforceMinIntervalRateLimit } from '@/lib/rate-limit';
import { respData, respErr } from '@/lib/resp';
import { retentionPrice } from '@/lib/retention-offer';
import { membershipOfferPrice } from '@/lib/welcome-offer';

async function handle(request: Request, resume: boolean) {
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin)
    return respErr('Forbidden', { status: 403 });
  const session = await getAuth().api.getSession({ headers: request.headers });
  if (!session?.user) return respErr('Unauthorized', { status: 401 });
  const limited = await enforceMinIntervalRateLimit(request, {
    intervalMs: 1000,
    keyPrefix: `checkout-recovery:${resume ? 'resume' : 'status'}:${session.user.id}`,
  });
  if (limited) return limited;
  const id = resume
    ? (await request.json().catch(() => ({}))).session_id
    : new URL(request.url).searchParams.get('session_id');
  if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{8,240}$/.test(id))
    return respErr('Invalid checkout', { status: 400 });
  try {
    const result = await inspectCheckoutRecovery(session.user.id, id);
    if (!result) return respErr('Checkout unavailable', { status: 404 });
    const headers = { 'Cache-Control': 'private, no-store', Vary: 'Cookie' };
    let state = result.state;
    if (state === 'ready') {
      const offer = result.product.membership
        ? await readWelcomeOffer(session.user.id)
        : undefined;
      if (
        !('amount' in result) ||
        result.amount !==
          ('reservedRetention' in result && result.reservedRetention
            ? retentionPrice(result.product.priceInCents)
            : membershipOfferPrice(result.product, offer)) ||
        result.currency !== result.product.currency
      )
        state = 'expired';
    }
    const reserved =
      'reservedRetention' in result ? result.reservedRetention : undefined;
    const data = {
      state,
      productId: result.product.productId,
      product: reserved
        ? {
            productId: result.product.productId,
            productName: result.product.productName,
            priceInCents: retentionPrice(result.product.priceInCents),
            listPriceInCents: result.product.priceInCents,
            currency: result.product.currency,
            credits: result.product.credits,
            creditsValidDays: result.product.creditsValidDays,
            recurring: result.product.type === 'subscription',
            billingInterval: result.product.plan?.interval,
            creditSchedule: result.product.creditSchedule,
            prepaidMonths: result.product.membership?.durationMonths,
            paymentMethods: result.product.paymentMethodTypes ?? ['card'],
            retentionOffer: reserved,
          }
        : undefined,
    };
    if (
      !resume ||
      state !== 'ready' ||
      !('provider' in result) ||
      !result.provider
    )
      return respData(data, { headers });
    // Inspect again on an explicit resume. No new Checkout Session or pending order.
    const current = await result.provider.recoverCheckout(id);
    if (
      current.status !== 'open' ||
      !['unpaid', 'no_payment_required'].includes(current.paymentStatus)
    )
      return respData({ ...data, state: 'processing' }, { headers });
    if (typeof current.clientSecret === 'string' && current.clientSecret)
      return respData(
        {
          ...data,
          mode: 'embedded',
          client_secret: current.clientSecret,
          publishable_key: result.provider.configs.publishableKey,
        },
        { headers }
      );
    const url = new URL(current.url || '');
    if (url.protocol !== 'https:' || url.hostname !== 'checkout.stripe.com')
      throw new Error('Recovery unavailable');
    return respData(
      { ...data, mode: 'hosted', checkout_url: url.href },
      { headers }
    );
  } catch {
    return respErr('Checkout recovery is temporarily unavailable.', {
      status: 503,
    });
  }
}
export const Route = createFileRoute('/api/payment/recovery')({
  server: {
    handlers: {
      GET: ({ request }) => handle(request, false),
      POST: ({ request }) => handle(request, true),
    },
  },
});
