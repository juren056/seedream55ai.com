import { redirect } from '@tanstack/react-router';

import {
  MODEL_LAUNCH_PAGES,
  type ModelLaunchId,
} from '@/config/model-launch-pages';
import { seoHead } from '@/lib/seo';
import { getLocale } from '@/paraglide/runtime.js';
import { Footer } from '@/blocks/footer';
import { Header } from '@/blocks/header';
import { ModelLaunchPreview } from '@/blocks/model-launch-preview';

export function modelLaunchRouteOptions(id: ModelLaunchId) {
  const page = MODEL_LAUNCH_PAGES[id];
  return {
    beforeLoad: () => {
      if (getLocale() !== 'en')
        throw redirect({ href: `/${id}`, statusCode: 302 });
    },
    head: () =>
      seoHead({
        locale: 'en',
        path: `/${id}`,
        title: page.title,
        description: page.description,
        indexableLocales: [],
        type: 'website',
      }),
    component: () => (
      <div className="bg-background text-foreground min-h-screen">
        <Header />
        <ModelLaunchPreview id={id} />
        <Footer />
      </div>
    ),
  };
}
