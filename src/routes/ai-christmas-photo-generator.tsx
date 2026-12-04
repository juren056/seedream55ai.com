import { createFileRoute, redirect } from '@tanstack/react-router';

import { CHRISTMAS_PATH } from '@/config/christmas-templates';
import { seoHead } from '@/lib/seo';
import { getLocale } from '@/paraglide/runtime.js';
import { ChristmasGenerator } from '@/blocks/christmas-generator';
import { Footer } from '@/blocks/footer';
import { Header } from '@/blocks/header';

export const Route = createFileRoute('/ai-christmas-photo-generator')({
  beforeLoad: () => {
    if (getLocale() !== 'en')
      throw redirect({ href: CHRISTMAS_PATH, statusCode: 302 });
  },
  head: () =>
    seoHead({
      locale: 'en',
      path: CHRISTMAS_PATH,
      indexableLocales: ['en'],
      title: 'AI Christmas Photo Generator – Portraits, Pets & Cards',
      description:
        'Create Christmas portraits, pet photos and greeting cards with Seedream 5.5. Choose an editable prompt, upload your photo and check credits before generating.',
      image: '/imgs/model-examples/christmas-vinyl.webp',
      imageWidth: 1024,
      imageHeight: 1536,
    }),
  component: () => (
    <div className="bg-background text-foreground min-h-screen">
      <Header />
      <ChristmasGenerator />
      <Footer />
    </div>
  ),
});
