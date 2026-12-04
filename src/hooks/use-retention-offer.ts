import { useEffect, useState } from 'react';

import { useSession } from '@/core/auth/client';
import {
  readStoredRetentionOffer,
  RETENTION_OFFER_EVENT,
} from '@/lib/retention-offer';

export function useRetentionOfferToken() {
  const { data: session } = useSession();
  const [token, setToken] = useState<string | undefined>();
  useEffect(() => {
    const update = () => {
      const value = session?.user
        ? readStoredRetentionOffer(session.user.id)
        : null;
      setToken(value?.applied ? value.token : undefined);
    };
    update();
    window.addEventListener(RETENTION_OFFER_EVENT, update);
    window.addEventListener('storage', update);
    return () => {
      window.removeEventListener(RETENTION_OFFER_EVENT, update);
      window.removeEventListener('storage', update);
    };
  }, [session?.user?.id]);
  return token;
}
