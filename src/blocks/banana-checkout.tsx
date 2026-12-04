import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CheckoutProduct } from '@/types/checkout';

import { useSession } from '@/core/auth/client';
import { useRouter } from '@/core/i18n/navigation';
import { envConfigs } from '@/config';
import { trackFunnelEvent } from '@/lib/analytics-events';
import { ApiError, apiPost } from '@/lib/api-client';
import {
  clearCheckoutIntent,
  markCheckoutDeparture,
  readCheckoutIntent,
  saveCheckoutIntent,
} from '@/lib/checkout-retention';
import { localizeNotice } from '@/lib/localized-notice';
import { safeWaffoCheckoutUrl } from '@/lib/waffo-config';
import { m } from '@/paraglide/messages.js';
import { getLocale, localizeHref } from '@/paraglide/runtime.js';
import { useMembershipOffer } from '@/hooks/use-membership-offer';
import { usePublicConfig } from '@/hooks/use-public-config';
import { useRetentionOfferToken } from '@/hooks/use-retention-offer';
import { BananaCheckout } from '@/components/banana-checkout';
import { StripeEmbeddedCheckout } from '@/components/stripe-embedded-checkout';

import '@/styles/membership-offer.css';

type CheckoutSessionView = {
  state?: string;
  productId?: string;
  mode?: 'embedded' | 'hosted';
  client_secret?: string;
  publishable_key?: string;
  checkout_url?: string;
  session_id?: string;
  product?: CheckoutProduct;
};

