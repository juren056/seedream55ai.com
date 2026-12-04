import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { Coins, Image, RefreshCw, Sparkles } from 'lucide-react';

import { useSession } from '@/core/auth/client';
import { apiGet, apiPost, type PageResult } from '@/lib/api-client';
import { SEEDREAM_IMAGE_PACK } from '@/lib/seedream-image-pack';
import { m } from '@/paraglide/messages.js';
import { SeedreamImagePackAccount } from '@/blocks/seedream-image-pack';
import {
  AccountActivityRow,
  AccountBalanceCard,
  AccountCard,
  AccountPagination,
  AccountQueryState,
  type AccountCreditBalance,
} from '@/components/banana-account-cards';
import { TurnstileWidget } from '@/components/turnstile-widget';

type CreditRow = {
  id: string;
  transactionNo: string;
  transactionType: string;
  transactionScene?: string | null;
  credits: number;
  balanceAfter: number | null;
  description?: string | null;
  createdAt: string;
};
type Tab = 'all' | 'grant' | 'consume';
const PAGE_SIZE = 20;
function CreditsPage() {
  const { data: session } = useSession();
  const userId = session?.user.id;
  const client = useQueryClient();
  const [challengeToken, setChallengeToken] = useState('');
  const [challengeReset, resetChallenge] = useState(0);
  const trial = useQuery({
    queryKey: ['welcome-trial', userId],
    enabled: Boolean(userId && session?.user.emailVerified),
    queryFn: () =>
      apiGet<{ needsChallenge: boolean; siteKey?: string }>(
        '/api/welcome-trial'
      ),
  });
  const claim = useMutation({
    mutationFn: (token: string) =>
      apiPost<{ claimed: boolean }>('/api/welcome-trial', { token }),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ['user-credits', userId] }),
        client.invalidateQueries({ queryKey: ['welcome-trial', userId] }),
      ]);
    },
    onSettled: () => resetChallenge((value) => value + 1),
  });
  const [tab, setTab] = useState<Tab>('all');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);
  useEffect(() => {
    setPage(1);
  }, [tab, debouncedSearch]);
  const balanceQuery = useQuery({
    queryKey: ['user-credits', userId, 'balance'],
    enabled: !!userId,
    queryFn: () => apiGet<AccountCreditBalance>('/api/credits'),
  });
  const query = useQuery({
    queryKey: ['user-credits', userId, page, tab, debouncedSearch],
    enabled: !!userId,
    queryFn: () => {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(PAGE_SIZE),
      });
      if (tab !== 'all') params.set('transactionType', tab);
      if (debouncedSearch) params.set('search', debouncedSearch);
      return apiGet<PageResult<CreditRow>>(`/api/user/credits?${params}`);
    },
    placeholderData: (previousData, previousQuery) =>
      previousQuery?.queryKey[1] === userId ? previousData : undefined,
  });
  const tabs = [
    { value: 'all' as const, label: m['settings.credits.tab_all']() },
    { value: 'grant' as const, label: m['banana.account.earned']() },
    { value: 'consume' as const, label: m['banana.account.spent']() },
  ];
  return (
    <div className="banana-account-pages">
      <h1 className="sr-only">{m['settings.credits.title']()}</h1>
      <SeedreamImagePackAccount userId={userId} />
      {(trial.data?.needsChallenge || claim.isSuccess || claim.isError) && (
        <AccountCard>
          <h2>{m['settings.credits.trial_title']()}</h2>
          {trial.data?.needsChallenge && (
            <>
              <p>
                {trial.data.siteKey
                  ? m['settings.credits.trial_challenge']()
                  : m['settings.credits.trial_unavailable']()}
              </p>
              {trial.data.siteKey && (
                <>
                  <TurnstileWidget
                    siteKey={trial.data.siteKey}
                    action="welcome_trial"
                    onTokenChange={setChallengeToken}
                    resetSignal={challengeReset}
                  />
                  <button
                    className="banana-account-secondary"
                    type="button"
                    disabled={!challengeToken || claim.isPending}
                    onClick={() => claim.mutate(challengeToken)}
                  >
                    {m['settings.credits.trial_claim']()}
                  </button>
                </>
              )}
            </>
          )}
          {claim.data?.claimed && (
            <p role="status">{m['settings.credits.trial_claimed']()}</p>
          )}
          {(claim.isError || claim.data?.claimed === false) && (
            <p role="alert">{m['settings.credits.trial_unavailable']()}</p>
          )}
        </AccountCard>
      )}
      {balanceQuery.data ? (
        <AccountBalanceCard
          balance={balanceQuery.data}
          title={m['banana.account.current_balance']()}
          purchaseLabel={m['settings.credits.purchase']()}
          labels={{
            purchased: m['banana.account.purchased'](),
            promotional: m['banana.account.free_tier'](),
            subscription: m['banana.account.subscription'](),
          }}
          expiryLabel={m['settings.credits.next_expiry']()}
          noExpiryLabel={m['settings.credits.no_expiry']()}
        />
      ) : (
        <AccountCard>
          <AccountQueryState
            loading={balanceQuery.isPending}
            error={balanceQuery.isError}
            loadingLabel={m['settings.profile.loading']()}
            errorLabel={m['banana.account.load_failed']()}
            retryLabel={m['common.error.retry']()}
            onRetry={() => {
              void balanceQuery.refetch();
            }}
          />
        </AccountCard>
      )}
      <AccountCard>
        <div className="banana-account-card-heading">
          <div>
            <h2>{m['banana.account.recent_activity']()}</h2>
            <p className="banana-account-card-description">
              {m['banana.account.credit_changes']()}
            </p>
          </div>
          <div
            className="banana-account-segments"
            aria-label={m['settings.credits.type']()}
          >
            {tabs.map((item) => (
              <button
                key={item.value}
                type="button"
                aria-pressed={tab === item.value}
                onClick={() => setTab(item.value)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
        <div className="banana-account-list-toolbar">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={m['common.search.placeholder']()}
            aria-label={m['common.search.placeholder']()}
            className="banana-account-search"
          />
          <button
            type="button"
            className="banana-account-secondary"
            disabled={query.isFetching}
            aria-label={m['common.table.refresh']()}
            onClick={() => {
              void query.refetch();
              void balanceQuery.refetch();
            }}
          >
            <RefreshCw size={16} />
          </button>
        </div>
        <AccountQueryState
          loading={query.isPending}
          error={query.isError}
          loadingLabel={m['settings.profile.loading']()}
          errorLabel={m['banana.account.load_failed']()}
          retryLabel={m['common.error.retry']()}
          onRetry={() => {
            void query.refetch();
          }}
        />
        {!query.isError && query.data && (
          <div aria-busy={query.isFetching}>
            {query.data.items.length ? (
              query.data.items.map((row) => {
                const imagePack =
                  row.transactionScene === SEEDREAM_IMAGE_PACK.scene;
                const title = imagePack
                  ? row.transactionType === 'grant'
                    ? m['seedream_pack.history_add']()
                    : m['seedream_pack.history_use']()
                  : row.description ||
                    row.transactionScene ||
                    row.transactionNo;
                return (
                  <AccountActivityRow
                    key={row.id}
                    icon={
                      imagePack || row.transactionScene === 'ai_generation' ? (
                        <Image size={18} />
                      ) : row.credits > 0 ? (
                        <Sparkles size={18} />
                      ) : (
                        <Coins size={18} />
                      )
                    }
                    title={title}
                    date={new Date(row.createdAt).toLocaleDateString()}
                    change={
                      imagePack
                        ? row.credits / SEEDREAM_IMAGE_PACK.creditsPerImage
                        : row.credits
                    }
                    changeUnit={
                      imagePack ? m['seedream_pack.unit']() : undefined
                    }
                    balance={row.balanceAfter}
                    balanceLabel={
                      imagePack ? undefined : m['settings.credits.balance']()
                    }
                  />
                );
              })
            ) : (
              <p className="banana-account-empty">
                {m['settings.credits.no_records']()}
              </p>
            )}
            <AccountPagination
              page={page}
              total={query.data.total}
              pageSize={PAGE_SIZE}
              previousLabel={m['common.table.previous']()}
              nextLabel={m['common.table.next']()}
              onPageChange={setPage}
              busy={query.isFetching}
            />
          </div>
        )}
      </AccountCard>
    </div>
  );
}
export const Route = createFileRoute('/settings/credits')({
  component: CreditsPage,
});
