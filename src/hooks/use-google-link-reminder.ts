import { useQuery } from '@tanstack/react-query';

import { useSession } from '@/core/auth/client';
import { apiGet } from '@/lib/api-client';
import { GOOGLE_BINDING_REWARDS_ENABLED } from '@/lib/registration-rewards';

export function useGoogleLinkReminder() {
  const { data: session } = useSession();
  const query = useQuery({
    queryKey: ['account-login-methods', session?.user.id],
    queryFn: () =>
      apiGet<{
        providers: string[];
        googleLinkPending: boolean;
        welcomeReward: {
          status: 'available' | 'claimed' | 'unavailable';
          credits: number;
          signupCredits?: number;
          validDays?: number;
        };
      }>('/api/user/login-methods'),
    enabled: GOOGLE_BINDING_REWARDS_ENABLED && !!session?.user,
    staleTime: 0,
    refetchOnWindowFocus: 'always',
    refetchInterval: GOOGLE_BINDING_REWARDS_ENABLED ? 60_000 : false,
    refetchIntervalInBackground: false,
    retry: 1,
  });
  return {
    ...query,
    pendingLink:
      GOOGLE_BINDING_REWARDS_ENABLED &&
      !!session?.user &&
      query.isSuccess &&
      query.data.googleLinkPending === true,
  };
}