export function Checkout({
  productId,
  returnPath,
  returned = false,
}: {
  productId: string;
  returnPath: string;
  returned?: boolean;
}) {
  const { data: session, isPending: sessionPending } = useSession();
  const cache = useQueryClient();
  const router = useRouter();
  const retentionToken = useRetentionOfferToken();
  const [returnResolved, setReturnResolved] = useState<string | null>(null);
  const returnKey = JSON.stringify([
    session?.user?.id,
    productId,
    returnPath,
    returned,
  ]);
  // Public checkout HTML is prerendered without query parameters. Resolve the
  // return marker after hydration, before enabling any payment creation query.
  const [hasPriorCheckout, setHasPriorCheckout] = useState(false);
  const initializedReturn = useRef<string | null>(null);
  const restartRequested = useRef(false);
  useEffect(() => {
    if (sessionPending || initializedReturn.current === returnKey) return;
    initializedReturn.current = returnKey;
    restartRequested.current = false;
    const previous = session?.user ? readCheckoutIntent(session.user.id) : null;
    setHasPriorCheckout(previous?.productId === productId);
    const cached = cache.getQueryData<CheckoutSessionView>([
      'embedded-checkout',
      session?.user?.id,
      productId,
      returnPath,
    ]);
    if (
      returned ||
      previous?.productId === productId ||
      ['paid', 'processing'].includes(cached?.state || '')
    )
      cache.removeQueries({
        queryKey: [
          'embedded-checkout',
          session?.user?.id,
          productId,
          returnPath,
        ],
        exact: true,
      });
    setReturnResolved(returnKey);
  }, [
    sessionPending,
    session?.user?.id,
    productId,
    returnPath,
    returned,
    cache,
    returnKey,
  ]);
  const remember = (
    sessionId?: string,
    provider = 'stripe',
    startedAt = Date.now()
  ) => {
    if (
      session?.user &&
      sessionId &&
      /^[a-zA-Z0-9_-]{8,240}$/.test(sessionId) &&
      (provider === 'waffo' || sessionId.startsWith('cs_'))
    )
      saveCheckoutIntent({
        userId: session.user.id,
        productId,
        sessionId,
        returnPath,
        savedAt: startedAt,
      });
  };
  const configs = usePublicConfig();
  const products = useMembershipOffer();
  const product = products.products?.find(
    (item) => item.productId === productId
  );
  const catalogProductId = product?.productId;
  const lastViewedProduct = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!catalogProductId || lastViewedProduct.current === catalogProductId)
      return;
    lastViewedProduct.current = catalogProductId;
    trackFunnelEvent('checkout_page_view', {
      product_id: catalogProductId,
      locale: getLocale(),
    });
  }, [catalogProductId]);
  const stripeReady =
    configs.data?.stripe_ready === 'true' &&
    configs.data?.stripe_enabled === 'true';
  const waffoReady = Boolean(
    product &&
    configs.data?.waffo_checkout_products?.split(',').includes(productId) &&
    product.priceInCents === (product.listPriceInCents ?? product.priceInCents)
  );
  const ready = stripeReady || waffoReady;
  function reportCheckoutSession(provider: string, failed = false) {
    if (failed) {
      trackFunnelEvent('checkout_session_failed', {
        product_id: productId,
        provider,
        error_code: 'session_unavailable',
      });
      return;
    }
    trackFunnelEvent('checkout_started', { product: productId, provider });
    trackFunnelEvent('checkout_session_created', {
      product_id: productId,
      provider,
    });
  }
  const checkout = useQuery({
    queryKey: ['embedded-checkout', session?.user?.id, productId, returnPath],
    enabled:
      !!session?.user &&
      !!product &&
      (stripeReady || hasPriorCheckout) &&
      returnResolved === returnKey,
    queryFn: async (): Promise<CheckoutSessionView> => {
      const previous = session?.user
        ? readCheckoutIntent(session.user.id)
        : null;
      if (previous?.productId === productId) {
        // Ordinary checkout reuses an unpaid session without a recovery card.
        // The server validates ownership, current settlement and reserved price.
        const existing = await apiPost<CheckoutSessionView>(
          '/api/payment/recovery',
          { session_id: previous.sessionId }
        );
        if (existing.productId !== productId)
          throw new ApiError(409, m['checkout.error']());
        if (['paid', 'processing'].includes(existing.state || ''))
          return existing;
        if (existing.state !== 'ready') {
          if (['expired', 'closed'].includes(existing.state || ''))
            clearCheckoutIntent();
          throw new ApiError(409, m['checkout.error']());
        }
        if (
          existing.mode === 'embedded' &&
          existing.client_secret &&
          existing.publishable_key
        )
          return { ...existing, session_id: previous.sessionId };
        if (existing.mode === 'hosted' && existing.checkout_url) {
          const url = new URL(existing.checkout_url);
          if (
            url.protocol === 'https:' &&
            url.hostname === 'checkout.stripe.com'
          )
            return { ...existing, session_id: previous.sessionId };
        }
        throw new ApiError(409, m['checkout.error']());
      }
      // A return without a verifiable intent never creates an order on its own.
      if (returned && !restartRequested.current)
        throw new ApiError(409, m['checkout.error']());
      if (!stripeReady) return {};
      const startedAt = Date.now();
      try {
        const result = await apiPost<{
          client_secret: string;
          session_id: string;
          publishable_key: string;
          product?: CheckoutProduct;
        }>('/api/payment/checkout', {
          product_id: productId,
          payment_provider: 'stripe',
          redirect: returnPath,
          ui_mode: 'embedded',
          locale: getLocale(),
          expected_total: product?.priceInCents,
          retention_token: product?.retentionOffer ? retentionToken : undefined,
        });
        reportCheckoutSession('stripe');
        remember(result.session_id, 'stripe', startedAt);
        return result;
      } catch (error) {
        reportCheckoutSession('stripe', true);
        throw error;
      }
    },
    // Opening a checkout creates a pending order. Do not repeat it on focus,
    // remount, reconnect or a transient error; retry only at the user's request.
    staleTime: Infinity,
    gcTime: 15 * 60_000,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
  });
  useEffect(() => {
    if (returnResolved !== returnKey) return;
    if (!['paid', 'processing'].includes(checkout.data?.state || '')) return;
    if (checkout.data?.state === 'paid') clearCheckoutIntent();
    router.replace('/settings/billing');
  }, [checkout.data?.state, returnResolved, returnKey]);
  const settlementPending = ['paid', 'processing'].includes(
    checkout.data?.state || ''
  );
  const displayedProduct = checkout.data?.product ?? product;
  const waffoAvailable =
    waffoReady &&
    !displayedProduct?.retentionOffer &&
    (!hasPriorCheckout || checkout.data?.state === 'ready');
  const hostedCheckout = useMutation({
    mutationKey: ['hosted-checkout-fallback', session?.user?.id, productId],
    mutationFn: async () => {
      const startedAt = Date.now();
      // The checkout route is rate limited. Waiting also prevents a quick
      // fallback from racing an embedded request whose response was lost.
      await new Promise((resolve) => window.setTimeout(resolve, 1100));
      const result = await apiPost<{
        checkout_url?: string;
        session_id?: string;
      }>('/api/payment/checkout', {
        product_id: productId,
        payment_provider: 'stripe',
        redirect: returnPath,
        ui_mode: 'hosted',
        locale: getLocale(),
        expected_total: displayedProduct?.priceInCents,
        retention_token: displayedProduct?.retentionOffer
          ? retentionToken
          : undefined,
      });
      remember(result.session_id, 'stripe', startedAt);
      const checkoutUrl = new URL(result.checkout_url || '');
      if (
        checkoutUrl.protocol !== 'https:' ||
        checkoutUrl.hostname !== 'checkout.stripe.com'
      ) {
        throw new Error('Stripe checkout URL was not returned');
      }
      return checkoutUrl.href;
    },
    onSuccess: (checkoutUrl) => {
      reportCheckoutSession('stripe_hosted_fallback');
      window.location.assign(checkoutUrl);
    },
    onError: () => reportCheckoutSession('stripe_hosted_fallback', true),
  });
  const waffoCheckout = useMutation({
    mutationKey: ['waffo-checkout', session?.user?.id, productId],
    mutationFn: async () => {
      const startedAt = Date.now();
      const result = await apiPost<{
        checkout_url: string;
        session_id?: string;
      }>('/api/payment/waffo-checkout', {
        product_id: productId,
        redirect: returnPath,
        expected_total: displayedProduct?.priceInCents,
      });
      const url = safeWaffoCheckoutUrl(result.checkout_url);
      remember(result.session_id, 'waffo', startedAt);
      return url;
    },
    onSuccess: (url) => {
      reportCheckoutSession('waffo');
      window.location.assign(url);
    },
    onError: () => reportCheckoutSession('waffo', true),
  });
  const checkoutError =
    waffoCheckout.error ||
    hostedCheckout.error ||
    checkout.error ||
    products.error;
  const errorMessage = checkoutError
    ? checkoutError instanceof ApiError
      ? checkoutError.message
      : m['checkout.error']()
    : undefined;
  const fallbackAvailable =
    !!session?.user &&
    !!product &&
    stripeReady &&
    !settlementPending &&
    (!!checkout.data?.client_secret ||
      (!hasPriorCheckout &&
        !!checkout.error &&
        !(checkout.error instanceof ApiError)));
  const callback = `/checkout?product=${encodeURIComponent(productId)}&redirect=${encodeURIComponent(returnPath)}${returned ? '&canceled=1' : ''}`;
  return (
    <BananaCheckout
      brand={envConfigs.app_name}
      logo={envConfigs.app_logo}
      locale={getLocale()}
      product={displayedProduct}
      email={session?.user?.email}
      loading={products.isPending || configs.isPending || sessionPending}
      pending={checkout.isFetching || waffoCheckout.isPending}
      error={
        checkoutError
          ? localizeNotice(errorMessage, undefined, 'error')
          : undefined
      }
      fallbackAvailable={fallbackAvailable}
      fallbackPending={hostedCheckout.isPending}
      paymentForm={
        returnResolved === returnKey &&
        !settlementPending &&
        (checkout.data || (!!session?.user && waffoReady)) ? (
          <>
            {checkout.data?.client_secret && checkout.data.publishable_key && (
              <StripeEmbeddedCheckout
                productId={productId}
                clientSecret={checkout.data.client_secret}
                publishableKey={checkout.data.publishable_key}
                loadingLabel={m['checkout.working']()}
                errorLabel={m['checkout.error']()}
                retryLabel={m['checkout.retry']()}
                fallbackLabel={m['checkout.fallback']()}
                fallbackPending={hostedCheckout.isPending}
                onFallback={() => hostedCheckout.mutate()}
              />
            )}
            {checkout.data?.checkout_url && (
              <button
                type="button"
                className="checkout-pay"
                onClick={() => {
                  const url = new URL(checkout.data!.checkout_url!);
                  if (
                    url.protocol === 'https:' &&
                    url.hostname === 'checkout.stripe.com'
                  )
                    window.location.assign(url.href);
                }}
              >
                {m['checkout.pay']()}
              </button>
            )}
            {!!session?.user && waffoAvailable && (
              <button
                type="button"
                className="checkout-pay"
                disabled={
                  waffoCheckout.isPending ||
                  checkout.isFetching ||
                  hostedCheckout.isPending
                }
                onClick={() => waffoCheckout.mutate()}
              >
                {waffoCheckout.isPending
                  ? m['checkout.working']()
                  : m['checkout.waffo']()}
              </button>
            )}
          </>
        ) : undefined
      }
      copy={{
        back: m['checkout.back'](),
        title: m['checkout.title'](),
        description: m['checkout.description'](),
        headline: m['checkout.headline'](),
        accent: m['checkout.accent'](),
        intro: m['checkout.intro'](),
        details: m['checkout.details'](),
        credits: m['checkout.credits'](),
        validity: m['checkout.validity'](),
        renewal: m['checkout.renewal'](),
        monthly: m['checkout.monthly'](),
        yearly: m['checkout.yearly'](),
        perMonth: m['checkout.per_month'](),
        annualSchedule: m['checkout.annual_schedule'](),
        monthlyCycle: m['checkout.monthly_cycle'](),
        once: m['checkout.once'](),
        prepaid: m['checkout.prepaid'](),
        days: m['checkout.days'](),
        cycle: m['checkout.cycle'](),
        email: m['checkout.email'](),
        method: m['checkout.method'](),
        card: m['checkout.card'](),
        alipay: m['checkout.alipay'](),
        pay: m['checkout.pay'](),
        working: m['checkout.working'](),
        secure: waffoAvailable
          ? m['checkout.secure_provider']()
          : m['checkout.secure'](),
        coupon: m['checkout.coupon'](),
        total: m['checkout.total'](),
        terms: m['checkout.terms'](),
        refund: m['checkout.refund'](),
        privacy: m['checkout.privacy'](),
        contact: m['checkout.contact'](),
        delivery: m['checkout.delivery'](),
        creditHistory: m['checkout.credit_history'](),
        tax: waffoAvailable
          ? m['checkout.tax_provider']()
          : m['checkout.tax'](),
        signin: m['checkout.signin'](),
        missing: m['checkout.missing'](),
        unavailable: m['checkout.error'](),
        retry: m['checkout.retry'](),
        fallback: m['checkout.fallback'](),
        offer: displayedProduct?.retentionOffer
          ? m['retention.offer.badge']()
          : m['offer.badge'](),
        offerTerms: displayedProduct?.retentionOffer
          ? m['retention.offer.terms']()
          : m['offer.terms'](),
        offerRules: m['offer.rules'](),
        renewalPrice: (displayedProduct?.billingInterval === 'year'
          ? m['offer.renewal_year_short']
          : m['offer.renewal_month_short'])({
          price: displayedProduct
            ? new Intl.NumberFormat(getLocale(), {
                style: 'currency',
                currency: displayedProduct.currency,
                currencyDisplay: 'code',
              }).format(
                (displayedProduct.listPriceInCents ??
                  displayedProduct.priceInCents) / 100
              )
            : '',
        }),
      }}
      onCheckout={() => {
        if (!session?.user) {
          trackFunnelEvent('login_required', {
            product_id: productId,
            provider: stripeReady ? 'stripe' : 'waffo',
          });
          window.location.assign(
            localizeHref(`/sign-in?callbackUrl=${encodeURIComponent(callback)}`)
          );
          return;
        }
      }}
      signedIn={!!session?.user}
      ready={ready}
      backHref="/pricing"
      onBack={() => {
        if (session?.user) markCheckoutDeparture(session.user.id, productId);
      }}
      onFallback={() => hostedCheckout.mutate()}
      onRetry={() => {
        waffoCheckout.reset();
        hostedCheckout.reset();
        products.refetch();
        configs.refetch();
        if (checkout.isError) {
          restartRequested.current = true;
          if (!session?.user || !readCheckoutIntent(session.user.id))
            setHasPriorCheckout(false);
          void checkout.refetch();
        }
      }}
    />
  );
}
