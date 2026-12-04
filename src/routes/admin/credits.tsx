import { useEffect, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';

import { tDynamic } from '@/core/i18n/lookups/admin-credits';
import { apiGet, type PageResult } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import { m } from '@/paraglide/messages.js';
import { DataTable, type Column } from '@/components/data-table';
import { Card, CardContent } from '@/components/ui/card';

interface Credit {
  id: string;
  userId: string;
  userEmail: string | null;
  transactionNo: string;
  transactionType: string;
  transactionScene: string | null;
  credits: number;
  remainingCredits: number;
  balanceBefore: number | null;
  balanceAfter: number | null;
  description: string | null;
  expiresAt: string | null;
  mixedExpiresAt?: boolean;
  status: string;
  createdAt: string;
}

const PAGE_SIZE = 10;

const TABS = ['all', 'grant', 'consume'] as const;
type Tab = (typeof TABS)[number];

type RefundLot = {
  id: string;
  sourceCreditId: string;
  credits: number;
  transactionScene: string | null;
  expiresAt: string | null;
};

function RefundDetails({ credit }: { credit: Credit }) {
  const [open, setOpen] = useState(false);
  const details = useQuery({
    queryKey: ['admin-credit-refund', credit.id],
    queryFn: () =>
      apiGet<RefundLot[]>(
        `/api/admin/credits?refundId=${encodeURIComponent(credit.id.slice('refund:'.length))}`
      ),
    enabled: open,
  });
  return (
    <details
      onToggle={(event) => setOpen(event.currentTarget.open)}
      className="max-w-[300px]"
    >
      <summary className="focus-visible:outline-ring cursor-pointer rounded-sm py-2 text-xs focus-visible:outline-2 focus-visible:outline-offset-2">
        <span className="font-mono">{credit.transactionNo}</span>
        <span className="text-muted-foreground ml-2">
          {m['admin.credits.refund_details']()}
        </span>
      </summary>
      {open && (
        <div
          className="mt-2 space-y-2 border-l pl-3 text-xs whitespace-normal"
          aria-live="polite"
        >
          {details.isPending && <p>{m['admin.credits.refund_loading']()}</p>}
          {details.isError && (
            <button
              type="button"
              className="underline"
              onClick={() => details.refetch()}
            >
              {m['admin.credits.refund_retry']()}
            </button>
          )}
          {details.data?.length === 0 && (
            <p>{m['admin.credits.refund_empty']()}</p>
          )}
          {details.data?.map((lot) => (
            <div key={lot.id} className="space-y-1 border-b pb-2 last:border-0">
              <p>
                <span className="font-medium text-green-600">
                  +{lot.credits}
                </span>{' '}
                · {lot.transactionScene || '—'}
              </p>
              <p className="text-muted-foreground">
                {m['admin.credits.expires_at']()}:{' '}
                {lot.expiresAt
                  ? new Date(lot.expiresAt).toLocaleString()
                  : m['admin.credits.refund_no_expiry']()}
              </p>
              <p className="text-muted-foreground break-all">
                {m['admin.credits.refund_source']()}:{' '}
                <span className="font-mono">{lot.sourceCreditId}</span>
              </p>
            </div>
          ))}
        </div>
      )}
    </details>
  );
}

function CreditsPage() {
  const [page, setPage] = useState(1);
  const [tab, setTab] = useState<Tab>('all');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [tab, debouncedSearch]);

  const query = useQuery({
    queryKey: ['admin-credits', page, tab, debouncedSearch],
    queryFn: () => {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(PAGE_SIZE),
      });
      if (tab !== 'all') params.set('transactionType', tab);
      if (debouncedSearch) params.set('search', debouncedSearch);
      return apiGet<PageResult<Credit>>(`/api/admin/credits?${params}`);
    },
    placeholderData: keepPreviousData,
  });

  const credits = query.data?.items ?? [];
  const total = query.data?.total ?? 0;

  const columns: Column<Credit>[] = [
    {
      header: m['admin.credits.transaction_no'](),
      cell: (c) =>
        c.id.startsWith('refund:') && c.transactionScene === 'refund' ? (
          <RefundDetails key={c.id} credit={c} />
        ) : (
          <span className="font-mono text-xs">{c.transactionNo}</span>
        ),
    },
    {
      header: m['admin.credits.user'](),
      cell: (c) => <span className="text-sm">{c.userEmail || c.userId}</span>,
    },
    {
      header: m['admin.credits.balance_before'](),
      cell: (c) => (
        <span className="tabular-nums">{c.balanceBefore ?? '—'}</span>
      ),
    },
    {
      header: m['admin.credits.amount'](),
      cell: (c) => (
        <span
          className={cn(
            'font-medium',
            c.credits > 0 ? 'text-green-600' : 'text-red-500'
          )}
        >
          {c.credits > 0 ? `+${c.credits}` : c.credits}
        </span>
      ),
    },
    {
      header: m['admin.credits.remaining'](),
      cell: (c) => (
        <span className="font-medium tabular-nums">
          {c.balanceAfter ?? '—'}
        </span>
      ),
    },
    {
      header: m['admin.credits.status'](),
      cell: (c) => c.status,
    },
    {
      header: m['admin.credits.type'](),
      cell: (c) => c.transactionType,
    },
    {
      header: m['admin.credits.scene'](),
      cell: (c) => c.transactionScene || '—',
    },
    {
      header: m['admin.credits.description'](),
      cell: (c) => (
        <span className="text-muted-foreground block max-w-[200px] truncate text-sm">
          {c.description || '—'}
        </span>
      ),
    },
    {
      header: m['admin.credits.expires_at'](),
      cell: (c) => (
        <span className="text-muted-foreground text-sm">
          {c.mixedExpiresAt
            ? m['admin.credits.multiple_expiries']()
            : c.expiresAt
              ? new Date(c.expiresAt).toLocaleDateString()
              : '—'}
        </span>
      ),
    },
    {
      header: m['admin.credits.created_at'](),
      cell: (c) => (
        <span className="text-muted-foreground text-sm">
          {new Date(c.createdAt).toLocaleDateString()}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <div>
        <h1 className="text-2xl font-bold">{m['admin.credits.title']()}</h1>
        <p className="text-muted-foreground">
          {m['admin.credits.description']()}
        </p>
      </div>

      <div className="border-border flex gap-1 overflow-x-auto overflow-y-hidden border-b">
        {TABS.map((tb) => (
          <button
            key={tb}
            onClick={() => setTab(tb)}
            className={cn(
              '-mb-px border-b-2 px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors',
              tab === tb
                ? 'border-primary text-foreground'
                : 'text-muted-foreground hover:text-foreground border-transparent'
            )}
          >
            {tDynamic(`admin.credits.tab_${tb}`)}
          </button>
        ))}
      </div>

      <Card>
        <CardContent>
          <DataTable
            columns={columns}
            data={credits}
            total={total}
            page={page}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
            rowKey={(c) => c.id}
            emptyText={m['admin.credits.no_credits']()}
            search={search}
            onSearchChange={setSearch}
            onRefresh={() => query.refetch()}
            loading={query.isFetching}
          />
        </CardContent>
      </Card>
    </div>
  );
}

export const Route = createFileRoute('/admin/credits')({
  component: CreditsPage,
});
