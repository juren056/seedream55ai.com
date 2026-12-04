import { useRef, useState } from 'react';
import { useForm } from '@tanstack/react-form';
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { Mail, Send } from 'lucide-react';

import { apiGet, apiPost } from '@/lib/api-client';
import {
  supportEmailFields,
  type SupportEmailList,
  type SupportEmailRecord,
  type SupportEmailStatus,
} from '@/lib/support-email';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';
import { SupportEmailTemplates } from '@/blocks/support-email-templates';
import { DataTable } from '@/components/data-table';
import { TextField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';

import '@/styles/admin-support-emails.css';

function statusText(status: SupportEmailStatus) {
  return {
    queued: m['support_email.queued'](),
    skipped: m['support_email.skipped'](),
    sending: m['support_email.sending'](),
    accepted: m['support_email.accepted'](),
    failed: m['support_email.failed'](),
    unknown: m['support_email.unknown'](),
  }[status];
}
function Status({ status }: { status: SupportEmailStatus }) {
  const colors = {
    queued: 'bg-blue-500/10 text-blue-700 dark:text-blue-300',
    skipped: 'bg-muted text-muted-foreground',
    sending: 'bg-blue-500/10 text-blue-700 dark:text-blue-300',
    accepted: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    failed: 'bg-red-500/10 text-red-700 dark:text-red-300',
    unknown: 'bg-amber-500/10 text-amber-800 dark:text-amber-300',
  };
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap ${colors[status]}`}
    >
      {statusText(status)}
    </span>
  );
}
function date(value: string) {
  return new Date(value).toLocaleString(getLocale());
}
function mailError(error: unknown) {
  const key = error instanceof Error ? error.message : '';
  if (key === 'Forbidden' || key === 'Unauthorized')
    return m['support_email.forbidden']();
  if (key === 'support_email.not_configured')
    return m['support_email.not_configured']();
  if (key === 'support_email.invalid') return m['support_email.invalid']();
  if (key === 'support_email.conflict') return m['support_email.conflict']();
  return m['support_email.unavailable']();
}
export function AdminSupportEmails() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [review, setReview] = useState(false);
  const [unresolved, setUnresolved] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const requestId = useRef<string | null>(null);
  const history = useQuery({
    queryKey: ['admin-support-emails', page],
    queryFn: () =>
      apiGet<SupportEmailList>(`/api/admin/support-emails?page=${page}`),
    placeholderData: keepPreviousData,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  });
  const detail = useQuery({
    queryKey: ['admin-support-email', selected],
    queryFn: () =>
      apiGet<SupportEmailRecord>(`/api/admin/support-emails?id=${selected}`),
    enabled: !!selected,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    retry: false,
  });
  const send = useMutation({
    mutationFn: (value: {
      recipient: string;
      subject: string;
      body: string;
    }) => {
      requestId.current ??= crypto.randomUUID();
      return apiPost<SupportEmailRecord>('/api/admin/support-emails', {
        ...value,
        requestId: requestId.current,
      });
    },
    retry: false,
    onSettled: () => {
      setPage(1);
      void qc.invalidateQueries({ queryKey: ['admin-support-emails'] });
    },
  });
  const locked = attempted || send.isPending;
  const form = useForm({
    defaultValues: { recipient: '', subject: '', body: '' },
    validators: { onSubmit: supportEmailFields },
    onSubmit: () => {
      if (
        /〔[^〕\n]+〕/.test(
          form.state.values.subject + '\n' + form.state.values.body
        )
      ) {
        setUnresolved(true);
        document.getElementById('support-mail-body')?.focus();
        return;
      }
      setUnresolved(false);
      setReview(true);
    },
  });
  const reset = () => {
    requestId.current = null;
    setAttempted(false);
    send.reset();
    form.reset();
    setReview(false);
    setUnresolved(false);
  };
  return (
    <div className="support-email-workspace mx-auto w-full max-w-7xl min-w-0 space-y-7 p-4 md:p-6">
      <header className="space-y-2">
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <Mail className="size-6" />
          {m['support_email.title']()}
        </h1>
        <p className="text-muted-foreground max-w-3xl text-sm leading-relaxed">
          {m['support_email.description']()}
        </p>
      </header>
      {history.isError && (
        <p role="alert" className="text-destructive">
          {mailError(history.error)}
        </p>
      )}
      <div className="support-email-compose-grid">
        <SupportEmailTemplates
          disabled={locked}
          hasDraft={() =>
            !!(
              form.state.values.subject.trim() || form.state.values.body.trim()
            )
          }
          onApply={(draft) => {
            form.setFieldValue('subject', draft.subject);
            form.setFieldValue('body', draft.body);
            document.getElementById('support-mail-body')?.focus();
          }}
        />
        <section className="support-email-editor bg-card rounded-xl border p-4 md:p-6">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold">{m['support_email.compose']()}</h2>
              <p className="text-muted-foreground mt-1 text-sm break-all">
                {m['support_email.from']()}: {history.data?.sender || '—'}
              </p>
            </div>
            {attempted && (
              <Button
                variant="outline"
                disabled={send.isPending}
                onClick={reset}
              >
                {m['support_email.new']()}
              </Button>
            )}
          </div>
          {history.data && !history.data.configured && (
            <p role="alert" className="text-destructive mb-4">
              {m['support_email.not_configured']()}
            </p>
          )}
          <form
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              void form.handleSubmit();
            }}
          >
            <div className="grid gap-5">
              <form.Field name="recipient">
                {(field) => (
                  <TextField
                    field={field}
                    label={m['support_email.recipient']()}
                    type="email"
                    required
                    disabled={locked}
                  />
                )}
              </form.Field>
              <form.Field name="subject">
                {(field) => (
                  <TextField
                    field={field}
                    label={m['support_email.subject']()}
                    required
                    disabled={locked}
                  />
                )}
              </form.Field>
            </div>
            <form.Field name="body">
              {(field) => (
                <div className="space-y-2">
                  <label
                    htmlFor="support-mail-body"
                    className="text-sm font-medium"
                  >
                    {m['support_email.body']()}
                  </label>
                  <Textarea
                    id="support-mail-body"
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                    rows={9}
                    maxLength={20000}
                    required
                    disabled={locked}
                    aria-invalid={field.state.meta.errors.length > 0}
                    className="min-h-52 resize-y"
                  />
                  <div className="text-muted-foreground flex justify-between gap-3 text-xs">
                    <span>{m['support_email.plain_text']()}</span>
                    <span>
                      {field.state.value.length.toLocaleString()} / 20,000
                    </span>
                  </div>
                  {field.state.meta.errors.length > 0 && (
                    <p role="alert" className="text-destructive text-sm">
                      {m['support_email.invalid']()}
                    </p>
                  )}
                </div>
              )}
            </form.Field>
            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="submit"
                disabled={locked || !history.data?.configured}
              >
                <Send className="size-4" />
                {m['support_email.review']()}
              </Button>
              <span className="text-muted-foreground text-xs">
                {m['support_email.free']()}
              </span>
            </div>
            {unresolved && (
              <p role="alert" className="text-destructive text-sm">
                {m['support_email.templates.unresolved']()}
              </p>
            )}
          </form>
          {send.isPending && (
            <p role="status" className="mt-5">
              {m['support_email.sending']()}
            </p>
          )}
          {send.data && (
            <div role="status" className="mt-5 space-y-2 rounded-lg border p-4">
              <Status status={send.data.status} />
              <p className="text-sm">
                {send.data.status === 'accepted'
                  ? m['support_email.accepted_note']()
                  : send.data.status === 'failed'
                    ? m['support_email.failed_note']()
                    : m['support_email.unknown_note']()}
              </p>
              {send.data.providerId && (
                <p className="text-muted-foreground text-xs break-all">
                  ID: {send.data.providerId}
                </p>
              )}
            </div>
          )}
          {send.isError && (
            <div role="alert" className="mt-5 space-y-3">
              <p className="text-destructive text-sm">
                {mailError(send.error)} {m['support_email.retry_note']()}
              </p>
              <Button
                variant="outline"
                onClick={() => send.mutate(form.state.values)}
                disabled={send.isPending}
              >
                {m['support_email.check']()}
              </Button>
            </div>
          )}
        </section>
      </div>
      <section className="min-w-0 space-y-3">
        <h2 className="text-lg font-semibold">
          {m['support_email.history']()}
        </h2>
        <p className="text-muted-foreground text-sm">
          {m['support_email.history_note']()}
        </p>
        <DataTable<SupportEmailRecord>
          data={history.data?.items || []}
          total={history.data?.total || 0}
          page={page}
          pageSize={10}
          onPageChange={setPage}
          rowKey={(r) => r.id}
          loading={history.isFetching}
          onRefresh={() => history.refetch()}
          emptyText={m['support_email.empty']()}
          columns={[
            {
              header: m['support_email.source'](),
              cell: (r) =>
                r.actorEmail.startsWith('system:')
                  ? m['support_email.automatic']()
                  : m['support_email.manual'](),
            },
            {
              header: m['support_email.recipient'](),
              cell: (r) => (
                <span className="inline-block max-w-56 break-all">
                  {r.recipient}
                </span>
              ),
            },
            {
              header: m['support_email.subject'](),
              cell: (r) => (
                <span className="inline-block max-w-64 break-words whitespace-normal">
                  {r.subject}
                </span>
              ),
            },
            {
              header: m['support_email.status'](),
              cell: (r) => <Status status={r.status} />,
            },
            {
              header: m['support_email.time'](),
              cell: (r) => <span className="text-xs">{date(r.createdAt)}</span>,
            },
            {
              header: m['support_email.details'](),
              cell: (r) => (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSelected(r.id);
                    void qc.invalidateQueries({
                      queryKey: ['admin-support-email', r.id],
                    });
                  }}
                >
                  {m['support_email.details']()}
                </Button>
              ),
            },
          ]}
        />
      </section>
      <Dialog open={review} onOpenChange={setReview}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{m['support_email.review']()}</DialogTitle>
            <DialogDescription>
              {m['support_email.review_note']()}
            </DialogDescription>
          </DialogHeader>
          <dl className="space-y-2 text-sm">
            <dt className="text-muted-foreground">
              {m['support_email.recipient']()}
            </dt>
            <dd className="font-medium break-all">
              {form.state.values.recipient}
            </dd>
            <dt className="text-muted-foreground">
              {m['support_email.subject']()}
            </dt>
            <dd className="font-medium break-words">
              {form.state.values.subject}
            </dd>
          </dl>
          <p className="rounded-lg border p-4 text-sm leading-relaxed break-words whitespace-pre-wrap">
            {form.state.values.body}
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" onClick={() => setReview(false)}>
              {m['support_email.edit']()}
            </Button>
            <Button
              disabled={send.isPending || attempted}
              onClick={() => {
                setAttempted(true);
                setReview(false);
                send.mutate(form.state.values);
              }}
            >
              {m['support_email.send']()}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{m['support_email.details']()}</DialogTitle>
            <DialogDescription>
              {detail.data?.status === 'queued' ||
              detail.data?.status === 'skipped'
                ? statusText(detail.data.status)
                : detail.data?.status === 'accepted'
                  ? m['support_email.accepted_note']()
                  : detail.data?.status === 'failed'
                    ? m['support_email.failed_note']()
                    : m['support_email.unknown_note']()}
            </DialogDescription>
          </DialogHeader>
          {detail.isPending && <p>{m['support_email.loading']()}</p>}
          {detail.isError && <p role="alert">{mailError(detail.error)}</p>}
          {detail.data && (
            <div className="space-y-4 text-sm">
              <Status status={detail.data.status} />
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
                <dt>{m['support_email.from']()}</dt>
                <dd className="min-w-0 break-all">{detail.data.sender}</dd>
                <dt>{m['support_email.recipient']()}</dt>
                <dd className="min-w-0 break-all">{detail.data.recipient}</dd>
                <dt>{m['support_email.operator']()}</dt>
                <dd className="min-w-0 break-all">
                  {detail.data.actorEmail.startsWith('system:')
                    ? m['support_email.automatic']()
                    : detail.data.actorEmail}
                </dd>
                <dt>{m['support_email.time']()}</dt>
                <dd>{date(detail.data.createdAt)}</dd>
                <dt>ID</dt>
                <dd className="min-w-0 break-all">
                  {detail.data.providerId || '—'}
                </dd>
                {detail.data.errorCode && (
                  <>
                    <dt>{m['support_email.error']()}</dt>
                    <dd className="break-all">{detail.data.errorCode}</dd>
                  </>
                )}
              </dl>
              <h3 className="font-semibold break-words">
                {detail.data.subject}
              </h3>
              <p className="rounded-lg border p-4 leading-relaxed break-words whitespace-pre-wrap">
                {detail.data.body}
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
