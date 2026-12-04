import { useEffect, useState } from 'react';
import { useTheme } from 'next-themes';

import { useSession } from '@/core/auth/client';
import { usePathname } from '@/core/i18n/navigation';
import { envConfigs } from '@/config';
import { localeNames } from '@/config/locale';
import { messageLocale as resolveContentLocale } from '@/config/locale/content';
import { getLocale, locales, setLocale } from '@/paraglide/runtime.js';
import { useMembershipOffer } from '@/hooks/use-membership-offer';
import { bananaText } from '@/blocks/banana-messages';
import { CreatorRewards } from '@/blocks/creator-rewards';
import { MembershipOfferBanner } from '@/blocks/membership-offer';
import {
  SeedreamPackEntry,
  useSeedreamPackVisibility,
} from '@/blocks/seedream-image-pack';
import { BananaHeader } from '@/components/banana-header';
import { SiteUserMenu } from '@/components/site-user-menu';

import '@/styles/nov10-ui.css';

export function Header({ announcement = true }: { announcement?: boolean }) {
  const locale = getLocale();
  const pathname =
    usePathname()
      .replace(/^\/(?:zh|ja|es)(?=\/|$)/, '')
      .replace(/\/+$/, '') || '/';
  const text = (key: string) =>
    bananaText(`chrome.${key}`, resolveContentLocale(locale));
  const { data: session } = useSession();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const { offer, signedIn } = useMembershipOffer(
    pathname === '/' || pathname === '/pricing'
  );
  const showImagePack = useSeedreamPackVisibility();
  useEffect(() => setMounted(true), []);
  const user = mounted ? session?.user : undefined;
  return (
    <>
      <BananaHeader
        currentPath={pathname}
        enhanced={mounted}
        offerBadge={mounted && Boolean(offer && offer.state !== 'expired')}
        offerBadgeLabel={text('pricing') === 'Pricing' ? '50% OFF' : undefined}
        creationLabel={text('start_free')}
        brand={envConfigs.app_name}
        promotion={
          announcement &&
          (showImagePack || Boolean(offer && offer.state !== 'expired'))
            ? (dismiss, dismissed, dismissalReady) => (
                <MembershipOfferBanner
                  onDismiss={dismiss}
                  dismissed={dismissed}
                  dismissalReady={dismissalReady}
                  offer={offer}
                  signedIn={signedIn}
                  campaign={
                    showImagePack ? (
                      <SeedreamPackEntry source="top_ribbon" />
                    ) : undefined
                  }
                />
              )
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
    </>
  );
}
