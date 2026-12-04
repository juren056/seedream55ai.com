import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { useSession } from '@/core/auth/client';
import { apiPost } from '@/lib/api-client';

const taskKeys: Record<string, number> = {
  'nano-site-task': 2,
  'creative-task': 1,
  'dedicated-tool-task': 1,
  'homepage-image-task': 1,
  'minimax-h3-task': 1,
  'seedream-image-pack': 2,
  'layer-submit-task': 2,
  'public-model-task': 1,
  'scenario-image-task': 1,
  'media-tool-task': 1,
};
/** Observe the already-running task queries. No new polling, timers or generation requests. */
export function BackgroundTaskNotifications() {
  const client = useQueryClient();
  const { data: session } = useSession();
  useEffect(() => {
    if (!session?.user) return;
    const active = new Set<string>();
    const tracked = new Map<
      string,
      { away: boolean; pending: Promise<unknown> }
    >();
    const update = () => {
      for (const query of client.getQueryCache().getAll()) {
        const key = String(query.queryKey[0]),
          position = taskKeys[key];
        if (
          position === undefined ||
          (key === 'homepage-image-task' && query.queryKey[2])
        )
          continue;
        const id = query.queryKey[position];
        if (typeof id !== 'string' || !id) continue;
        const data = query.state.data as { status?: string } | undefined;
        if (
          data &&
          !['pending', 'processing', 'success', 'failed'].includes(
            data.status || ''
          )
        )
          continue;
        const terminal = ['success', 'failed'].includes(data?.status || '');
        if (!terminal && query.getObserversCount() > 0) active.add(id);
        if (!active.has(id)) continue;
        const away =
          document.visibilityState !== 'visible' ||
          query.getObserversCount() === 0;
        const previous = tracked.get(id);
        if (terminal) active.delete(id);
        if ((!previous && !away) || (previous?.away === away && !terminal))
          continue;
        // Serialize visibility changes so a late hidden request cannot override return.
        const pending = (previous?.pending || Promise.resolve())
          .catch(() => {})
          .then(() =>
            apiPost('/api/notifications/task-watch', { taskId: id, away })
          )
          .then(() =>
            client.invalidateQueries({
              queryKey: ['notifications', session.user.id],
            })
          )
          .catch(() => {});
        tracked.set(id, { away, pending });
      }
    };
    const unsubscribe = client.getQueryCache().subscribe((event) => {
      if (
        event.type === 'observerRemoved' ||
        event.type === 'observerAdded' ||
        event.type === 'updated'
      )
        update();
    });
    update();
    document.addEventListener('visibilitychange', update);
    return () => {
      unsubscribe();
      document.removeEventListener('visibilitychange', update);
    };
  }, [client, session?.user?.id]);
  return null;
}
