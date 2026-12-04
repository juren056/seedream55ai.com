import { createFileRoute } from '@tanstack/react-router';

import { getAuth } from '@/core/auth';
import { PaymentType } from '@/core/payment/types';
import { envConfigs } from '@/config';
import { getPricingProduct, isRetiredPricingProduct } from '@/config/pricing';
import { getAllConfigs } from '@/modules/config/service';
import { createCheckout } from '@/modules/payment/service';
import { getCurrentSubscription } from '@/modules/subscriptions/service';
import {
  ensureWelcomeOffer,
  readWelcomeOffer,
} from '@/modules/welcome-offers/service';
import { isProduction } from '@/lib/env';
import { md5 } from '@/lib/hash';
import { isStripeCheckoutReady } from '@/lib/payment-readiness';
import { enforceMinIntervalRateLimit } from '@/lib/rate-limit';
import { respData, respErr } from '@/lib/resp';
import {
  retentionPrice,
  retentionProduct,
  type RetentionOfferView,
} from '@/lib/retention-offer';
import { verifyRetentionOffer } from '@/lib/retention-offer-signing';
import { membershipOfferPrice } from '@/lib/welcome-offer';

function safeSameOriginPath(
  input: string | undefined | null,
  fallbackPath: string,
  baseUrl: string
): string {
  if (!input) return fallbackPath;
  try {
    const appUrl = new URL(baseUrl);
    const candidate = new URL(input, appUrl);
    if (candidate.origin !== appUrl.origin) return fallbackPath;
    return candidate.pathname + candidate.search + candidate.hash;
  } catch {
    return fallbackPath;
  }
}

