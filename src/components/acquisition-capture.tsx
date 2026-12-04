import { useEffect, useRef } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useLocation } from '@tanstack/react-router';

import { useSession } from '@/core/auth/client';
import {
  acquisitionIdentityBoundary,
  captureAcquisition,
} from '@/lib/acquisition-client';

export function AcquisitionCapture() {
  const href = useLocation({ select: (location) => location.href });
  const { data: session, isPending } = useSession();
  const previousUser = useRef<string | null>(null);
  const mutation = useMutation({ mutationFn: captureAcquisition });
  useEffect(() => {
    if (isPending) return;
    const id = session?.user.id || null;
    if (id !== previousUser.current) acquisitionIdentityBoundary();
    previousUser.current = id;
    if (!id) mutation.mutate();
  }, [href, session?.user.id, isPending]);
  return null;
}
