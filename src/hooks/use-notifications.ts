import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useSession } from '@/core/auth/client';
import { apiGet, apiPost } from '@/lib/api-client';
import type { NotificationCategory } from '@/lib/system-notifications';
import { toast } from '@/lib/toast';
import type { NotificationList } from '@/lib/user-notifications';
import { m } from '@/paraglide/messages.js';

export function notificationListOptions(
  userId: string | undefined,
  page = 1,
  filter: { category?: NotificationCategory; unread?: boolean } = {}
) {
  return {
    queryKey: [
      'notifications',
      userId,
      'list',
      page,
      {
        category: filter.category || undefined,
        unread: filter.unread || undefined,
      },
    ],
    queryFn: () =>
      apiGet<NotificationList>(
        `/api/notifications?page=${page}${filter.category ? `&category=${filter.category}` : ''}${filter.unread ? '&unread=1' : ''}`
      ),
    staleTime: 60000,
    refetchOnWindowFocus: false,
    retry: 1,
  };
}

export function useUnreadNotifications() {
  const { data: session } = useSession();
  return useQuery({
    queryKey: ['notifications', session?.user?.id, 'unread'],
    queryFn: () => apiGet<{ unread: number }>('/api/notifications?summary=1'),
    enabled: !!session?.user,
    staleTime: 15000,
    refetchInterval: 60000,
    refetchIntervalInBackground: false,
    retry: 1,
  });
}

export function useReadAllNotifications(userId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationKey: ['read-all-notifications', userId],
    mutationFn: () =>
      apiPost<{ unread: number; readAt: string }>('/api/notifications', {
        action: 'read-all',
      }),
    retry: false,
    onSuccess: async (result) => {
      await qc.cancelQueries({ queryKey: ['notifications', userId] });
      qc.setQueryData(['notifications', userId, 'unread'], {
        unread: result.unread,
      });
      await qc.invalidateQueries({
        queryKey: ['notifications', userId, 'list'],
      });
      await qc.invalidateQueries({
        queryKey: ['notifications', userId, 'detail'],
      });
      toast.success(m['notifications.read_all_done']());
    },
    onError: () => toast.error(m['notifications.error']()),
  });
}
export function useNotificationDeletion(userId?: string) {
  const qc = useQueryClient();
  const sync = async (unread: number) => {
    await qc.cancelQueries({ queryKey: ['notifications', userId] });
    qc.setQueryData(['notifications', userId, 'unread'], { unread });
    await qc.invalidateQueries({ queryKey: ['notifications', userId, 'list'] });
    await qc.invalidateQueries({
      queryKey: ['notifications', userId, 'detail'],
    });
  };
  const restore = useMutation({
    mutationFn: (batchId: string) =>
      apiPost<{ unread: number }>('/api/notifications', {
        action: 'restore',
        batchId,
      }),
    onSuccess: (r) => {
      void sync(r.unread);
      toast.success(m['notifications.restored']());
    },
    onError: () => toast.error(m['notifications.error']()),
  });
  const hide = useMutation({
    mutationFn: (
      input: { action: 'hide'; ids: string[] } | { action: 'clear-read' }
    ) =>
      apiPost<{ unread: number; batchId: string; count: number }>(
        '/api/notifications',
        input
      ),
    onSuccess: async (r) => {
      await sync(r.unread);
      if (r.count)
        toast.success(m['notifications.deleted_count']({ count: r.count }), {
          duration: 10000,
          action: {
            label: m['notifications.undo'](),
            onClick: () => restore.mutate(r.batchId),
          },
        });
    },
    onError: () => toast.error(m['notifications.error']()),
  });
  return { hide, pending: hide.isPending || restore.isPending };
}
