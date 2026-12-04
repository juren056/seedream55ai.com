import { useState, type CSSProperties } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { Link } from '@/core/i18n/navigation';
import { apiGet } from '@/lib/api-client';
import {
  conversionSteps,
  purchaseSteps,
  type ConversionEventView,
  type ConversionReport,
} from '@/lib/conversion-report';
import { localizeNotice } from '@/lib/localized-notice';
import { m } from '@/paraglide/messages.js';
import { DataTable } from '@/components/data-table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import '@/styles/admin-conversion.css';

const adminFont = {
  fontFamily:
    'var(--font-ui, ui-sans-serif, system-ui, "Segoe UI", "Microsoft YaHei", sans-serif)',
};
function eventLabels(): Record<string, string> {
  return {
    signup: m['conversion.signup'](),
    login: m['conversion.login'](),
    first_generation: m['conversion.first_generation'](),
    purchase_click: m['conversion.purchase_click'](),
    checkout: m['conversion.checkout'](),
    paid: m['conversion.paid'](),
    failed: m['conversion.failed'](),
    canceled: m['conversion.canceled'](),
    expired: m['conversion.expired'](),
    refunded: m['conversion.refunded'](),
  };
}
const colors: Record<string, string> = {
  signup: 'bg-teal-500/15 text-teal-700 dark:text-teal-300',
  login: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
  first_generation: 'bg-violet-500/15 text-violet-700 dark:text-violet-300',
  purchase_click: 'bg-amber-500/15 text-amber-800 dark:text-amber-300',
  checkout: 'bg-blue-500/15 text-blue-700 dark:text-blue-300',
  paid: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  failed: 'bg-red-500/15 text-red-700 dark:text-red-300',
  canceled: 'bg-slate-500/15 text-slate-700 dark:text-slate-300',
  expired: 'bg-orange-500/15 text-orange-800 dark:text-orange-300',
  refunded: 'bg-purple-500/15 text-purple-700 dark:text-purple-300',
};
function pathLabels(): Record<string, string> {
  return {
    generatedBeforePaid: m['conversion.generated_before_paid'](),
    noGenerationRecorded: m['conversion.no_generation_paid'](),
    generatedAfterPaid: m['conversion.generated_after_paid'](),
    missingPurchaseEvents: m['conversion.missing_purchase'](),
  };
}
function Status({ kind }: { kind: string | null }) {
  return (
    <span
      data-event-status={kind || 'unknown'}
      className={`inline-flex w-fit shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${colors[kind || ''] || 'text-muted-foreground'}`}
    >
      {eventLabels()[kind || ''] || m['conversion.unknown']()}
    </span>
  );
}
const time = (value: string | Date | null) =>
  value
    ? new Date(value).toLocaleString('zh-CN', {
        timeZone: 'Asia/Shanghai',
        hour12: false,
      })
    : '—';
const percent = (n: number, d: number) =>
  d ? `${((100 * n) / d).toFixed(1)}%` : '—';
const day = (n: number) =>
  new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);

