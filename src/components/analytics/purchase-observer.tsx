import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocation } from '@tanstack/react-router';

import { useSession } from '@/core/auth/client';
import type { Ga4PurchaseEvent } from '@/lib/analytics-events';
import { claimAnalyticsObservation } from '@/lib/analytics-observation';
import { classifyAnalyticsTraffic } from '@/lib/analytics-traffic';
import { apiGet } from '@/lib/api-client';

export function PurchaseObserver({ enabled }: { enabled: boolean }) {
  const { data: session } = useSession();
  const pathname = useLocation({ select: (l) => l.pathname });
  const query = useQuery({
    queryKey: ['purchase-observation', session?.user?.id, pathname],
    enabled: enabled && !!session?.user,
    queryFn: () =>
      apiGet<{ state: string; event?: Ga4PurchaseEvent | null }>(
        '/api/payment/analytics'
      ),
    staleTime: 30_000,
    retry: false,
    refetchOnWindowFocus: false,
    refetchInterval: (q) =>
      q.state.data?.state === 'pending' && q.state.dataUpdateCount < 6
        ? 5000
        : false,
  });
  useEffect(() => {
    const event = query.data?.event;
    const target = window as typeof window & {
      gtag?: (...args: unknown[]) => void;
    };
    if (!event || !target.gtag) return;
    let storage: Storage | undefined;
    try {
      storage = window.localStorage;
    } catch {
      /* Optional storage. */
    }
    if (
      !claimAnalyticsObservation(
        'purchase',
        event.params.transaction_id,
        storage
      )
    )
      return;
    let traffic: 'internal' | undefined;
    try {
      traffic = classifyAnalyticsTraffic(
        pathname,
        window.location.search,
        sessionStorage
      );
    } catch {
      /* Optional storage. */
    }
    target.gtag('event', 'purchase', {
      ...event.params,
      ...(traffic ? { traffic_type: traffic } : {}),
    });
  }, [query.data, pathname]);
  return null;
}
