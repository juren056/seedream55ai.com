import { useEffect, useRef, useState } from 'react';
import { useForm } from '@tanstack/react-form';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  CheckCheck,
  ChevronRight,
  Inbox,
  MoreHorizontal,
  Trash2,
} from 'lucide-react';
import { z } from 'zod';

import { useSession } from '@/core/auth/client';
import { Link } from '@/core/i18n/navigation';
import { apiGet, apiPost } from '@/lib/api-client';
import { notificationTitle } from '@/lib/notification-presentation';
import {
  noticeLabel,
  presentSystemNotice,
} from '@/lib/system-notification-presentation';
import {
  notificationCategories,
  type NotificationCategory,
} from '@/lib/system-notifications';
import { toast } from '@/lib/toast';
import type { NotificationView } from '@/lib/user-notifications';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';
import {
  notificationListOptions,
  useNotificationDeletion,
  useReadAllNotifications,
} from '@/hooks/use-notifications';
import { NotificationContent } from '@/components/notification-content';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Textarea } from '@/components/ui/textarea';

export function notificationDate(value: string | null) {
  return value
    ? new Intl.DateTimeFormat(getLocale(), {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(value))
    : m['notifications.not_yet']();
}
function AppealForm({ id, onSuccess }: { id: string; onSuccess: () => void }) {
  const form = useForm({
    defaultValues: { content: '' },
    validators: {
      onSubmit: z.object({ content: z.string().trim().min(10).max(5000) }),
    },
    onSubmit: async ({ value }) => {
      try {
        await apiPost(`/api/notifications/${encodeURIComponent(id)}`, {
          action: 'appeal',
          content: value.content,
        });
        toast.success(m['notifications.appeal_sent']());
        onSuccess();
      } catch (e) {
        toast.error((e as Error).message);
      }
    },
  });
  return (
    <form
      className="mt-5 space-y-3 border-t pt-4"
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.Field name="content">
        {(field) => (
          <div className="space-y-2">
            <label
              htmlFor="notification-appeal"
              className="text-sm font-medium"
            >
              {m['notifications.appeal_body']()}
            </label>
            <Textarea
              id="notification-appeal"
              autoFocus
              minLength={10}
              maxLength={5000}
              required
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
              rows={4}
            />
            {field.state.meta.errors.length > 0 && (
              <p role="alert" className="text-destructive text-sm">
                {m['notifications.invalid']()}
              </p>
            )}
          </div>
        )}
      </form.Field>
      <form.Subscribe selector={(s) => s.isSubmitting}>
        {(pending) => (
          <Button className="min-h-10" type="submit" disabled={pending}>
            {m['notifications.appeal']()}
          </Button>
        )}
      </form.Subscribe>
    </form>
  );
}
export function UserNotifications({
  initialNotification,
  onDetailClose,
}: {
  initialNotification?: string;
  onDetailClose?: () => void;
}) {
  const { data: session } = useSession();
  const readAll = useReadAllNotifications(session?.user?.id);
  const deletion = useNotificationDeletion(session?.user?.id);
  const [managing, setManaging] = useState(false);
  const [checked, setChecked] = useState<string[]>([]);
  const [deleteConfirm, setDeleteConfirm] = useState<
    'selected' | 'read' | null
  >(null);
  const [readCount, setReadCount] = useState(0);
  const [checkingRead, setCheckingRead] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [category, setCategory] = useState<NotificationCategory | undefined>();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [selected, setSelected] = useState<string | null>(
    initialNotification ?? null
  );
  const [appeal, setAppeal] = useState(false);
  const attempted = useRef(new Set<string>());
  const list = useQuery({
    ...notificationListOptions(session?.user?.id, page, {
      category,
      unread: unreadOnly,
    }),
    enabled: !!session?.user,
  });
  const detail = useQuery({
    queryKey: ['notifications', session?.user?.id, 'detail', selected],
    queryFn: () =>
      apiGet<NotificationView>(
        `/api/notifications/${encodeURIComponent(selected!)}`
      ),
    enabled: !!selected && !!session?.user,
  });
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ['notifications'] });
  };
  const action = useMutation({
    mutationFn: ({
      id,
      action,
    }: {
      id: string;
      action: 'read' | 'acknowledge';
    }) =>
      apiPost<NotificationView>(
        `/api/notifications/${encodeURIComponent(id)}`,
        { action }
      ),
    onSuccess: refresh,
    onError: (e: Error) => toast.error(e.message),
  });
  useEffect(() => {
    const item = detail.data;
    if (
      selected &&
      item?.id === selected &&
      !item.readAt &&
      !attempted.current.has(item.id)
    ) {
      attempted.current.add(item.id);
      action.mutate({ id: item.id, action: 'read' });
    }
  }, [detail.data, selected]);
  useEffect(() => {
    if (initialNotification) {
      setSelected(initialNotification);
      setAppeal(false);
    }
  }, [initialNotification]);
  const item = detail.data ? presentSystemNotice(detail.data) : undefined;
  useEffect(() => {
    setChecked([]);
  }, [page, category, unreadOnly]);
  useEffect(() => {
    if (list.data && page > 1 && (page - 1) * 20 >= list.data.total)
      setPage(Math.max(1, Math.ceil(list.data.total / 20)));
  }, [list.data, page]);
  const remove = (ids: string[]) =>
    deletion.hide.mutate(
      { action: 'hide', ids },
      {
        onSuccess: () => {
          setChecked([]);
          setSelected(null);
          onDetailClose?.();
          setDeleteConfirm(null);
        },
      }
    );
  const deleteMenu = (id: string) => (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="notification-more"
        aria-label={m['notifications.more']()}
        disabled={deletion.pending}
      >
        <MoreHorizontal size={18} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => remove([id])}>
          <Trash2 />
          {m['notifications.delete']()}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
  return (
    <div
      className="notifications-center mx-auto w-full max-w-4xl p-4 sm:p-8"
      data-notifications-page
    >
      <header className="notifications-center-heading">
        <span className="notifications-center-icon" aria-hidden="true">
          <Inbox size={24} />
        </span>
        <div>
          <h1 className="text-2xl font-semibold">
            {m['notifications.title']()}
          </h1>
          <p className="text-muted-foreground mt-2 text-sm">
            {m['notifications.description']()}
          </p>
        </div>
        {(list.data?.unread || 0) > 0 && (
          <span className="notifications-count">
            {list.data?.unread || 0} {m['notifications.unread']()}
          </span>
        )}
      </header>
      <div className="notification-management-toolbar">
        <Button
          variant="outline"
          disabled={deletion.pending}
          onClick={() => {
            setManaging(!managing);
            setChecked([]);
          }}
        >
          {managing ? m['notifications.done']() : m['notifications.manage']()}
        </Button>
        <Button
          variant="outline"
          disabled={deletion.pending || checkingRead}
          onClick={async () => {
            setCheckingRead(true);
            try {
              const r = await qc.fetchQuery({
                ...notificationListOptions(session?.user?.id),
                staleTime: 0,
              });
              setReadCount(r.total - r.unread);
              setDeleteConfirm('read');
            } catch {
              toast.error(m['notifications.error']());
            } finally {
              setCheckingRead(false);
            }
          }}
        >
          {m['notifications.clear_read']()}
        </Button>
        <Button
          variant="outline"
          disabled={!list.data?.unread || readAll.isPending}
          onClick={() => readAll.mutate()}
        >
          <CheckCheck aria-hidden="true" />
          {readAll.isPending
            ? m['notifications.read_all_pending']()
            : m['notifications.read_all']()}
        </Button>
      </div>
      {managing && (
        <div className="notification-selection-bar">
          <label>
            <input
              type="checkbox"
              disabled={deletion.pending || !list.data?.items.length}
              checked={
                !!list.data?.items.length &&
                list.data.items.every((n) => checked.includes(n.id))
              }
              onChange={(e) =>
                setChecked(
                  e.target.checked
                    ? list.data?.items.map((n) => n.id) || []
                    : []
                )
              }
            />
            {m['notifications.select_page']()}
          </label>
          <span>
            {m['notifications.selected_count']({ count: checked.length })}
          </span>
          <Button
            variant="outline"
            disabled={!checked.length || deletion.pending}
            onClick={() => setDeleteConfirm('selected')}
          >
            <Trash2 />
            {m['notifications.delete']()}
          </Button>
        </div>
      )}
      <div
        className="notification-filters"
        aria-label={m['notifications.title']()}
      >
        <div className="notification-filter-categories">
          {[undefined, ...notificationCategories].map((c) => (
            <button
              key={c || 'all'}
              type="button"
              aria-pressed={category === c}
              onClick={() => {
                setCategory(c);
                setPage(1);
              }}
            >
              {noticeLabel(c || 'all')}
            </button>
          ))}
        </div>
        <label className="notification-unread-filter">
          <input
            type="checkbox"
            checked={unreadOnly}
            onChange={(e) => {
              setUnreadOnly(e.target.checked);
              setPage(1);
            }}
          />
          {noticeLabel('unread_filter')}
        </label>
      </div>
      {list.isPending ? (
        <p className="p-6" role="status">
          {m['notifications.loading']()}
        </p>
      ) : list.isError ? (
        <div role="alert">
          <p>{m['notifications.error']()}</p>
          <Button className="min-h-10" onClick={() => list.refetch()}>
            {m['notifications.retry']()}
          </Button>
        </div>
      ) : list.data.items.length === 0 ? (
        <div className="notifications-empty">
          <CheckCheck size={25} aria-hidden="true" />
          <p>{m['notifications.empty']()}</p>
        </div>
      ) : (
        <ul className="notifications-list">
          {list.data.items.map(presentSystemNotice).map((n) => (
            <li
              key={n.id}
              data-unread={!n.readAt || undefined}
              data-priority={n.priority}
              data-category={n.category}
              className="notification-managed-row"
            >
              {managing && (
                <input
                  className="notification-select"
                  type="checkbox"
                  aria-label={`${m['notifications.select']()} ${notificationTitle(n.title)}`}
                  checked={checked.includes(n.id)}
                  disabled={deletion.pending}
                  onChange={(e) =>
                    setChecked((prev) =>
                      e.target.checked
                        ? [...prev, n.id]
                        : prev.filter((id) => id !== n.id)
                    )
                  }
                />
              )}
              <button
                type="button"
                className="notifications-row"
                onClick={() => {
                  setAppeal(false);
                  setSelected(n.id);
                }}
              >
                <span className="notifications-row-icon" aria-hidden="true">
                  <Bell size={19} />
                </span>
                <div className="notifications-row-copy">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="min-w-0 flex-1 font-semibold break-words">
                      {notificationTitle(n.title)}
                    </span>
                    {!n.readAt && (
                      <span className="bg-primary/15 text-primary rounded-full px-2 py-1 text-xs font-semibold">
                        {m['notifications.unread']()}
                      </span>
                    )}
                  </div>
                  <p className="text-muted-foreground line-clamp-2 text-sm break-words">
                    {n.body}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {n.category ? `${noticeLabel(n.category)} · ` : ''}
                    {notificationDate(n.createdAt)}
                  </p>
                </div>
                <ChevronRight
                  size={18}
                  className="text-muted-foreground shrink-0"
                  aria-hidden="true"
                />
              </button>
              {!managing && deleteMenu(n.id)}
            </li>
          ))}
        </ul>
      )}
      {!!list.data && list.data.total > 20 && (
        <div className="flex justify-between">
          <Button
            className="min-h-10"
            variant="outline"
            disabled={page === 1}
            onClick={() => setPage((p) => p - 1)}
          >
            {m['notifications.previous']()}
          </Button>
          <Button
            className="min-h-10"
            variant="outline"
            disabled={page * 20 >= list.data.total}
            onClick={() => setPage((p) => p + 1)}
          >
            {m['notifications.next']()}
          </Button>
        </div>
      )}
      <Dialog
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) {
            setSelected(null);
            onDetailClose?.();
          }
        }}
      >
        <DialogContent
          ref={dialogRef}
          initialFocus={dialogRef}
          className="notification-dialog"
        >
          <DialogHeader className="notification-heading">
            {item && (
              <div className="flex justify-end pr-6">{deleteMenu(item.id)}</div>
            )}
            <p className="text-muted-foreground mb-1 text-xs font-medium">
              {m['notifications.title']()}
            </p>
            <DialogTitle>
              {item
                ? notificationTitle(item.title)
                : m['notifications.loading']()}
            </DialogTitle>
            {item && (
              <p className="text-muted-foreground mt-1 text-xs">
                {m['notifications.sent_at']()} ·{' '}
                {notificationDate(item.createdAt)}
              </p>
            )}
          </DialogHeader>
          {detail.isPending ? (
            <p className="p-6" role="status">
              {m['notifications.loading']()}
            </p>
          ) : detail.isError ? (
            <div role="alert">
              <p>{m['notifications.error']()}</p>
              <Button className="min-h-10" onClick={() => detail.refetch()}>
                {m['notifications.retry']()}
              </Button>
            </div>
          ) : (
            item && (
              <>
                <div className="notification-scroll">
                  <NotificationContent body={item.body} />
                  <details className="notification-receipts">
                    <summary>{m['notifications.delivery_details']()}</summary>
                    <dl className="text-muted-foreground grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-xs">
                      <dt>{m['notifications.sent_at']()}</dt>
                      <dd>{notificationDate(item.createdAt)}</dd>
                      <dt>{m['notifications.read_at']()}</dt>
                      <dd>{notificationDate(item.readAt)}</dd>
                      {!item.eventType && (
                        <>
                          <dt>{m['notifications.ack_at']()}</dt>
                          <dd>{notificationDate(item.acknowledgedAt)}</dd>
                        </>
                      )}
                    </dl>
                  </details>
                  {appeal && !item.appealTicketId && (
                    <AppealForm
                      key={item.id}
                      id={item.id}
                      onSuccess={refresh}
                    />
                  )}
                </div>
                {item.eventType ? (
                  <div className="notification-actions">
                    <Link
                      className="notification-record-link"
                      href={item.actionHref || '/settings/notifications'}
                    >
                      {noticeLabel('view_record')}
                      <ChevronRight size={16} aria-hidden="true" />
                    </Link>
                  </div>
                ) : (
                  <div className="notification-actions">
                    <DialogDescription>
                      {m['notifications.ack_note']()}
                    </DialogDescription>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        className="min-h-10"
                        disabled={!!item.acknowledgedAt || action.isPending}
                        onClick={() =>
                          action.mutate({ id: item.id, action: 'acknowledge' })
                        }
                      >
                        {item.acknowledgedAt
                          ? m['notifications.acknowledged']()
                          : m['notifications.ack']()}
                      </Button>
                      {!item.readAt && (
                        <Button
                          className="min-h-10"
                          variant="outline"
                          disabled={action.isPending}
                          onClick={() =>
                            action.mutate({ id: item.id, action: 'read' })
                          }
                        >
                          {m['notifications.read_action']()}
                        </Button>
                      )}
                      {item.appealTicketId ? (
                        <Link
                          className="text-primary inline-flex min-h-10 items-center text-sm underline"
                          href={`/settings/tickets?ticketId=${encodeURIComponent(item.appealTicketId)}`}
                        >
                          {m['notifications.view_appeal']()}
                        </Link>
                      ) : (
                        <Button
                          className="min-h-10"
                          variant="outline"
                          aria-expanded={appeal}
                          onClick={() => setAppeal((v) => !v)}
                        >
                          {m['notifications.appeal']()}
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </>
            )
          )}
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!deleteConfirm}
        onOpenChange={(open) => {
          if (!open && !deletion.pending) setDeleteConfirm(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{m['notifications.delete_confirm']()}</DialogTitle>
            <DialogDescription>
              {m['notifications.delete_explain']()}{' '}
              {m['notifications.selected_count']({
                count: deleteConfirm === 'read' ? readCount : checked.length,
              })}
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              disabled={deletion.pending}
              onClick={() => setDeleteConfirm(null)}
            >
              {m['notifications.cancel_delete']()}
            </Button>
            <Button
              disabled={
                deletion.pending ||
                (deleteConfirm === 'read' ? !readCount : !checked.length)
              }
              onClick={() => {
                if (deleteConfirm === 'read')
                  deletion.hide.mutate(
                    { action: 'clear-read' },
                    {
                      onSuccess: () => {
                        setDeleteConfirm(null);
                        setChecked([]);
                      },
                    }
                  );
                else remove(checked);
              }}
            >
              {m['notifications.delete']()}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
