import { gptImageTranslation } from '@/config/gpt-image-localization';
import {
  GPT_IMAGE_OPPORTUNITIES,
  type GptImageOpportunityKind,
} from '@/config/gpt-image-opportunities';
import { contentLocale } from '@/config/locale/content';
import { seoHead } from '@/lib/seo';
import { getLocale } from '@/paraglide/runtime.js';
import { Footer } from '@/blocks/footer';
import { Header } from '@/blocks/header';
import { GptImageOpportunityPage } from '@/components/gpt-image-opportunity-page';

export function gptImageOpportunityRouteOptions(kind: GptImageOpportunityKind) {
  const page = GPT_IMAGE_OPPORTUNITIES[kind];
  return {
    loader: () => ({ locale: contentLocale(getLocale()) }),
    head: ({
      loaderData,
    }: {
      loaderData?: { locale: ReturnType<typeof contentLocale> };
    }) =>
      loaderData
        ? seoHead({
            locale: loaderData.locale,
            path: page.path,
            title:
              gptImageTranslation(kind, loaderData.locale)?.[0] ??
              page.metaTitle,
            description:
              gptImageTranslation(kind, loaderData.locale)?.[1] ??
              page.description,
            type: 'website',
            image: page.image,
            dateModified: '2026-09-29',
            faqItems: loaderData.locale === 'en' ? page.faqs : [],
            extraSchemas: [
              {
                '@type': 'WebApplication',
                name:
                  gptImageTranslation(kind, loaderData.locale)?.[0] ??
                  page.title,
                applicationCategory: 'MultimediaApplication',
                operatingSystem: 'Web',
              },
            ],
          })
        : {},
    component: () => (
      <div className="bg-background text-foreground flex min-h-screen flex-col">
        <Header />
        <GptImageOpportunityPage kind={kind} />
        <Footer />
      </div>
    ),
  };
}
