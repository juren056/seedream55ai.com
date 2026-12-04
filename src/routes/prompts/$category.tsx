import { createFileRoute, notFound } from '@tanstack/react-router';

import { contentLocale } from '@/config/locale/content';
import { promptCategoryName } from '@/config/prompt-category-localization';
import { localizedCollection } from '@/config/prompt-collection-localization';
import { INDEXABLE_LOCALES, seoHead } from '@/lib/seo';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';
import { Footer } from '@/blocks/footer';
import { Header } from '@/blocks/header';
import { hasPromptCollection } from '@/blocks/prompt-collection';
import { PromptDirectory } from '@/blocks/prompt-directory';
import collections from '@/content/prompt-collections.json';
import {
  PROMPT_CATEGORIES,
  type PromptCategory,
} from '@/content/studio-prompts';

export const Route = createFileRoute('/prompts/$category')({
  beforeLoad: ({ params }) => {
    if (!PROMPT_CATEGORIES.includes(params.category as PromptCategory))
      throw notFound();
  },
  loader: ({ params }) => ({
    locale: getLocale(),
    category: params.category as PromptCategory,
  }),
  head: ({ loaderData }) =>
    seoHead({
      locale: loaderData?.locale ?? 'en',
      path: `/prompts/${loaderData?.category}`,
      title: hasPromptCollection(loaderData?.category)
        ? localizedCollection(
            loaderData.category,
            contentLocale(loaderData.locale)
          ).title
        : loaderData?.category === 'chinese'
          ? m['prompts.chinese.title']({}, { locale: loaderData.locale })
          : m['prompts.category_meta_title'](
              {
                category: promptCategoryName(
                  loaderData?.category ?? '',
                  contentLocale(loaderData?.locale ?? 'en')
                ),
              },
              { locale: loaderData?.locale ?? 'en' }
            ),
      description: hasPromptCollection(loaderData?.category)
        ? localizedCollection(
            loaderData.category,
            contentLocale(loaderData.locale)
          ).description
        : loaderData?.category === 'chinese'
          ? m['prompts.chinese.description']({}, { locale: loaderData.locale })
          : m['prompts.description'](
              {},
              { locale: loaderData?.locale ?? 'en' }
            ),
      ...(loaderData?.category === 'chinese'
        ? {
            image: '/images/seedream55/scenes/capability-bilingual-poster.webp',
            imageWidth: 1279,
            imageHeight: 853,
          }
        : {}),
      dateModified: hasPromptCollection(loaderData?.category)
        ? loaderData.category === 'product'
          ? '2026-11-09'
          : '2026-10-31'
        : loaderData?.category === 'chinese'
          ? '2026-11-09'
          : '2026-09-20',
      indexableLocales: INDEXABLE_LOCALES,
    }),
  component: PromptCategoryPage,
});

function PromptCategoryPage() {
  const { category } = Route.useLoaderData();
  return (
    <div className="bg-background text-foreground min-h-screen">
      <Header />
      <PromptDirectory category={category} />
      <Footer />
    </div>
  );
}
