import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Bell,
  BookOpen,
  Boxes,
  History,
  Images,
  KeyRound,
  LayoutGrid,
  LifeBuoy,
  Plus,
  Shapes,
  Sparkles,
  UserRound,
} from 'lucide-react';

import { useSession } from '@/core/auth/client';
import { usePathname, useRouter } from '@/core/i18n/navigation';
import { envConfigs } from '@/config';
import { apiGet } from '@/lib/api-client';
import { isSigningOut } from '@/lib/auth-transition';
import { m } from '@/paraglide/messages.js';
import { useRewardVisibility } from '@/hooks/use-reward-visibility';
import {
  AccountDailyReward,
  AccountUpgrade,
  AccountUserMenu,
} from '@/blocks/banana-account-menu';
import { NotificationBell } from '@/blocks/notification-bell';
import {
  BananaAccountShell,
  type AccountNavItem,
} from '@/components/banana-account-shell';

/** Mirrors the engine's authenticated membership gate without touching the admin shell. */
export function AccountShell({ children }: { children: ReactNode }) {
  const { data: session, isPending } = useSession();
  const showRewards = useRewardVisibility();
  // Passive cache observer: the existing notification bell owns refreshes.
  const unread = useQuery({
    queryKey: ['notifications', session?.user?.id, 'unread'],
    queryFn: () => apiGet<{ unread: number }>('/api/notifications?summary=1'),
    enabled: false,
  });
  const router = useRouter();
  const pathname = usePathname();
  const redirecting = useRef(false);
  const membership = useQuery({
    queryKey: ['user-info', session?.user?.id],
    queryFn: () => apiGet<{ needsInvite?: boolean }>('/api/user/info'),
    enabled: !!session?.user,
    staleTime: 60_000,
  });
  const credits = useQuery({
    queryKey: ['user-credits', session?.user?.id, 'balance'],
    queryFn: () => apiGet<{ balance: number }>('/api/credits'),
    enabled: !!session?.user,
  });
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [rewardOpen, setRewardOpen] = useState(false);
  useEffect(() => {
    if (isPending || redirecting.current) return;
    if (!session?.user) {
      if (isSigningOut()) return;
      redirecting.current = true;
      router.push(
        `/sign-in?callbackUrl=${encodeURIComponent(`${pathname}${window.location.search}`)}`
      );
      return;
    }
    if (membership.isPending) return;
    if (membership.data?.needsInvite) {
      redirecting.current = true;
      router.push('/redeem-invite');
    }
  }, [
    isPending,
    session,
    membership.isPending,
    membership.data?.needsInvite,
    pathname,
    router,
  ]);
  if (
    isPending ||
    !session?.user ||
    membership.isPending ||
    membership.data?.needsInvite
  )
    return (
      <div className="banana-account banana-account-loading" role="status">
        <span className="banana-account-spinner" />
        {m['account.shell.loading']()}
      </div>
    );
  if (membership.isError)
    return (
      <div className="banana-account banana-account-loading">
        <p role="alert">{m['banana.account.load_failed']()}</p>
        <button
          type="button"
          className="banana-account-primary"
          onClick={() => membership.refetch()}
        >
          {m['common.error.retry']()}
        </button>
      </div>
    );
  const name = session.user.name || session.user.email;
  const nav: AccountNavItem[] = [
    { href: '/settings/generate', label: m['account.shell.new'](), icon: Plus },
    {
      href: '/settings/profile',
      label: m['account.shell.information'](),
      icon: UserRound,
      activePaths: [
        '/settings/profile',
        '/settings/credits',
        '/settings/billing',
        '/settings/referrals',
        '/settings/payments',
        '/settings/account-status',
      ],
    },
    { href: '/settings', label: m['account.shell.studio'](), icon: Shapes },
    {
      href: '/settings/prompts',
      label: m['account.shell.prompts'](),
      icon: BookOpen,
    },
    {
      href: '/settings/skills',
      label: m['account.shell.skills'](),
      icon: Sparkles,
    },
    {
      href: '/settings/tools',
      label: m['account.shell.tools'](),
      icon: LayoutGrid,
    },
    {
      href: '/settings/assets',
      label: m['account.shell.assets'](),
      icon: Images,
    },
    {
      href: '/settings/notifications',
      label: m['notifications.title'](),
      icon: Bell,
      badge: unread.data?.unread ? String(unread.data.unread) : undefined,
    },
    {
      href: '/settings/studio',
      label: m['account.shell.editor'](),
      icon: Boxes,
    },
    {
      href: '/settings/apikeys',
      label: m['settings.nav.apikeys'](),
      icon: KeyRound,
    },
    {
      href: '/settings/tickets',
      label: m['settings.nav.tickets'](),
      icon: LifeBuoy,
    },
  ].map(
    (item): AccountNavItem => ({
      ...item,
      group:
        item.href === '/settings/generate'
          ? 'primary'
          : ['/settings/profile', '/settings/notifications'].includes(item.href)
            ? 'account'
            : [
                  '/settings/studio',
                  '/settings/apikeys',
                  '/settings/tickets',
                ].includes(item.href)
              ? 'more'
              : 'create',
    })
  );
  const accountRoutes = [
    '/settings/profile',
    '/settings/credits',
    '/settings/billing',
    '/settings/referrals',
    '/settings/payments',
    '/settings/account-status',
  ];
  const title = accountRoutes.includes(pathname)
    ? m['account.shell.information']()
    : nav.find((item) => item.href === pathname)?.label ||
      m['account.shell.history']();
  const tabs = accountRoutes.includes(pathname)
    ? [
        { href: '/settings/profile', label: m['settings.nav.profile']() },
        { href: '/settings/credits', label: m['settings.nav.credits']() },
        { href: '/settings/billing', label: m['settings.nav.billing']() },
        { href: '/settings/referrals', label: m['account.shell.referral']() },
        {
          href: '/settings/account-status',
          label: m['account_status.title'](),
        },
      ]
    : [];
  return (
    <>
      <BananaAccountShell
        brand={envConfigs.app_name}
        logo={envConfigs.app_logo || '/logo.png'}
        nav={nav}
        pathname={pathname}
        accountLabel={m['account.shell.information']()}
        title={title}
        tabs={tabs}
        creditsLabel={m['account.shell.balance']()}
        creditUnit={m['account.shell.credit_unit']()}
        getCredits={m['account.shell.get_credits']()}
        groupLabels={{
          create: m['account.shell.group_create'](),
          account: m['account.shell.group_account'](),
          more: m['account.shell.group_more'](),
        }}
        history={{
          href: '/settings/history',
          label: m['account.shell.history'](),
          icon: History,
        }}
        toggle={m['account.shell.toggle']()}
        searchLabel={m['account.shell.search']()}
        notifications={<NotificationBell />}
        account={
          <AccountUserMenu
            name={name}
            email={session.user.email}
            image={session.user.image}
            sidebar
          />
        }
        balance={credits.data?.balance ?? null}
        onUpgrade={() => setUpgradeOpen(true)}
        onSearch={() => router.push('/settings/history')}
        rewardLabel={m['account.reward.title']()}
        showRewards={showRewards}
        onReward={() => setRewardOpen(true)}
      >
        {children}
      </BananaAccountShell>
      <AccountUpgrade
        open={upgradeOpen}
        onOpenChange={setUpgradeOpen}
        name={name}
      />
      <AccountDailyReward open={rewardOpen} onOpenChange={setRewardOpen} />
    </>
  );
}
