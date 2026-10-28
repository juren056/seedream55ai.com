import { useEffect } from 'react';
import { useLocation } from '@tanstack/react-router';

import { useSession } from '@/core/auth/client';
import { completeAuthAnalytics } from '@/lib/auth-analytics';

/** Shared across all callback destinations, not just the legacy workspace. */
export function AuthCompletion() {
  const { data: session } = useSession();
  const pathname = useLocation({ select: (location) => location.pathname });
  useEffect(() => {
    // Auth pages immediately hard-navigate. Consume the marker at the final
    // destination, where queued analytics can finish loading without being lost.
    if (
      session?.user &&
      !/\/(sign-in|sign-up|verify-email)(\/|$)/.test(pathname)
    )
      completeAuthAnalytics();
  }, [session?.user?.id, pathname]);
  return null;
}