export function AdminConversion() {
  const [filters, setFilters] = useState({
    from: day(29),
    to: day(0),
    window: '7',
    source: '',
    country: '',
    method: '',
  });
  const [applied, setApplied] = useState(filters);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [stage, setStage] = useState('');
  const [membership, setMembership] = useState('included');
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const query = useQuery({
    queryKey: ['admin-conversion', applied, page, search, stage, membership],
    queryFn: () => {
      const to = new Date(`${applied.to}T00:00:00Z`);
      to.setUTCDate(to.getUTCDate() + 1);
      return apiGet<ConversionReport>(
        '/api/admin/conversion?' +
          new URLSearchParams({
            ...applied,
            from: `${applied.from}T00:00:00Z`,
            to: to.toISOString(),
            page: String(page),
            search,
            stage,
            membership,
          })
      );
    },
    staleTime: Infinity,
    refetchInterval: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
    retry: false,
    placeholderData: keepPreviousData,
  });
  const data = query.data;
  const selected =
    data?.rows.find((u) => u.id === selectedUser) || data?.rows[0];
  const activeFilters = [
    applied.source,
    applied.country,
    applied.method,
  ].filter(Boolean).length;
  return (
    <div className="conversion-workspace" style={adminFont}>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {m['conversion.title']()}
          </h1>
          <p className="text-muted-foreground mt-2">
            {m['conversion.overview']()}
          </p>
        </div>
        <Button
          variant="outline"
          className="min-h-11"
          disabled={query.isFetching}
          onClick={() => query.refetch()}
        >
          {m['conversion.refresh']()}
        </Button>
      </header>
      <form
        className="conversion-filters"
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          setApplied({ ...filters });
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="text-muted-foreground min-w-0 space-y-2 text-sm">
            {m['conversion.from']()}
            <Input
              className="text-foreground h-11 min-w-0"
              required
              type="date"
              value={filters.from}
              onChange={(e) => setFilters({ ...filters, from: e.target.value })}
            />
          </label>
          <label className="text-muted-foreground min-w-0 space-y-2 text-sm">
            {m['conversion.to']()}
            <Input
              className="text-foreground h-11 min-w-0"
              required
              type="date"
              value={filters.to}
              min={filters.from}
              onChange={(e) => setFilters({ ...filters, to: e.target.value })}
            />
          </label>
          <label className="text-muted-foreground min-w-0 space-y-2 text-sm">
            {m['conversion.window']()}
            <select
              className="bg-background text-foreground focus-visible:outline-ring h-11 w-full rounded-md border px-3 focus-visible:outline-2"
              value={filters.window}
              onChange={(e) =>
                setFilters({ ...filters, window: e.target.value })
              }
            >
              {[1, 7, 30].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <Button
            type="submit"
            className="h-11 self-end"
            disabled={query.isFetching}
          >
            {m['conversion.apply']()}
          </Button>
        </div>
        <details className="group">
          <summary className="text-muted-foreground hover:text-foreground focus-visible:outline-ring w-fit cursor-pointer py-2 text-sm focus-visible:outline-2">
            {m['conversion.advanced']()}
            {activeFilters > 0 && (
              <span className="bg-primary/10 text-primary ml-2 rounded px-2 py-0.5">
                {activeFilters}
              </span>
            )}
          </summary>
          <div className="grid gap-4 pt-3 sm:grid-cols-3">
            <label className="space-y-2">
              {m['conversion.source']()}
              <Input
                className="h-11"
                placeholder="google"
                value={filters.source}
                onChange={(e) =>
                  setFilters({ ...filters, source: e.target.value })
                }
              />
            </label>
            <label className="space-y-2">
              {m['conversion.country']()}
              <Input
                className="h-11"
                placeholder="US"
                maxLength={2}
                value={filters.country}
                onChange={(e) =>
                  setFilters({ ...filters, country: e.target.value })
                }
              />
            </label>
            <label className="space-y-2">
              {m['conversion.method']()}
              <Input
                className="h-11"
                placeholder="google / email"
                value={filters.method}
                onChange={(e) =>
                  setFilters({ ...filters, method: e.target.value })
                }
              />
            </label>
          </div>
        </details>
      </form>
      {query.error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-500/30 bg-red-500/5 p-4 text-red-700 dark:text-red-300"
        >
          <p>{localizeNotice(query.error.message, undefined, 'error')}</p>
          <Button variant="outline" onClick={() => query.refetch()}>
            {m['conversion.retry']()}
          </Button>
        </div>
      )}
      <section className="conversion-metrics" aria-busy={query.isFetching}>
        {[
          [m['conversion.users'](), data?.total],
          [m['conversion.first_generation'](), data?.generatedUsers],
          [m['conversion.payers'](), data?.paidUsers],
          [
            m['conversion.signup_paid_rate'](),
            data ? percent(data.paidUsers, data.total) : '—',
          ],
        ].map(([label, value], i) => (
          <div key={String(label)} className="min-w-0 space-y-2">
            <p className="text-muted-foreground text-sm">{label}</p>
            <p
              className={`text-3xl font-semibold tracking-tight tabular-nums ${i === 2 ? 'text-emerald-700 dark:text-emerald-300' : ''}`}
            >
              {query.isPending ? (
                <span className="bg-muted block h-9 w-20 rounded motion-safe:animate-pulse" />
              ) : (
                (value ?? '—')
              )}
            </p>
            {i === 3 && (
              <p className="text-muted-foreground text-xs leading-5">
                {data?.paidUsers ?? '—'} / {data?.total ?? '—'} ·{' '}
                {m['conversion.users']()}
              </p>
            )}
          </div>
        ))}
      </section>
      <p className="text-muted-foreground text-sm">
        {m['conversion.updated']()}{' '}
        {query.dataUpdatedAt ? time(new Date(query.dataUpdatedAt)) : '—'} ·{' '}
        {m['conversion.auto_refresh']()}
      </p>
      <div className="conversion-desk">
        <section
          className="conversion-funnel"
          aria-label={m['conversion.path']()}
          aria-busy={query.isFetching}
        >
          <div className="conversion-chart-heading">
            <div>
              <h2>{m['conversion.path']()}</h2>
              <p>{m['conversion.stage_hint']()}</p>
            </div>
            <span className="conversion-window">
              {applied.window} {m['conversion.window_unit']()}
            </span>
          </div>
          <div className="conversion-chart-total">
            <strong>
              {data ? percent(data.purchaseCounts[3], data.total) : '—'}
            </strong>
            <div>
              <span>{m['conversion.ordered_rate']()}</span>
              <p>
                {data?.purchaseCounts[3] ?? '—'} / {data?.total ?? '—'}
              </p>
            </div>
          </div>
          {query.isPending ? (
            <div role="status" className="conversion-loading">
              {m['conversion.loading']()}
            </div>
          ) : data?.total === 0 ? (
            <p className="conversion-empty">{m['conversion.no_data']()}</p>
          ) : (
            <ol className="conversion-stages">
              {purchaseSteps.map((kind, i) => {
                const n = data?.purchaseCounts[i] ?? 0;
                const fraction = data?.total ? (100 * n) / data.total : 0;
                const next = data?.total
                  ? (100 * (data.purchaseCounts[i + 1] ?? n)) / data.total
                  : 0;
                return (
                  <li
                    key={kind}
                    className="conversion-stage"
                    style={
                      {
                        '--stage-width': `${fraction}%`,
                        '--next-width': `${next}%`,
                        '--stage-index': i,
                      } as CSSProperties
                    }
                  >
                    <button
                      type="button"
                      className="conversion-stage-label text-left"
                      aria-pressed={stage === kind}
                      onClick={() => {
                        setStage(kind);
                        setMembership('included');
                        setPage(1);
                      }}
                    >
                      <span>{i + 1}</span>
                      {eventLabels()[kind]}
                    </button>
                    <div className="conversion-stage-graphic">
                      <div
                        className="conversion-stage-bar"
                        data-stage-count={n}
                        aria-hidden="true"
                      />
                      {i < purchaseSteps.length - 1 && (
                        <div
                          className="conversion-stage-bridge"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <div className="conversion-stage-values">
                      <strong>{data ? n.toLocaleString() : '—'}</strong>
                      <span>{m['conversion.people']()}</span>
                    </div>
                    <div className="conversion-stage-rate">
                      <strong>
                        {data
                          ? percent(
                              n,
                              i === 0 ? data.total : data.purchaseCounts[i - 1]
                            )
                          : '—'}
                      </strong>
                      <span>
                        {i === 0
                          ? m['conversion.users']()
                          : m['conversion.rate']()}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
          <p className="conversion-chart-caption">
            {m['conversion.width_note']()}
          </p>
        </section>
        <aside
          className="conversion-inspector"
          aria-label={m['conversion.timeline']()}
        >
          {selected ? (
            <UserConversionTimeline
              key={selected.id}
              userId={selected.id}
              compact
            />
          ) : (
            <div className="conversion-empty">
              <h2>{m['conversion.timeline']()}</h2>
              <p>
                {query.isPending
                  ? m['conversion.loading']()
                  : m['conversion.empty']()}
              </p>
            </div>
          )}
        </aside>
      </div>
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2 rounded-lg border p-4">
          <h2>{m['conversion.path_analysis']()}</h2>
          {(
            [
              'generatedBeforePaid',
              'noGenerationRecorded',
              'generatedAfterPaid',
              'missingPurchaseEvents',
            ] as const
          ).map((k) => (
            <p key={k} className="text-sm">
              {pathLabels()[k]}: <strong>{data?.paths[k] ?? '—'}</strong>
            </p>
          ))}
          <p className="text-muted-foreground text-xs">
            {m['conversion.missing_note']()}
          </p>
        </div>
        <div className="space-y-2 rounded-lg border p-4">
          <h2>{m['conversion.mature']()}</h2>
          <strong className="text-2xl">
            {data ? percent(data.maturePaidUsers, data.matureUsers) : '—'}
          </strong>
          <p className="text-sm">
            {data?.maturePaidUsers ?? '—'} / {data?.matureUsers ?? '—'} ·{' '}
            {m['conversion.mature_base']({ days: applied.window })}
          </p>
          <details>
            <summary className="cursor-pointer py-3">
              {m['conversion.generated_funnel']()}
            </summary>
            <ol className="space-y-2">
              {conversionSteps.map((kind, i) => (
                <li key={kind}>
                  {eventLabels()[kind]}: {data?.counts[i] ?? '—'}
                </li>
              ))}
            </ol>
          </details>
        </div>
      </section>
      <div className="text-muted-foreground flex flex-wrap gap-x-8 gap-y-2 text-sm">
        <span>{m['conversion.previous']()}</span>
        <span>
          {m['conversion.users']()}:{' '}
          <strong className="text-foreground font-medium tabular-nums">
            {data?.previous.total ?? '—'}
          </strong>
        </span>
        <span>
          {m['conversion.payers']()}:{' '}
          <strong className="text-foreground font-medium tabular-nums">
            {data?.previous.paidUsers ?? '—'}
          </strong>
        </span>
      </div>
      <details className="bg-muted/40 text-muted-foreground rounded-lg px-4 py-2 text-sm">
        <summary className="focus-visible:outline-ring cursor-pointer py-2 font-medium focus-visible:outline-2">
          {m['conversion.methodology']()}
        </summary>
        <div className="max-w-4xl space-y-3 pt-2 pb-3 leading-6">
          <p>{m['conversion.note']()}</p>
          <p>{m['conversion.mature_note']()}</p>
          <p>{m['conversion.history']()}</p>
        </div>
      </details>
      <h2 className="text-lg font-semibold">{m['conversion.records']()}</h2>
      <div className="flex flex-wrap gap-3">
        <label>
          {m['conversion.stage_filter']()}{' '}
          <select
            className="bg-background min-h-11 rounded-md border px-3"
            value={stage}
            onChange={(e) => {
              setStage(e.target.value);
              setPage(1);
            }}
          >
            <option value="">{m['conversion.all_users']()}</option>
            {purchaseSteps.map((k) => (
              <option key={k} value={k}>
                {eventLabels()[k]}
              </option>
            ))}
          </select>
        </label>
        {stage && (
          <label>
            {m['conversion.membership']()}{' '}
            <select
              className="bg-background min-h-11 rounded-md border px-3"
              value={membership}
              onChange={(e) => {
                setMembership(e.target.value);
                setPage(1);
              }}
            >
              <option value="included">{m['conversion.included']()}</option>
              <option value="excluded">{m['conversion.excluded']()}</option>
            </select>
          </label>
        )}
      </div>
      <div className="conversion-user-table">
        <DataTable
          data={data?.rows || []}
          total={data?.rowTotal ?? data?.total ?? 0}
          page={page}
          pageSize={20}
          onPageChange={setPage}
          rowKey={(u) => u.id}
          loading={query.isFetching}
          search={search}
          onSearchChange={(s) => {
            setSearch(s);
            setPage(1);
          }}
          onRefresh={() => query.refetch()}
          columns={[
            {
              header: m['conversion.assessment'](),
              cell: (u) => (
                <div className="max-w-64 space-y-1 text-sm">
                  <p>
                    {u.missingStep
                      ? `${m['conversion.excluded_reason']()} ${eventLabels()[u.missingStep]}`
                      : m['conversion.complete_path']()}
                  </p>
                  {u.paidPath && <p>{pathLabels()[u.paidPath]}</p>}
                </div>
              ),
            },
            {
              header: m['conversion.user'](),
              cell: (u) => (
                <div className="conversion-user-cell">
                  <button
                    type="button"
                    className="conversion-user-select"
                    aria-pressed={selected?.id === u.id}
                    onClick={() => setSelectedUser(u.id)}
                  >
                    {u.email}
                  </button>
                  <Link
                    className="conversion-user-open"
                    href={`/admin/user-timeline/${encodeURIComponent(u.id)}`}
                  >
                    {m['conversion.full_timeline']()}
                  </Link>
                </div>
              ),
            },
            {
              header: m['conversion.signup'](),
              cell: (u) => time(u.createdAt),
            },
            {
              header: m['conversion.last_login'](),
              cell: (u) => time(u.loginAt),
            },
            {
              header: m['conversion.first_generation'](),
              cell: (u) => time(u.generationAt),
            },
            {
              header: m['conversion.last_checkout'](),
              cell: (u) => time(u.checkoutAt),
            },
            {
              header: m['conversion.status'](),
              cell: (u) => <Status kind={u.paymentStatus} />,
            },
            {
              header: m['conversion.first_paid'](),
              cell: (u) => time(u.paidAt),
            },
          ]}
        />
      </div>
    </div>
  );
}

export function UserConversionTimeline({
  userId,
  compact = false,
}: {
  userId: string;
  compact?: boolean;
}) {
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ['user-conversion', userId, page],
    staleTime: Infinity,
    refetchInterval: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
    retry: false,
    queryFn: () =>
      apiGet<{
        profile: { email: string };
        events: ConversionEventView[];
        total: number;
      }>(
        `/api/admin/conversion?userId=${encodeURIComponent(userId)}&page=${page}`
      ),
  });
  return (
    <div
      className={
        compact
          ? 'conversion-timeline compact'
          : 'conversion-workspace conversion-timeline'
      }
      style={adminFont}
    >
      {!compact && (
        <Link
          className="text-muted-foreground hover:text-foreground inline-flex min-h-11 items-center text-sm underline underline-offset-4"
          href="/admin/conversion"
        >
          {m['conversion.title']()}
        </Link>
      )}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          {compact ? (
            <h2>{m['conversion.timeline']()}</h2>
          ) : (
            <h1 className="text-2xl font-semibold">
              {m['conversion.timeline']()}
            </h1>
          )}
          <p className="text-muted-foreground mt-2 break-all">
            {query.data?.profile.email}
          </p>
        </div>
        <Button
          variant="outline"
          className="min-h-11"
          disabled={query.isFetching}
          onClick={() => query.refetch()}
        >
          {m['conversion.refresh']()}
        </Button>
      </header>
      <p className="text-muted-foreground text-xs">
        {m['conversion.event_time']()}
      </p>
      {!compact && (
        <details className="bg-muted/40 text-muted-foreground rounded-lg px-4 py-2">
          <summary className="cursor-pointer py-2">
            {m['conversion.methodology']()}
          </summary>
          <p className="max-w-3xl pt-2 pb-3 leading-6">
            {m['conversion.history']()}
          </p>
        </details>
      )}
      {query.error && (
        <p role="alert" className="text-red-600 dark:text-red-300">
          {localizeNotice(query.error.message, undefined, 'error')}
        </p>
      )}
      {query.isPending && <p role="status">{m['conversion.loading']()}</p>}
      {query.data?.events.length === 0 && (
        <p className="text-muted-foreground py-12 text-center">
          {m['conversion.empty']()}
        </p>
      )}
      <ol className="conversion-events">
        {(compact ? query.data?.events.slice(0, 6) : query.data?.events)?.map(
          (e) => {
            let detail: Record<string, unknown> = {};
            try {
              detail = JSON.parse(e.detail);
            } catch {}
            return (
              <li key={e.id} className="conversion-event">
                <time
                  className="text-muted-foreground text-sm tabular-nums"
                  dateTime={new Date(e.occurredAt).toISOString()}
                >
                  {time(e.occurredAt)}
                </time>
                <div>
                  <Status kind={e.kind} />
                </div>
                <div className="min-w-0 space-y-2">
                  {detail.backfilled === true && (
                    <p className="text-muted-foreground text-xs">
                      {m['conversion.backfilled']()}
                    </p>
                  )}
                  {detail.timestampBasis === 'observed' && (
                    <p className="text-muted-foreground text-xs">
                      {m['conversion.observed']()}
                    </p>
                  )}
                  {e.reference && (
                    <p className="text-muted-foreground font-mono text-xs break-all">
                      {e.reference}
                    </p>
                  )}
                  <details>
                    <summary className="focus-visible:outline-ring w-fit cursor-pointer py-2 text-sm focus-visible:outline-2">
                      {m['conversion.details']()}
                    </summary>
                    <dl className="bg-muted/40 space-y-2 rounded-lg p-3 text-xs">
                      {Object.entries(detail).map(([k, v]) => (
                        <div key={k} className="grid min-w-0 grid-cols-2 gap-3">
                          <dt className="text-muted-foreground break-words">
                            {k}
                          </dt>
                          <dd className="break-all">
                            {typeof v === 'number' && k.endsWith('Amount')
                              ? `${(v / 100).toFixed(2)} ${String(detail.currency || '').toUpperCase()}`
                              : String(v)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </details>
                  {[
                    'checkout',
                    'paid',
                    'failed',
                    'canceled',
                    'expired',
                    'refunded',
                  ].includes(e.kind) && (
                    <Link
                      href={`/admin/payments?search=${encodeURIComponent(e.reference)}`}
                      className="inline-flex min-h-11 items-center text-sm underline underline-offset-4"
                    >
                      {m['conversion.order']()}
                    </Link>
                  )}
                </div>
              </li>
            );
          }
        )}
      </ol>
      {compact ? (
        <Link
          className="conversion-full-link"
          href={`/admin/user-timeline/${encodeURIComponent(userId)}`}
        >
          {m['conversion.full_timeline']()} ({query.data?.total ?? '—'})
        </Link>
      ) : (
        <nav
          className="flex items-center justify-between gap-3"
          aria-label={m['conversion.timeline']()}
        >
          <Button
            className="min-h-11"
            variant="outline"
            disabled={page === 1 || query.isFetching}
            onClick={() => setPage(page - 1)}
          >
            {m['conversion.previous_page']()}
          </Button>
          <span className="text-muted-foreground tabular-nums">
            {page} / {Math.max(1, Math.ceil((query.data?.total || 0) / 50))}
          </span>
          <Button
            className="min-h-11"
            variant="outline"
            disabled={page * 50 >= (query.data?.total || 0) || query.isFetching}
            onClick={() => setPage(page + 1)}
          >
            {m['conversion.next_page']()}
          </Button>
        </nav>
      )}
    </div>
  );
}
