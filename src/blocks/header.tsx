import { useEffect, useState } from 'react';
import { useTheme } from 'next-themes';

import { useSession } from '@/core/auth/client';
import { usePathname } from '@/core/i18n/navigation';
import { envConfigs } from '@/config';
import { localeNames } from '@/config/locale';
import { contentLocale as resolveContentLocale } from '@/config/locale/content';
import { getLocale, locales, setLocale } from '@/paraglide/runtime.js';
import { bananaText } from '@/blocks/banana-messages';
import { CreatorRewards } from '@/blocks/creator-rewards';
import { MembershipOfferBanner } from '@/blocks/membership-offer';
import { BananaHeader } from '@/components/banana-header';
import { SiteUserMenu } from '@/components/site-user-menu';

export function Header({ announcement = true }: { announcement?: boolean }) {
  const locale = getLocale();
  const pathname =
    usePathname()
      .replace(/^\/(?:zh|ja)(?=\/|$)/, '')
      .replace(/\/+$/, '') || '/';
  const text = (key: string) =>
    bananaText(`chrome.${key}`, resolveContentLocale(locale));
  const { data: session } = useSession();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const user = mounted ? session?.user : undefined;
  return (
    <BananaHeader
      brand={envConfigs.app_name}
      promotion={
        announcement && (pathname === '/' || pathname === '/pricing')
          ? (dismiss) => <MembershipOfferBanner onDismiss={dismiss} />
          : undefined
      }
      logo={envConfigs.app_logo}
      navLabel={text('navigation')}
      links={[
        { href: '/settings/studio', label: text('studio') },
        { href: '/#tool-generator', label: text('generate') },
        { href: '/#features', label: text('features') },
        { href: '/prompts', label: text('comparison') },
        { href: '/pricing', label: text('pricing') },
        { href: '/#faq', label: text('faq') },
      ]}
      announcement={
        announcement
          ? {
              text: text('announcement'),
              cta: text('explore_plans'),
              dismiss: text('dismiss'),
            }
          : undefined
      }
      loginLabel={text('login')}
      signupLabel={text('start_free')}
      mobileSignupLabel={text('sign_up')}
      openMenuLabel={text('open_menu')}
      closeMenuLabel={text('close_menu')}
      rewards={<CreatorRewards />}
      languageLabel={text('language')}
      languages={locales.map((code) => ({
        code,
        label: localeNames[code] || code,
      }))}
      activeLanguage={locale}
      onLanguageChange={(code) => setLocale(code as typeof locale)}
      themeLabel={text('theme')}
      dark={mounted ? resolvedTheme === 'dark' : true}
      onThemeChange={() =>
        setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')
      }
      account={
        user ? (
          <SiteUserMenu
            name={user.name || user.email}
            email={user.email}
            image={user.image}
          />
        ) : undefined
      }
    />
  );
}
