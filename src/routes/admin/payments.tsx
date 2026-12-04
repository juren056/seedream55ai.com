import { useEffect, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';

import { tDynamic } from '@/core/i18n/lookups/admin-payments';
import { apiGet, type PageResult } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import { m } from '@/paraglide/messages.js';
import { DataTable, type Column } from '@/components/data-table';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

interface Order {
  id: string;
  orderNo: string;
  userId: string;
  userEmail: string | null;
  status: string;
  amount: number;
  originalAmount: number;
  discountAmount: number;
  payableAmount: number;
  amountCurrency: string;
  paidAmount: number | null;
  paidCurrency: string;
  failureCode: string | null;
  declineCode: string | null;
  riskLevel: string | null;
  cancellationReason: string | null;
  stripeCheckedAt: number | null;
  syncUnavailable: boolean;
  currency: string;
  paymentType: string | null;
  paymentProvider: string;
  productName: string | null;
  description: string | null;
  createdAt: string;
  paidAt: string | null;
}

const PAGE_SIZE = 10;

const TABS = ['all', 'subscription', 'one_time'] as const;
type Tab = (typeof TABS)[number];

const PAYMENT_TYPE_BY_TAB: Partial<Record<Tab, string>> = {
  subscription: 'subscription',
  one_time: 'one-time',
};

function PaymentsPage() {
  const [page, setPage] = useState(1);
  const [tab, setTab] = useState<Tab>('all');
  const initialSearch = Route.useSearch().search;
  const [search, setSearch] = useState(initialSearch);
  useEffect(() => {
    setSearch(initialSearch);
    setPage(1);
  }, [initialSearch]);
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [tab, debouncedSearch]);

  const query = useQuery({
    queryKey: ['admin-payments', page, tab, debouncedSearch],
    queryFn: () => {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(PAGE_SIZE),
      });
      const paymentType = PAYMENT_TYPE_BY_TAB[tab];
      if (paymentType) params.set('paymentType', paymentType);
      if (debouncedSearch) params.set('search', debouncedSearch);
      return apiGet<PageResult<Order>>(`/api/admin/orders?${params}`);
    },
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  });

  const orders = query.data?.items ?? [];
  const total = query.data?.total ?? 0;

  function formatAmount(amount: number, currency: string) {
    const value = amount / 100;
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD',
    }).format(value);
  }

  const statusColors: Record<string, string> = {
    paid: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300',
    failed: 'border-red-500/30 bg-red-500/15 text-red-800 dark:text-red-300',
    canceled:
      'border-slate-500/30 bg-slate-500/15 text-slate-700 dark:text-slate-300',
    expired:
      'border-orange-500/30 bg-orange-500/15 text-orange-800 dark:text-orange-300',
    pending:
      'border-blue-500/30 bg-blue-500/15 text-blue-800 dark:text-blue-300',
    created: 'border-border bg-muted text-muted-foreground',
    refunded:
      'border-purple-500/30 bg-purple-500/15 text-purple-800 dark:text-purple-300',
    partially_refunded:
      'border-violet-500/30 bg-violet-500/15 text-violet-800 dark:text-violet-300',
    disputed:
      'border-rose-500/30 bg-rose-500/15 text-rose-800 dark:text-rose-300',
  };

  const columns: Column<Order>[] = [
    {
      header: m['admin.payments.order_no'](),
      cell: (o) => <span className="font-mono text-xs">{o.orderNo}</span>,
    },
    {
      header: m['admin.payments.user'](),
      cell: (o) => <span className="text-sm">{o.userEmail || o.userId}</span>,
    },
    {
      header: m['admin.payments.original_amount'](),
      cell: (o) => (
        <span className="font-medium">
          {formatAmount(o.originalAmount, o.amountCurrency)}
        </span>
      ),
    },
    {
      header: m['admin.payments.discount_amount'](),
      cell: (o) => (
        <span className="tabular-nums">
          {o.discountAmount > 0 ? '−' : ''}
          {formatAmount(o.discountAmount, o.amountCurrency)}
        </span>
      ),
    },
    {
      header: m['admin.payments.payable_amount'](),
      cell: (o) => (
        <div className="space-y-1 whitespace-nowrap">
          <span className="font-medium tabular-nums">
            {formatAmount(o.payableAmount, o.amountCurrency)}
          </span>
          <div className="text-muted-foreground text-xs">
            {o.paidAmount === null
              ? m['admin.payments.not_paid']()
              : `${m['admin.payments.collected']()} ${formatAmount(o.paidAmount, o.paidCurrency)}`}
          </div>
        </div>
      ),
    },
    {
      header: m['admin.payments.status'](),
      cell: (o) => (
        <div className="space-y-1">
          <Badge
            variant="outline"
            className={statusColors[o.status] || statusColors.created}
          >
            {(
              {
                created: m['admin.payments.state_created'](),
                pending: m['admin.payments.state_pending'](),
                paid: m['admin.payments.state_paid'](),
                failed: m['admin.payments.state_failed'](),
                canceled: m['admin.payments.state_canceled'](),
                expired: m['admin.payments.state_expired'](),
                refunded: m['admin.payments.state_refunded'](),
                partially_refunded:
                  m['admin.payments.state_partially_refunded'](),
                disputed: m['admin.payments.state_disputed'](),
              } as Record<string, string>
            )[o.status] || o.status}
          </Badge>
          {(o.failureCode ||
            o.cancellationReason ||
            o.stripeCheckedAt ||
            o.syncUnavailable) && (
            <details className="text-muted-foreground max-w-56 text-xs">
              <summary className="cursor-pointer py-1">
                {m['admin.payments.sync_details']()}
              </summary>
              <div className="space-y-1 py-1 break-words">
                {o.failureCode && (
                  <div>
                    {m['admin.payments.failure_code']()}: {o.failureCode}
                    {o.declineCode ? ` / ${o.declineCode}` : ''}
                  </div>
                )}
                {o.riskLevel && (
                  <div>
                    {m['admin.payments.risk_level']()}: {o.riskLevel}
                  </div>
                )}
                {o.cancellationReason && (
                  <div>
                    {m['admin.payments.cancel_reason']()}:{' '}
                    {o.cancellationReason}
                  </div>
                )}
                {o.stripeCheckedAt && (
                  <div>
                    {m['admin.payments.checked_at']()}:{' '}
                    {new Date(o.stripeCheckedAt).toLocaleString()}
                  </div>
                )}
                {o.syncUnavailable && (
                  <div>{m['admin.payments.sync_unavailable']()}</div>
                )}
              </div>
            </details>
          )}
        </div>
      ),
    },
    {
      header: m['admin.payments.type'](),
      cell: (o) => o.paymentType || '—',
    },
    {
      header: m['admin.payments.provider'](),
      cell: (o) => o.paymentProvider,
    },
    {
      header: m['admin.payments.created_at'](),
      cell: (o) => (
        <span className="text-muted-foreground text-sm">
          {new Date(o.createdAt).toLocaleDateString()}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <div>
        <h1 className="text-2xl font-bold">{m['admin.payments.title']()}</h1>
        <p className="text-muted-foreground">
          {m['admin.payments.description']()}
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
            {tDynamic(`admin.payments.tab_${tb}`)}
          </button>
        ))}
      </div>

      <Card>
        <CardContent>
          <DataTable
            columns={columns}
            data={orders}
            total={total}
            page={page}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
            rowKey={(o) => o.id}
            emptyText={m['admin.payments.no_payments']()}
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

export const Route = createFileRoute('/admin/payments')({
  validateSearch: (search: Record<string, unknown>) => ({
    search:
      typeof search.search === 'string' ? search.search.slice(0, 200) : '',
  }),
  component: PaymentsPage,
});
