import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { useSession } from '@/core/auth/client';
import type { PublicAccountStatus } from '@/lib/account-status-view';
import { apiGet } from '@/lib/api-client';

export function useAccountStatus(detail = false) {
  const { data: session } = useSession();
  const query = useQuery({
    queryKey: ['account-status', session?.user?.id || 'verified-only'],
    queryFn: () => apiGet<PublicAccountStatus>('/api/account-status'),
    enabled: detail || !!session?.user,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: 'always',
    staleTime: 60000,
    gcTime: 0,
    retry: false,
  });
  const [clock, setClock] = useState(Date.now),
    [restored, setRestored] = useState(false);
  const offset = useRef(0),
    checked = useRef(new Set<string>()),
    previous = useRef<boolean | undefined>(undefined);
  useEffect(() => {
    previous.current = undefined;
    checked.current.clear();
    setRestored(false);
  }, [session?.user?.id]);
  useEffect(() => {
    if (!query.data) return;
    offset.current = Date.parse(query.data.serverNow) - Date.now();
    setClock(Date.now() + offset.current);
    if (previous.current === false && query.data.canGenerate) setRestored(true);
    if (!query.data.canGenerate) setRestored(false);
    previous.current = query.data.canGenerate;
  }, [query.data]);
  const deadlines = query.data
    ? [query.data.account.until, query.data.generation.until].filter(
        (v): v is string => !!v
      )
    : [];
  const key = deadlines.join('|');
  useEffect(() => {
    if (!key) return;
    const timer = setInterval(
      () => setClock(Date.now() + offset.current),
      30000
    );
    return () => clearInterval(timer);
  }, [key]);
  useEffect(() => {
    const values = key
      .split('|')
      .filter(Boolean)
      .filter((v) => !checked.current.has(v));
    if (!values.length) return;
    const nearest = values.sort((a, b) => Date.parse(a) - Date.parse(b))[0];
    const delay = Math.min(
      2147483647,
      Math.max(0, Date.parse(nearest) - clock)
    );
    const timer = setTimeout(() => {
      if (Date.parse(nearest) > Date.now() + offset.current) {
        setClock(Date.now() + offset.current);
        return;
      }
      checked.current.add(nearest);
      void query.refetch();
    }, delay + 50);
    return () => clearTimeout(timer);
  }, [key, clock, query.refetch]);
  useEffect(() => {
    if (!session?.user && !detail) return;
    const refresh = () => {
      void query.refetch();
    };
    window.addEventListener('account-status-refresh', refresh);
    return () => window.removeEventListener('account-status-refresh', refresh);
  }, [session?.user?.id, detail, query.refetch]);
  return { ...query, now: clock, restored };
}
