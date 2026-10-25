import { createFileRoute } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';

import { envConfigs } from '@/config';
import { organizationSchema, seoHead } from '@/lib/seo';
import { m } from '@/paraglide/messages.js';
import { baseLocale, getLocale, locales } from '@/paraglide/runtime.js';
import { SeedreamHome } from '@/blocks/seedream-home';

const getSeedreamHomeData = createServerFn({ method: 'GET' }).handler(
  async () => {
    const locale = getLocale();
    const { getNanoGeneratorContent } =
      await import('@/blocks/nano-site-content');
    return { locale, copy: getNanoGeneratorContent(locale).copy };
  }
);

export const Route = createFileRoute('/')({
  loader: () => getSeedreamHomeData(),
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const locale =
      locales.find((value) => value === loaderData.locale) ?? baseLocale;
    return seoHead({
      locale,
      path: '/',
      type: 'website',
      title: m['seedream.seo_title']({}, { locale }),
      description: m['seedream.seo_description']({}, { locale }),
      image: '/icon-512.png',
      imageWidth: 512,
      imageHeight: 512,
      extraSchemas: [
        organizationSchema(),
        {
          '@type': 'WebSite',
          name: envConfigs.app_name,
          url: envConfigs.app_url,
        },
      ],
    });
  },
  component: SeedreamHomePage,
});

function SeedreamHomePage() {
  return <SeedreamHome presentation={Route.useLoaderData()} />;
}
