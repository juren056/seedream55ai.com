import { useQuery } from '@tanstack/react-query';

import { useSession } from '@/core/auth/client';
import { apiGet } from '@/lib/api-client';

/** Default hidden: SSR, session changes and failed checks must not advertise rewards. */
export function useRewardVisibility() {
  const { data: session, isPending } = useSession();
  const visibility = useQuery({
    queryKey: ['reward-visibility', session?.user?.id ?? 'anonymous'],
    queryFn: () => apiGet<{ showRewards: boolean }>('/api/reward-visibility'),
    enabled: !isPending,
    staleTime: 0,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: 'always',
  });
  return !isPending && visibility.isSuccess && visibility.data.showRewards;
}
