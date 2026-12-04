import { useState } from 'react';
import {
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  Coins,
  CreditCard,
  Gift,
  Home,
  Images,
  Languages,
  LifeBuoy,
  LogOut,
  Moon,
  Shield,
  ShieldAlert,
  Sun,
  User,
  Zap,
} from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import {
  AccountPlanLabel,
  type AccountPlanTone,
} from '@/components/account-plan-label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

import '@/styles/account-status-entry.css';
import '@/styles/account-color-system.css';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export type AccountMenuCopy = {
  account: string;
  status?: string;
  credits: string;
  upgrade: string;
  billing: string;
  assets: string;
  referral: string;
  profile: string;
  theme: string;
  dark: string;
  light: string;
  language: string;
  help: string;
  home: string;
  logout: string;
  admin: string;
  checkIn: string;
};
export function BananaAccountMenu({
  statusHref,
  restriction,
  name,
  email,
  image,
  balance,
  plan,
  planTone,
  copy,
  sidebar = false,
  isAdmin,
  dark,
  language,
  languages,
  onThemeChange,
  onLanguageChange,
  onUpgrade,
  onCheckIn,
  showRewards,
  onSignOut,
}: {
  statusHref: string;
  restriction?: { label: string; description: string };
  name: string;
  email: string;
  image?: string | null;
  balance: number | null;
  plan: string;
  planTone: AccountPlanTone;
  copy: AccountMenuCopy;
  sidebar?: boolean;
  isAdmin: boolean;
  dark: boolean;
  language: string;
  languages: { code: string; label: string }[];
  onThemeChange: () => void;
  onLanguageChange: (code: string) => void;
  onUpgrade: () => void;
  onCheckIn: () => void;
  showRewards: boolean;
  onSignOut: () => void;
}) {
  const [open, setOpen] = useState(false);
  const runOutsideMenu = (action: () => void) => {
    setOpen(false);
    action();
  };
  return (
    <div
      className={`banana-account-entry ${sidebar ? 'banana-account-entry--sidebar' : ''}`}
    >
      {restriction && !sidebar && (
        <Link
          href={statusHref}
          className="account-restriction-entry"
          title={restriction.description}
          aria-label={`${restriction.description} · ${restriction.label}`}
          data-account-restriction-entry
        >
          <span>
            <ShieldAlert size={14} aria-hidden="true" />
            <span>{restriction.label}</span>
          </span>
        </Link>
      )}
      <DropdownMenu open={open} onOpenChange={setOpen}>
        <DropdownMenuTrigger
          aria-label={copy.account}
          className={`banana-account-trigger ${sidebar ? 'banana-account-trigger--sidebar' : ''} ${restriction && !sidebar ? 'banana-account-trigger--restricted' : ''}`}
        >
          {!sidebar && !restriction && (
            <span className="banana-account-trigger-balance">
              <Coins size={16} />
              {balance === null ? '—' : balance.toLocaleString()}
            </span>
          )}
          {restriction && !sidebar ? (
            <ChevronDown size={15} aria-hidden="true" />
          ) : (
            <Avatar className="banana-account-avatar">
              <AvatarImage src={image || undefined} alt="" />
              <AvatarFallback>{name.charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
          )}
          {sidebar && (
            <>
              <span className="banana-account-identity">
                <strong>{name}</strong>
                <small>{email}</small>
              </span>
              <ChevronsUpDown size={15} />
            </>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent
          className={`banana-account banana-account-menu ${sidebar ? 'banana-account-menu--compact' : ''}`}
          align="end"
          side={sidebar ? 'top' : 'bottom'}
          sideOffset={8}
        >
          {!sidebar && (
            <>
              <DropdownMenuGroup>
                <DropdownMenuLabel className="banana-account-menu-identity">
                  <Avatar className="banana-account-menu-avatar">
                    <AvatarImage src={image || undefined} alt="" />
                    <AvatarFallback>
                      {name.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="banana-account-menu-person">
                    <strong title={name}>{name}</strong>
                    <span title={email}>{email}</span>
                  </div>
                </DropdownMenuLabel>
              </DropdownMenuGroup>
              <div className="banana-account-plan">
                <div className="banana-account-pass-heading">
                  <span className="banana-account-pass-mark" aria-hidden="true">
                    <Coins size={18} />
                    <span>{copy.credits}</span>
                  </span>
                  <AccountPlanLabel label={plan} tone={planTone} />
                </div>
                <p className="banana-account-pass-balance" aria-live="polite">
                  <strong>
                    {balance === null ? '—' : balance.toLocaleString()}
                  </strong>
                </p>
                <DropdownMenuItem
                  className="banana-account-plan-upgrade"
                  onClick={() => runOutsideMenu(onUpgrade)}
                >
                  <Zap size={15} />
                  <span>{copy.upgrade}</span>
                  <ArrowUpRight
                    className="banana-account-upgrade-arrow"
                    aria-hidden="true"
                  />
                </DropdownMenuItem>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                data-accent="cyan"
                render={<Link href="/settings/credits" />}
              >
                <CreditCard />
                <span>{copy.billing}</span>
                <span className="banana-account-menu-trailing">
                  <ChevronRight aria-hidden="true" />
                </span>
              </DropdownMenuItem>
              <DropdownMenuGroup className="banana-account-shortcuts">
                <DropdownMenuItem
                  data-accent="violet"
                  render={<Link href="/settings/assets" />}
                >
                  <Images />
                  <span>{copy.assets}</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  data-accent="gold"
                  render={<Link href="/settings/referrals" />}
                >
                  <Gift />
                  <span>{copy.referral}</span>
                </DropdownMenuItem>
                {copy.status && (
                  <DropdownMenuItem
                    data-accent="blue"
                    render={<Link href={statusHref} />}
                  >
                    <Shield />
                    <span>{copy.status}</span>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem
                  data-accent="blue"
                  render={<Link href="/settings/profile" />}
                >
                  <User />
                  <span>{copy.profile}</span>
                </DropdownMenuItem>
                {showRewards && (
                  <DropdownMenuItem
                    data-accent="gold"
                    onClick={() => runOutsideMenu(onCheckIn)}
                  >
                    <Gift />
                    <span>{copy.checkIn}</span>
                  </DropdownMenuItem>
                )}
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
            </>
          )}
          <DropdownMenuGroup className="banana-account-preferences">
            <DropdownMenuItem data-accent="gold" onClick={onThemeChange}>
              {dark ? <Moon /> : <Sun />}
              <span>{copy.theme}</span>
              <span className="banana-account-menu-trailing">
                {dark ? copy.dark : copy.light}
              </span>
            </DropdownMenuItem>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger data-accent="blue">
                <Languages />
                <span>{copy.language}</span>
                <span className="banana-account-menu-trailing">
                  {languages.find((item) => item.code === language)?.label}
                </span>
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent className="banana-account banana-account-menu banana-account-language">
                {languages.map((item) => (
                  <DropdownMenuItem
                    key={item.code}
                    onClick={() => onLanguageChange(item.code)}
                    aria-current={language === item.code ? 'true' : undefined}
                  >
                    {item.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup className="banana-account-menu-footer">
            <DropdownMenuItem
              data-accent="blue"
              render={<Link href="/settings/tickets" />}
            >
              <LifeBuoy />
              <span>{copy.help}</span>
            </DropdownMenuItem>
            {isAdmin && (
              <DropdownMenuItem
                data-accent="violet"
                render={<Link href="/admin" />}
              >
                <Shield />
                <span>{copy.admin}</span>
              </DropdownMenuItem>
            )}
            {sidebar && (
              <DropdownMenuItem data-accent="cyan" render={<Link href="/" />}>
                <Home />
                <span>{copy.home}</span>
              </DropdownMenuItem>
            )}
            <DropdownMenuItem
              data-accent="rose"
              className="banana-account-signout"
              onClick={onSignOut}
            >
              <LogOut />
              <span>{copy.logout}</span>
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
