import { useEffect, useState, type ReactNode } from 'react';
import { useTheme } from 'next-themes';

import { envConfigs } from '@/config';
import { m } from '@/paraglide/messages.js';
import { useRewardVisibility } from '@/hooks/use-reward-visibility';
import { AuthMarketingShell as AuthGallery } from '@/components/auth-marketing-shell';

export function AuthMarketingShell({
  children,
  starterCredits,
  mode,
}: {
  children: ReactNode;
  starterCredits: number;
  mode: 'sign-in' | 'sign-up';
}) {
  const showRewards = useRewardVisibility();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const dark = mounted && resolvedTheme === 'dark';
  return (
    <AuthGallery
      appName={envConfigs.app_name}
      appLogo={envConfigs.app_logo}
      dark={dark}
      onThemeChange={() => setTheme(dark ? 'light' : 'dark')}
      content={{
        headline:
          mode === 'sign-in'
            ? m['common.sign.gallery_login_headline']()
            : m['common.sign.gallery_signup_headline'](),
        description: m['common.sign.reward_description'](),
        badge:
          showRewards && mode === 'sign-up' && starterCredits > 0
            ? m['common.sign.reward_badge']({ credits: starterCredits })
            : null,
        back: m['common.pages.back_to_home'](),
        theme: dark
          ? m['common.nav.theme_light']()
          : m['common.nav.theme_dark'](),
        disclosure: m['common.sign.gallery_disclosure'](),
        images: [
          {
            src: '/images/seedream55/auth/auth-jellyfish-city.webp?v=20261025',
            srcSet:
              '/images/seedream55/auth/auth-jellyfish-city-640.webp?v=20261025 640w, /images/seedream55/auth/auth-jellyfish-city.webp?v=20261025 1280w',
            sizes: '(min-width: 1024px) 44vw, calc(100vw - 40px)',
            alt: m['common.sign.gallery_brand_alt'](),
            label: m['common.sign.gallery_brand_label'](),
            kind: 'poster',
          },
          {
            src: '/images/seedream55/auth/auth-resin-portrait.webp?v=20261025',
            srcSet:
              '/images/seedream55/auth/auth-resin-portrait-384.webp?v=20261025 384w, /images/seedream55/auth/auth-resin-portrait-640.webp?v=20261025 640w, /images/seedream55/auth/auth-resin-portrait.webp?v=20261025 1280w',
            sizes: '(min-width: 1024px) 24vw, 90vw',
            alt: m['common.sign.gallery_space_alt'](),
            label: m['common.sign.gallery_space_label'](),
            kind: 'space',
          },
          {
            src: '/images/seedream55/auth/auth-cat-ramen.webp?v=20261025',
            srcSet:
              '/images/seedream55/auth/auth-cat-ramen-384.webp?v=20261025 384w, /images/seedream55/auth/auth-cat-ramen-640.webp?v=20261025 640w, /images/seedream55/auth/auth-cat-ramen.webp?v=20261025 1280w',
            sizes: '(min-width: 1024px) 24vw, 90vw',
            alt: m['common.sign.gallery_social_alt'](),
            label: m['common.sign.gallery_social_label'](),
            kind: 'social',
          },
        ],
        rewards: showRewards
          ? [
              {
                title: m['common.sign.checkin_title'](),
                description: m['common.sign.checkin_description'](),
              },
              {
                title: m['common.sign.invite_title'](),
                description: m['common.sign.invite_purchase_description'](),
              },
            ]
          : [],
        benefits: [
          m['common.sign.reward_benefit_create'](),
          m['common.sign.reward_benefit_private'](),
          m['common.sign.reward_benefit_no_card'](),
        ],
        terms: m['landing.footer.terms'](),
        privacy: m['landing.footer.privacy'](),
      }}
    >
      {children}
    </AuthGallery>
  );
}
