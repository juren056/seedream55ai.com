import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { CheckoutProduct } from '@/types/checkout';

import { useSession } from '@/core/auth/client';
import { apiGet, apiPost } from '@/lib/api-client';

export function useMembershipOffer() {
  const { data: session, isPending } = useSession();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const query = useQuery({
    queryKey: ['checkout-products', session?.user?.id ?? 'guest'],
    queryFn: () =>
      session?.user
        ? apiPost<CheckoutProduct[]>(
            '/api/payment/products?offer=welcome50-v1',
            {}
          )
        : apiGet<CheckoutProduct[]>('/api/payment/products?offer=welcome50-v1'),
    enabled: mounted && !isPending,
    staleTime: 60_000,
    retry: 1,
  });
  const raw = query.data?.find((product) => product.offer)?.offer;
  const clock = useRef({ source: raw, at: 0 });
  if (clock.current.source !== raw)
    clock.current = {
      source: raw,
      at: typeof performance === 'undefined' ? 0 : performance.now(),
    };
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (raw?.state !== 'active') return;
    const timer = window.setInterval(() => {
      setTick((v) => v + 1);
      if (
        raw.expiresAt !== null &&
        raw.serverNow + performance.now() - clock.current.at >= raw.expiresAt
      )
        window.clearInterval(timer);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [raw]);
  void tick;
  const serverNow = raw
    ? raw.serverNow + (mounted ? performance.now() - clock.current.at : 0)
    : 0;
  const remainingMs = raw?.expiresAt
    ? Math.max(0, raw.expiresAt - serverNow)
    : 0;
  const state =
    raw?.state === 'active' && remainingMs === 0 ? 'expired' : raw?.state;
  const products = mounted
    ? query.data?.map((product) =>
        product.offer?.state === 'active' && state === 'expired'
          ? {
              ...product,
              priceInCents: product.listPriceInCents ?? product.priceInCents,
              offer: { ...product.offer, state: 'expired' as const },
            }
          : product
      )
    : undefined;
  return {
    ...query,
    products,
    offer: raw && mounted ? { ...raw, state: state!, remainingMs } : undefined,
    signedIn: !!session?.user,
  };
}
