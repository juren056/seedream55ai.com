import { useEffect, useState, type ReactNode } from 'react';
import {
  ChevronDown,
  Coins,
  PanelLeft,
  Plus,
  Search,
  type LucideIcon,
} from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';

import '@/styles/account-color-system.css';

export type AccountNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: string;
  group?: 'primary' | 'create' | 'account' | 'more';
  activePaths?: string[];
};
export function BananaAccountShell({
  children,
  brand,
  logo,
  nav,
  pathname,
  accountLabel,
  title,
  tabs,
  creditsLabel,
  creditUnit,
  getCredits,
  groupLabels,
  history,
  toggle,
  searchLabel,
  account,
  notifications,
  balance,
  onUpgrade,
  onSearch,
  rewardLabel,
  onReward,
  showRewards,
}: {
  children: ReactNode;
  brand: string;
  logo: string;
  nav: AccountNavItem[];
  pathname: string;
  accountLabel: string;
  title: string;
  tabs: { href: string; label: string }[];
  creditsLabel: string;
  creditUnit: string;
  getCredits: string;
  groupLabels: { create: string; account: string; more: string };
  history: AccountNavItem;
  toggle: string;
  searchLabel: string;
  account: ReactNode;
  notifications?: ReactNode;
  balance: number | null;
  onUpgrade: () => void;
  onSearch: () => void;
  rewardLabel: string;
  onReward: () => void;
  showRewards: boolean;
}) {
  const formattedBalance = balance === null ? '—' : balance.toLocaleString();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const moreActive = nav.some(
    (item) =>
      item.group === 'more' &&
      (pathname === item.href || pathname.startsWith(item.href + '/'))
  );
  const [moreExpanded, setMoreExpanded] = useState(moreActive);
  useEffect(() => setMoreExpanded(moreActive), [moreActive, pathname]);
  const renderItem = (item: AccountNavItem) => (
    <Link
      key={item.href}
      href={item.href}
      activeOptions={{ exact: true }}
      onClick={() => setMobileOpen(false)}
      aria-current={
        pathname === item.href
          ? 'page'
          : item.activePaths?.includes(pathname)
            ? 'location'
            : undefined
      }
    >
      <item.icon size={17} aria-hidden="true" />
      <span>{item.label}</span>
      {item.badge && <small>{item.badge}</small>}
    </Link>
  );
  const primary = nav.find((item) => item.group === 'primary');
  const sidebar = (
    <>
      <div className="banana-account-brand">
        <Link href="/">
          <img src={logo} alt="" width="24" height="24" />
          <span>{brand}</span>
        </Link>
        <button type="button" aria-label={searchLabel} onClick={onSearch}>
          <Search size={17} />
        </button>
      </div>
      {primary && (
        <Link
          href={primary.href}
          className="banana-account-create-action"
          onClick={() => setMobileOpen(false)}
        >
          <primary.icon size={17} aria-hidden="true" />
          <span>{primary.label}</span>
        </Link>
      )}
      <div className="banana-account-sidebar-scroll">
        <section className="banana-account-nav-group">
          <p className="banana-account-group-label">{groupLabels.create}</p>
          <nav className="banana-account-nav" aria-label={groupLabels.create}>
            {nav.filter((item) => item.group === 'create').map(renderItem)}
            {renderItem(history)}
          </nav>
        </section>
        <section className="banana-account-nav-group">
          <p className="banana-account-group-label">{groupLabels.account}</p>
          <nav className="banana-account-nav" aria-label={groupLabels.account}>
            {nav.filter((item) => item.group === 'account').map(renderItem)}
          </nav>
        </section>
        <section className="banana-account-nav-group">
          <button
            type="button"
            className="banana-account-more-toggle"
            aria-expanded={moreExpanded}
            onClick={() => setMoreExpanded((value) => !value)}
          >
            <ChevronDown size={15} aria-hidden="true" />
            <span>{groupLabels.more}</span>
          </button>
          {moreExpanded && (
            <nav className="banana-account-nav" aria-label={groupLabels.more}>
              {nav.filter((item) => item.group === 'more').map(renderItem)}
            </nav>
          )}
        </section>
      </div>
      <div className="banana-account-sidebar-bottom">
        {showRewards && (
          <button
            type="button"
            className="banana-account-reward-entry"
            onClick={onReward}
          >
            {rewardLabel}
          </button>
        )}
        <div className="banana-account-credit-panel">
          <span>
            <Coins size={14} aria-hidden="true" />
            {creditsLabel}
          </span>
          <p>
            <strong
              style={{
                fontSize: `${Math.max(12, Math.min(28, 240 / formattedBalance.length))}px`,
              }}
            >
              {formattedBalance}
            </strong>{' '}
            <span className="sr-only">{creditUnit}</span>
          </p>
          <button
            type="button"
            onClick={onUpgrade}
            aria-label={getCredits}
            title={getCredits}
          >
            <Plus size={18} aria-hidden="true" />
            <span>{getCredits}</span>
          </button>
        </div>
        {account}
      </div>
    </>
  );
  return (
    <div
      className={`banana-account banana-account-shell ${collapsed ? 'banana-account-shell--collapsed' : ''}`}
    >
      <aside className="banana-account-sidebar">{sidebar}</aside>
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          className="banana-account banana-account-mobile-sidebar"
        >
          <SheetTitle className="sr-only">{accountLabel}</SheetTitle>
          {sidebar}
        </SheetContent>
      </Sheet>
      <div className="banana-account-inset">
        <header className="banana-account-header">
          <button
            type="button"
            className="banana-account-desktop-toggle"
            aria-label={toggle}
            aria-expanded={!collapsed}
            onClick={() => setCollapsed((value) => !value)}
          >
            <PanelLeft size={17} />
          </button>
          <button
            type="button"
            className="banana-account-mobile-toggle"
            aria-label={toggle}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(true)}
          >
            <PanelLeft size={17} />
          </button>
          <span className="banana-account-location" title={title}>
            {title}
          </span>
          {tabs.length > 0 && (
            <nav aria-label={accountLabel} className="banana-account-tabs">
              {tabs.map((tab) => (
                <Link
                  key={tab.href}
                  href={tab.href}
                  aria-current={pathname === tab.href ? 'page' : undefined}
                >
                  {tab.label}
                </Link>
              ))}
            </nav>
          )}
          <div className="ml-auto shrink-0">{notifications}</div>
        </header>
        <main className="banana-account-main">{children}</main>
      </div>
    </div>
  );
}
