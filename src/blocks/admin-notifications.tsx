import { useRef, useState } from 'react';
import { useForm } from '@tanstack/react-form';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';

import { useSession } from '@/core/auth/client';
import { Link } from '@/core/i18n/navigation';
import { apiGet, apiPost } from '@/lib/api-client';
import { notificationTitle } from '@/lib/notification-presentation';
import { toast } from '@/lib/toast';
import type { NotificationList } from '@/lib/user-notifications';
import { m } from '@/paraglide/messages.js';
import { notificationDate } from '@/blocks/user-notifications';
import { TextField } from '@/components/form-field';
import { NotificationContent } from '@/components/notification-content';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';

type Recipient = { id: string; email: string };
function NotificationComposer({ recipient }: { recipient: Recipient }) {
  const { data: session } = useSession();
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const requestId = useRef<string | null>(null);
  const history = useQuery({
    queryKey: ['admin-notifications', session?.user.id, recipient.id, page],
    queryFn: () =>
      apiGet<NotificationList>(
        `/api/admin/notifications?recipientId=${encodeURIComponent(recipient.id)}&page=${page}`
      ),
    refetchInterval: 15000,
    enabled: !!session?.user,
  });
  const form = useForm({
    defaultValues: { title: '', body: '' },
    validators: {
      onSubmit: z.object({
        title: z.string().trim().min(1).max(200),
        body: z.string().trim().min(1).max(5000),
      }),
    },
    onSubmit: async ({ value }) => {
      requestId.current ??= crypto.randomUUID();
      try {
        await apiPost('/api/admin/notifications', {
          ...value,
          recipientId: recipient.id,
          requestId: requestId.current,
        });
        requestId.current = null;
        form.reset();
        setPage(1);
        await qc.invalidateQueries({
          queryKey: ['admin-notifications', session?.user.id, recipient.id],
        });
        toast.success(m['notifications.sent']());
      } catch (error) {
        toast.error((error as Error).message);
      }
    },
  });
  return (
    <div className="space-y-6">
      <p className="text-sm font-semibold break-all">{recipient.email}</p>
      <form
        className="space-y-4"
        onChange={() => {
          requestId.current = null;
        }}
        onSubmit={(e) => {
          e.preventDefault();
          void form.handleSubmit();
        }}
      >
        <form.Field name="title">
          {(field) => (
            <TextField
              field={field}
              label={m['notifications.subject']()}
              required
            />
          )}
        </form.Field>
        <form.Field name="body">
          {(field) => (
            <div className="space-y-2">
              <label
                htmlFor="notification-body"
                className="text-sm font-medium"
              >
                {m['notifications.body']()}
              </label>
              <Textarea
                id="notification-body"
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                onBlur={field.handleBlur}
                required
                maxLength={5000}
                rows={6}
              />
              {field.state.meta.errors.length > 0 && (
                <p role="alert" className="text-destructive text-sm">
                  {m['notifications.invalid']()}
                </p>
              )}
            </div>
          )}
        </form.Field>
        <form.Subscribe selector={(s) => s.values}>
          {(values) =>
            values.title || values.body ? (
              <details className="notification-preview">
                <summary>{m['notifications.preview']()}</summary>
                <h4 className="mt-4 mb-3 font-semibold break-words">
                  {notificationTitle(values.title)}
                </h4>
                <NotificationContent body={values.body} />
              </details>
            ) : null
          }
        </form.Subscribe>
        <form.Subscribe selector={(s) => s.isSubmitting}>
          {(pending) => (
            <Button className="min-h-10" type="submit" disabled={pending}>
              {m['notifications.send']()}
            </Button>
          )}
        </form.Subscribe>
      </form>
      <section className="border-t pt-5">
        <h3 className="mb-3 font-semibold">{m['notifications.history']()}</h3>
        {history.isPending ? (
          <p role="status">{m['notifications.loading']()}</p>
        ) : history.isError ? (
          <div role="alert">
            <p>{m['notifications.error']()}</p>
            <Button className="min-h-10" onClick={() => history.refetch()}>
              {m['notifications.retry']()}
            </Button>
          </div>
        ) : history.data.items.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            {m['notifications.empty']()}
          </p>
        ) : (
          <ul className="divide-y">
            {history.data.items.map((n) => (
              <li key={n.id} className="space-y-2 py-4">
                <h4 className="font-semibold break-words">
                  {notificationTitle(n.title)}
                </h4>
                <NotificationContent body={n.body} />
                <dl className="text-muted-foreground grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
                  <dt>{m['notifications.sender']()}</dt>
                  <dd className="break-all">{n.senderName || n.senderId}</dd>
                  <dt>{m['notifications.sent_at']()}</dt>
                  <dd>{notificationDate(n.createdAt)}</dd>
                  <dt>{m['notifications.read_at']()}</dt>
                  <dd>{notificationDate(n.readAt)}</dd>
                  <dt>{m['notifications.ack_at']()}</dt>
                  <dd>{notificationDate(n.acknowledgedAt)}</dd>
                </dl>
                {n.appealTicketId && (
                  <Link
                    href={`/admin/tickets?ticketId=${encodeURIComponent(n.appealTicketId)}`}
                    className="text-primary inline-flex min-h-10 items-center text-sm underline"
                  >
                    {m['notifications.view_appeal']()}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        )}
        {!!history.data && history.data.total > 20 && (
          <div className="mt-3 flex justify-between">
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
              disabled={page * 20 >= history.data.total}
              onClick={() => setPage((p) => p + 1)}
            >
              {m['notifications.next']()}
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}
export function AdminNotifications({
  recipient,
  onClose,
}: {
  recipient: Recipient | null;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={!!recipient}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-h-[85dvh] grid-cols-1 overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{m['notifications.manage']()}</DialogTitle>
          <DialogDescription>{m['notifications.target']()}</DialogDescription>
        </DialogHeader>
        {recipient && (
          <NotificationComposer key={recipient.id} recipient={recipient} />
        )}
      </DialogContent>
    </Dialog>
  );
}
