import { createFileRoute, redirect } from '@tanstack/react-router';

import { CHRISTMAS_GALLERY_PATH } from '@/config/christmas-prompt-gallery';
import { seoHead } from '@/lib/seo';
import { getLocale } from '@/paraglide/runtime.js';
import { ChristmasPromptGallery } from '@/blocks/christmas-prompt-gallery';
import { Footer } from '@/blocks/footer';
import { Header } from '@/blocks/header';

export const Route = createFileRoute('/christmas-ai-prompts')({
  beforeLoad: () => {
    if (getLocale() !== 'en')
      throw redirect({ href: CHRISTMAS_GALLERY_PATH, statusCode: 302 });
  },
  head: () =>
    seoHead({
      locale: 'en',
      path: CHRISTMAS_GALLERY_PATH,
      indexableLocales: ['en'],
      title: 'Christmas AI Prompts – Free Ideas & Image Examples',
      description:
        'Explore Christmas AI prompts with cozy lifestyle, product and playful gift images. Copy free prompts, adapt the scene and try it in the Christmas photo generator.',
      image: '/imgs/christmas-prompts/cocoa.webp',
      imageWidth: 600,
      imageHeight: 750,
    }),
  component: () => (
    <div className="bg-background text-foreground min-h-screen">
      <Header />
      <ChristmasPromptGallery />
      <Footer />
    </div>
  ),
});
