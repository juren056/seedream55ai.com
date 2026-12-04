import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  CheckCheck,
  CreditCard,
  Image,
  Inbox,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';

import { useSession } from '@/core/auth/client';
import { Link } from '@/core/i18n/navigation';
import { notificationTitle } from '@/lib/notification-presentation';
import { presentSystemNotice } from '@/lib/system-notification-presentation';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';
import {
  notificationListOptions,
  useReadAllNotifications,
  useUnreadNotifications,
} from '@/hooks/use-notifications';
import { NotificationPopover } from '@/components/notification-popover';

import '@/styles/notification-popover.css';

export function NotificationBell() {
  const { data: session } = useSession();
  return session?.user ? (
    <SignedInBell key={session.user.id} userId={session.user.id} />
  ) : null;
}

function SignedInBell({ userId }: { userId: string }) {
  const query = useUnreadNotifications();
  const qc = useQueryClient();
  const [requested, setRequested] = useState(false);
  const options = notificationListOptions(userId);
  const list = useQuery({ ...options, enabled: requested });
  const unread = query.data?.unread || 0;
  const readAll = useReadAllNotifications(userId);
  const preview = () => {
    setRequested(true);
    // fetchQuery respects staleTime and deduplicates concurrent observers.
    void qc.fetchQuery(options).catch(() => {});
  };
  return (
    <NotificationPopover
      unread={unread}
      title={m['notifications.title']()}
      label={`${m['notifications.title']()}${unread ? ` · ${unread} ${m['notifications.unread']()}` : ''}`}
      pinLabel={m['notifications.preview_pin']()}
      pinnedLabel={m['notifications.preview_unpin']()}
      closeLabel={m['notifications.preview_close']()}
      centerLabel={m['notifications.preview_center']()}
      onPreview={preview}
      toolbar={
        <div className="notification-read-all-bar">
          <button
            type="button"
            aria-label={
              readAll.isPending
                ? m['notifications.read_all_pending']()
                : m['notifications.read_all']()
            }
            title={m['notifications.read_all']()}
            aria-busy={readAll.isPending}
            disabled={!unread || readAll.isPending}
            onClick={() => readAll.mutate()}
          >
            <CheckCheck size={15} aria-hidden="true" />
            <span className="sr-only">
              {readAll.isPending
                ? m['notifications.read_all_pending']()
                : m['notifications.read_all']()}
            </span>
          </button>
        </div>
      }
    >
      {list.isPending ? (
        <p className="notification-preview-message" role="status">
          {m['notifications.loading']()}
        </p>
      ) : list.isError ? (
        <div className="notification-preview-message" role="alert">
          <p>{m['notifications.error']()}</p>
          <button type="button" onClick={() => void list.refetch()}>
            {m['notifications.retry']()}
          </button>
        </div>
      ) : !list.data?.items.length ? (
        <p className="notification-preview-message">
          <Inbox size={28} aria-hidden="true" />
          {m['notifications.empty']()}
        </p>
      ) : (
        list.data.items
          .slice(0, 5)
          .map(presentSystemNotice)
          .map((n) => {
            const Icon =
              n.category === 'billing'
                ? CreditCard
                : n.category === 'account'
                  ? ShieldCheck
                  : n.category === 'tasks'
                    ? Image
                    : n.category === 'support'
                      ? MessageCircle
                      : Bell;
            return (
              <Link
                key={n.id}
                href={`/settings/notifications?notification=${encodeURIComponent(n.id)}`}
                className="notification-preview-row"
                data-preview-notification={n.id}
                data-unread={!n.readAt || undefined}
                data-category={n.category || 'account'}
              >
                <span className="notification-preview-type" aria-hidden="true">
                  <Icon size={17} />
                </span>
                <span
                  className={`notification-preview-dot ${n.readAt ? 'is-read' : ''}`}
                  aria-label={
                    n.readAt ? undefined : m['notifications.unread']()
                  }
                />
                <span className="notification-preview-copy">
                  <strong>{notificationTitle(n.title)}</strong>
                  <span>{n.body}</span>
                  <time dateTime={n.createdAt}>
                    {new Intl.DateTimeFormat(getLocale(), {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    }).format(new Date(n.createdAt))}
                  </time>
                </span>
              </Link>
            );
          })
      )}
    </NotificationPopover>
  );
}
