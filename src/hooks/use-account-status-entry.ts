import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { useSession } from '@/core/auth/client';
import type {
  PublicAccountStatus,
  PublicRestriction,
} from '@/lib/account-status-view';
import { apiGet } from '@/lib/api-client';

/** A passive observer of the existing user-scoped status cache, without polling. */
export function useAccountStatusEntry() {
  const { data: session } = useSession();
  const query = useQuery({
    queryKey: ['account-status', session?.user?.id || 'verified-only'],
    queryFn: () => apiGet<PublicAccountStatus>('/api/account-status'),
    enabled: !!session?.user,
    staleTime: 60000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  });
  const [clock, setClock] = useState(Date.now);
  const states =
    session?.user && query.data
      ? [query.data.account, query.data.generation].filter((s) =>
          ['restricted', 'suspended', 'banned'].includes(s.status)
        )
      : [];
  // An indefinite restriction takes precedence; otherwise show the last expiry.
  const restriction: PublicRestriction | undefined =
    states.find((s) => !s.until) ||
    states.sort((a, b) => Date.parse(b.until!) - Date.parse(a.until!))[0];
  useEffect(() => {
    setClock(Date.now());
    if (!restriction?.until) return;
    const timer = setInterval(() => setClock(Date.now()), 30000);
    return () => clearInterval(timer);
  }, [restriction?.until, query.dataUpdatedAt]);
  const now =
    clock +
    (query.data ? Date.parse(query.data.serverNow) - query.dataUpdatedAt : 0);
  // At zero keep the restricted state. The existing status page confirms expiry.
  return {
    restriction,
    now,
    stale: query.isError,
    statusHref:
      !session?.user ||
      query.data?.limitedAccess ||
      ['suspended', 'banned'].includes(query.data?.account.status || '')
        ? '/account-status'
        : '/settings/account-status',
  };
}
