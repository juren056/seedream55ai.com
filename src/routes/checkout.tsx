import { createFileRoute } from '@tanstack/react-router';

import { envConfigs } from '@/config';
import { getLocale, localizeHref } from '@/paraglide/runtime.js';
import { Checkout } from '@/blocks/banana-checkout';

export const Route = createFileRoute('/checkout')({
  validateSearch: (search: Record<string, unknown>) => ({
    product: typeof search.product === 'string' ? search.product : undefined,
    canceled:
      search.canceled === 1 || search.canceled === '1'
        ? (1 as const)
        : undefined,
    redirect:
      typeof search.redirect === 'string' &&
      search.redirect.startsWith('/') &&
      !search.redirect.startsWith('//')
        ? search.redirect
        : undefined,
  }),
  head: () => ({
    meta: [
      {
        title: `${{ en: 'Checkout', zh: '结账', ja: 'お支払い', es: 'Pago' }[getLocale()]} | ${envConfigs.app_name}`,
      },
      { name: 'robots', content: 'noindex, nofollow' },
    ],
    links: [
      {
        rel: 'canonical',
        href: `${envConfigs.app_url}${localizeHref('/checkout')}`,
      },
    ],
  }),
  component: CheckoutPage,
});

function CheckoutPage() {
  const { product, redirect, canceled } = Route.useSearch();
  return (
    <Checkout
      returned={canceled === 1}
      productId={
        product === 'credits_flex'
          ? 'credits_flex_v2'
          : product === 'credits_power'
            ? 'credits_power_v2'
            : product || ''
      }
      returnPath={localizeHref(redirect || '/settings/billing')}
    />
  );
}
