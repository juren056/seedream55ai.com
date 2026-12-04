import { createFileRoute } from '@tanstack/react-router';

import { m } from '@/paraglide/messages.js';
import { UserNotifications } from '@/blocks/user-notifications';

export const Route = createFileRoute('/settings/notifications')({
  validateSearch: (
    search: Record<string, unknown>
  ): { notification?: string } => ({
    notification:
      typeof search.notification === 'string' &&
      search.notification.length <= 191
        ? search.notification
        : undefined,
  }),
  component: NotificationPage,
  head: () => ({
    meta: [
      { title: m['notifications.title']() },
      { name: 'robots', content: 'noindex, nofollow' },
    ],
  }),
});

function NotificationPage() {
  const { notification } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <UserNotifications
      initialNotification={notification}
      onDetailClose={() => {
        if (notification) void navigate({ search: {}, replace: true });
      }}
    />
  );
}