async function POST({ request }: { request: Request }) {
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) {
    return respErr('Forbidden', { status: 403 });
  }
  const limited = await enforceMinIntervalRateLimit(request, {
    intervalMs: 1000,
    keyPrefix: 'checkout',
  });
  if (limited) return limited;

  try {
    const auth = getAuth();
    const session = await auth.api.getSession({ headers: request.headers });

    if (!session?.user) {
      return respErr('Unauthorized');
    }

    const body = await request.json().catch(() => ({}));
    const { product_id, payment_provider, redirect, ui_mode } = body;
    if (
      ui_mode !== undefined &&
      ui_mode !== 'embedded' &&
      ui_mode !== 'hosted'
    ) {
      return respErr('Invalid checkout mode', { status: 400 });
    }

    if (!product_id || typeof product_id !== 'string') {
      return respErr('Missing product_id');
    }

    // Look up product in the authoritative server-side catalog.
    // We DO NOT trust price / credits / plan from the request body.
    const product = getPricingProduct(product_id);
    if (!product || isRetiredPricingProduct(product_id)) {
      return respErr('Unknown product');
    }

    if (product.membership) {
      const current = await getCurrentSubscription(session.user.id);
      if (current) {
        return respErr(
          'You already have an active subscription. Manage it from Billing before buying another plan.',
          { status: 409 }
        );
      }
    }

    // Optional per-provider "test amount" override (admin-configured).
    // Only the charged amount is overridden — credits granted and order
    // amount stored both come from the authoritative catalog.
    const configs = await getAllConfigs();
    const providerKey =
      product.requiredProvider ||
      payment_provider ||
      configs.default_payment_provider;
    if (!providerKey || configs[`${providerKey}_enabled`] !== 'true') {
      return respErr('This payment provider is not enabled', { status: 400 });
    }
    if (providerKey === 'stripe' && !isStripeCheckoutReady(configs)) {
      return respErr(
        'Payment could not be opened. Please retry or contact support.',
        {
          status: 503,
        }
      );
    }
    if (ui_mode === 'embedded' && providerKey !== 'stripe') {
      return respErr('Embedded checkout requires Stripe', { status: 400 });
    }
    if (
      ui_mode === 'embedded' &&
      !configs.stripe_publishable_key?.startsWith('pk_')
    ) {
      return respErr('Stripe publishable key is not configured', {
        status: 503,
      });
    }
    const testAmountRaw = providerKey
      ? configs[`${providerKey}_test_amount`]
      : undefined;
    // Never permit the admin test-amount override in a production deployment.
    const testAmount =
      !isProduction && testAmountRaw ? parseInt(testAmountRaw) : 0;
    const chargeAmount = testAmount > 0 ? testAmount : product.priceInCents;
    const offer = product.membership
      ? await ensureWelcomeOffer(session.user.id)
      : undefined;
    let retention: RetentionOfferView | undefined;
    if (body.retention_token) {
      if (providerKey !== 'stripe' || !retentionProduct(product))
        return respErr('This offer requires an eligible Stripe checkout.', {
          status: 400,
        });
      if (
        (offer ?? (await readWelcomeOffer(session.user.id))).state !== 'expired'
      )
        return respErr('Offers cannot be combined.', { status: 409 });
      try {
        retention = await verifyRetentionOffer(
          body.retention_token,
          session.user.id,
          envConfigs.auth_secret
        );
      } catch {
        return respErr(
          'Offer expired or unavailable. Review the current price.',
          { status: 409 }
        );
      }
    }
    const netAmount =
      testAmount > 0
        ? chargeAmount
        : retention
          ? retentionPrice(product.priceInCents)
          : membershipOfferPrice(product, offer);
    if (
      body.expected_total !== undefined &&
      (!Number.isSafeInteger(body.expected_total) ||
        body.expected_total !== netAmount)
    ) {
      return respErr(
        'Price changed. Refresh checkout to review the current amount.',
        { status: 409 }
      );
    }
    const welcomeOffer = retention
      ? {
          couponId: `ret30_${md5(`${session.user.id}:${retention.startsAt}:${product.productId}`)}`,
          amountOff: chargeAmount - netAmount,
          expiresAt: retention.expiresAt,
          name: '10-minute return offer · this payment',
        }
      : offer?.state === 'active' &&
          netAmount < chargeAmount &&
          providerKey === 'stripe'
        ? {
            couponId: `wel50_${md5(`${session.user.id}:${offer.startsAt}:${product.productId}`)}`,
            amountOff: chargeAmount - netAmount,
            expiresAt: offer.expiresAt!,
          }
        : undefined;
    if (netAmount < chargeAmount && !welcomeOffer)
      return respErr('Offer is unavailable with this payment method', {
        status: 400,
      });

    // Build success/cancel URLs — only accept same-origin redirects.
    const baseUrl = configs.app_url || 'http://localhost:3000';
    const safeRedirectPath = safeSameOriginPath(
      redirect,
      '/settings/billing',
      baseUrl
    );
    const finalRedirect = redirect
      ? `${baseUrl}${safeRedirectPath}`
      : `${baseUrl}/settings/billing?purchase=success`;
    const successUrl = finalRedirect;
    const checkoutLocale = ['en', 'zh', 'ja', 'es'].includes(body.locale)
      ? body.locale
      : safeRedirectPath.match(/^\/(zh|ja|es)(?:\/|$)/)?.[1] || 'en';
    const checkoutPrefix = checkoutLocale === 'en' ? '' : `/${checkoutLocale}`;
    const cancelUrl = `${baseUrl}${checkoutPrefix}/checkout?product=${encodeURIComponent(product.productId)}&redirect=${encodeURIComponent(safeRedirectPath)}&canceled=1`;

    const checkout = await createCheckout({
      userId: session.user.id,
      userEmail: session.user.email,
      productName: product.productName,
      planName: product.planName,
      credits: product.credits,
      creditsValidDays: product.creditsValidDays,
      paymentOrder: {
        productId: product.productId,
        price: { amount: chargeAmount, currency: product.currency },
        type: product.type,
        description: product.description,
        successUrl,
        cancelUrl,
        customer: {
          email: session.user.email,
          name: session.user.name,
        },
        plan: product.plan
          ? {
              name: product.plan.name,
              interval: product.plan.interval,
              intervalCount: product.plan.intervalCount,
            }
          : undefined,
        paymentMethodTypes: product.paymentMethodTypes,
        checkoutUi: ui_mode === 'embedded' ? 'embedded' : 'hosted',
        welcomeOffer,
        metadata: welcomeOffer
          ? {
              offer: retention ? 'retention-30-v1' : 'welcome-membership-50',
              offer_started_at: String((retention ?? offer)!.startsAt),
              offer_expires_at: String((retention ?? offer)!.expiresAt),
              original_amount: String(chargeAmount),
              expected_amount: String(netAmount),
            }
          : undefined,
      },
      provider: providerKey,
    });

    const productSnapshot = {
      productId: product.productId,
      productName: product.productName,
      priceInCents: netAmount,
      listPriceInCents: product.priceInCents,
      currency: product.currency,
      credits: product.credits,
      creditsValidDays: product.creditsValidDays,
      recurring: product.type === PaymentType.SUBSCRIPTION,
      billingInterval: product.plan?.interval,
      creditSchedule: product.creditSchedule,
      prepaidMonths: product.membership?.durationMonths,
      paymentMethods: product.paymentMethodTypes ?? ['card'],
      offer,
      retentionOffer: retention
        ? {
            ...retention,
            state: 'reserved' as const,
            expiresAt: checkout.checkoutResult?.expires_at
              ? Number(checkout.checkoutResult.expires_at) * 1000
              : retention.expiresAt,
          }
        : undefined,
      checkoutExpiresAt: checkout.checkoutResult?.expires_at
        ? Number(checkout.checkoutResult.expires_at) * 1000
        : undefined,
    };
    const payload =
      ui_mode === 'embedded'
        ? {
            client_secret: checkout.checkoutInfo.clientSecret,
            session_id: checkout.checkoutInfo.sessionId,
            publishable_key: configs.stripe_publishable_key,
            product: productSnapshot,
          }
        : {
            checkout_url: checkout.checkoutInfo.checkoutUrl,
            session_id: checkout.checkoutInfo.sessionId,
          };
    return respData(payload, {
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch (error: any) {
    console.error('checkout error:', error);
    return respErr(error.message || 'Checkout failed');
  }
}

export const Route = createFileRoute('/api/payment/checkout')({
  server: {
    handlers: { POST },
  },
});
