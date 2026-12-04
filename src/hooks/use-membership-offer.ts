import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { CheckoutProduct } from '@/types/checkout';

import { useSession } from '@/core/auth/client';
import { apiGet, apiPost } from '@/lib/api-client';
import { useRetentionOfferToken } from '@/hooks/use-retention-offer';

export function useMembershipOffer(initialize = true) {
  const { data: session, isPending } = useSession();
  const retentionToken = useRetentionOfferToken();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const query = useQuery({
    queryKey: [
      'checkout-products',
      session?.user?.id ?? 'guest',
      session?.user && !initialize ? 'read' : 'default',
      retentionToken,
    ],
    queryFn: async () => {
      const products =
        session?.user && initialize
          ? await apiPost<CheckoutProduct[]>(
              '/api/payment/products?offer=welcome50-v1',
              { retention_token: retentionToken }
            )
          : await apiGet<CheckoutProduct[]>(
              '/api/payment/products?offer=welcome50-v1',
              retentionToken
                ? { headers: { 'X-Retention-Offer': retentionToken } }
                : undefined
            );
      // Keep the server clock anchor with the shared query result. A new
      // observer must account for time already spent in the query cache.
      return { products, receivedAt: performance.now() };
    },
    enabled: mounted && !isPending,
    staleTime: 60_000,
    retry: 1,
  });
  const snapshot = query.data;
  const raw = snapshot?.products.find((product) => product.offer)?.offer;
  const retentionRaw = snapshot?.products.find(
    (product) => product.retentionOffer
  )?.retentionOffer;
  const clock = retentionRaw ?? raw;
  const receivedAt = snapshot?.receivedAt ?? 0;
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (clock?.state !== 'active') return;
    let timer = 0;
    const update = () => {
      window.clearTimeout(timer);
      setTick((v) => v + 1);
      const left =
        (clock.expiresAt || 0) -
        (clock.serverNow + performance.now() - receivedAt);
      if (!document.hidden && left > 0)
        timer = window.setTimeout(
          update,
          left >= 86_400_000
            ? Math.min(60_000, left - 86_400_000 + 1000)
            : Math.min(left, 1000)
        );
    };
    update();
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, [clock, receivedAt]);
  void tick;
  const serverNow = raw
    ? raw.serverNow + (mounted ? performance.now() - receivedAt : 0)
    : 0;
  const remainingMs = raw?.expiresAt
    ? Math.max(0, raw.expiresAt - serverNow)
    : 0;
  const state =
    raw?.state === 'active' && remainingMs === 0 ? 'expired' : raw?.state;
  const retentionRemaining = retentionRaw
    ? Math.max(
        0,
        retentionRaw.expiresAt -
          (retentionRaw.serverNow +
            (mounted ? performance.now() - receivedAt : 0))
      )
    : 0;
  const products = mounted
    ? snapshot?.products.map((product) =>
        (product.offer?.state === 'active' && state === 'expired') ||
        (product.retentionOffer?.state === 'active' && retentionRemaining === 0)
          ? {
              ...product,
              priceInCents: product.listPriceInCents ?? product.priceInCents,
              offer: product.offer
                ? { ...product.offer, state: 'expired' as const }
                : undefined,
              retentionOffer: undefined,
            }
          : product
      )
    : undefined;
  return {
    ...query,
    data: snapshot?.products,
    products,
    offer: raw && mounted ? { ...raw, state: state!, remainingMs } : undefined,
    signedIn: !!session?.user,
    retention:
      retentionRaw && mounted
        ? { ...retentionRaw, remainingMs: retentionRemaining }
        : undefined,
  };
}
