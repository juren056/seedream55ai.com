import type { ReactNode } from 'react';

import '@/styles/sitewide-vitality.css';

import { Link } from '@/core/i18n/navigation';
import { messageLocale as resolveContentLocale } from '@/config/locale/content';
import {
  NANO_API_SAMPLE,
  NANO_PAGE_SOURCES,
  NANO_SITE_REVIEW_DATE,
  NANO_SITE_SOURCES,
  type NanoPageId,
} from '@/config/nano-site';
import { sitemapLastModified } from '@/config/sitemap-updates';
import { publicRecipeHref } from '@/lib/generator-entry';
import { m } from '@/paraglide/messages.js';
import { BananaHome } from '@/blocks/banana-home';
import { AccountPromptLibrary } from '@/blocks/banana-prompt-library';
import { Footer } from '@/blocks/footer';
import { FreeExperience } from '@/blocks/free-experience';
import { Header } from '@/blocks/header';
import { IdentityReview } from '@/blocks/identity-review';
import { MiniPackPurchase } from '@/blocks/mini-pack-purchase';
import { ModelPricing } from '@/blocks/model-pricing';
import type { NanoSitePresentation } from '@/blocks/nano-site-content';
import { Pricing } from '@/blocks/pricing';
import { SeedreamCreditEstimate } from '@/blocks/seedream-credit-estimate';
import { SeedreamPackEntry } from '@/blocks/seedream-image-pack';
import { LaunchNotes, LaunchUseCaseLinks } from '@/blocks/seedream-launch';
import { SeoEditorial } from '@/blocks/seo-editorial';
import { SeoReadingLinks } from '@/blocks/seo-reading-links';
import { BananaArticle } from '@/components/banana-article';
import { BananaGenerator } from '@/components/banana-generator';
import { PricingWelcome } from '@/components/pricing-welcome';

export function NanoSitePage({
  id,
  children,
  presentation,
}: {
  id: NanoPageId;
  children?: ReactNode;
  presentation: NanoSitePresentation;
}) {
  const { locale, copy, recipes, page, related, blogs } = presentation;
  const contentLocale = resolveContentLocale(locale);
  const hasWorkbench = [
    'home',
    'free',
    'science',
    'editor',
    'pro',
    'logo',
  ].includes(id);
  const recipeId =
    id === 'blogProduct'
      ? 'seo-product-preserve'
      : id === 'blogText'
        ? 'seo-poster-edit-bilingual'
        : undefined;
  if (id === 'home')
    return <BananaHome page={page} copy={copy} recipes={recipes} />;
  return (
    <div
      className="nano-site bg-background text-foreground min-h-screen"
      data-page={id}
    >
      <Header />
      <BananaArticle
        page={page}
        compact={id === 'prompts' || id === 'pricing'}
        editorial={<SeoEditorial id={id} />}
        copy={{
          ...copy,
          updated: m['product.reviewed_date'](
            { date: sitemapLastModified(page.path, NANO_SITE_REVIEW_DATE)! },
            { locale: contentLocale }
          ),
        }}
        primaryHref={
          recipeId
            ? publicRecipeHref(recipeId)
            : hasWorkbench
              ? '#generator'
              : '/#tool-generator'
        }
        sources={NANO_PAGE_SOURCES[id] || NANO_SITE_SOURCES}
        related={related}
        sample={id === 'api' ? NANO_API_SAMPLE : undefined}
      >
        {id === 'prompts' && <AccountPromptLibrary publicView />}
        {['guide', 'prompts', 'api', 'blogText'].includes(id) && (
          <LaunchNotes
            topic={
              id === 'api'
                ? 'api'
                : id === 'prompts'
                  ? 'prompts'
                  : id === 'blogText'
                    ? 'text'
                    : 'guide'
            }
          />
        )}
        {(id === 'guide' || id === 'prompts') && <LaunchUseCaseLinks />}
        {id === 'blogReferences' && <IdentityReview />}
        {id === 'editor' && (
          <p className="text-muted-foreground my-6 leading-7">
            {m['seo.editor.scope']()}{' '}
            <Link href="/ai-image-editor" className="text-primary underline">
              {m['nano_site.nav_editor']()}
            </Link>
          </p>
        )}

        {id === 'free' && <FreeExperience />}
        {hasWorkbench && (
          <BananaGenerator
            copy={copy}
            recipes={
              id === 'science' || id === 'logo'
                ? recipes.filter((recipe) => recipe.id === id)
                : recipes
            }
            hideLegacyModels
            initialMode={id === 'editor' ? 'edit' : 'generate'}
            returnPath={page.path}
          />
        )}
        {id === 'pricing' && (
          <>
            <PricingWelcome />
            <Pricing />
            <div className="seedream-pack-pricing-entries">
              <SeedreamPackEntry source="pricing" />
              <MiniPackPurchase placement="pricing" />
            </div>
            <SeedreamCreditEstimate />
            <ModelPricing />
          </>
        )}
        {id === 'blog' && !children && (
          <section className="mb-10">
            <h2 className="text-2xl font-semibold">{copy.tutorials}</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {blogs.map((item) => {
                return (
                  <Link
                    key={item.path}
                    href={item.path}
                    className="border-border hover:bg-muted rounded-xl border p-5"
                  >
                    <h3 className="font-semibold">{item.heading}</h3>
                    <p className="text-muted-foreground mt-3 text-sm leading-7">
                      {item.description}
                    </p>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
        {id === 'prompts' && (
          <section className="mt-12">
            <h2 className="text-2xl font-semibold">{copy.recipes}</h2>
            <div className="mt-5 grid gap-6 md:grid-cols-2">
              {recipes.map((recipe) => (
                <article
                  key={recipe.id}
                  className="border-border rounded-xl border p-5"
                >
                  <h3 className="font-semibold">{recipe.title}</h3>
                  <p className="text-muted-foreground mt-3 text-sm leading-7">
                    {recipe.prompt}
                  </p>
                  <Link
                    href={`/?prompt=${encodeURIComponent(recipe.prompt)}#generator`}
                    className="mt-4 inline-flex min-h-11 items-center font-medium underline underline-offset-4"
                  >
                    {copy.use_prompt}
                  </Link>
                </article>
              ))}
            </div>
            <nav aria-label={copy.browse} className="mt-6 flex flex-wrap gap-4">
              {[
                'poster',
                'product',
                'typography',
                'infographic',
                'ecommerce',
                'illustration',
                'photography',
              ].map((category) => (
                <Link
                  key={category}
                  href={`/prompts/${category}`}
                  className="min-h-10 text-sm underline underline-offset-4"
                >
                  {presentation.categories[category]}
                </Link>
              ))}
            </nav>
          </section>
        )}
        {['guide', 'blog', 'pricing'].includes(id) && (
          <SeoReadingLinks budgetOnly={id === 'pricing'} />
        )}
        {children}
      </BananaArticle>
      <Footer />
    </div>
  );
}
