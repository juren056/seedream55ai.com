import { Link } from '@/core/i18n/navigation';
import { contentLocale } from '@/config/locale/content';
import { promptCategoryName } from '@/config/prompt-category-localization';
import { localizedCollection } from '@/config/prompt-collection-localization';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';
import { PageBreadcrumbs } from '@/blocks/page-breadcrumbs';
import {
  hasPromptCollection,
  PromptCollection,
} from '@/blocks/prompt-collection';
import { PromptLibrary } from '@/blocks/prompt-library';
import { SeoEditorial } from '@/blocks/seo-editorial';
import collections from '@/content/prompt-collections.json';
import {
  PROMPT_CATEGORIES,
  type PromptCategory,
} from '@/content/studio-prompts';

export function PromptDirectory({ category }: { category?: PromptCategory }) {
  const title = hasPromptCollection(category)
    ? localizedCollection(category, contentLocale(getLocale())).title
    : category === 'chinese'
      ? m['prompts.chinese.title']()
      : category
        ? m['prompts.category_title']({
            category: promptCategoryName(category, contentLocale(getLocale())),
          })
        : m['prompts.title']();
  return (
    <main className="min-w-0 overflow-x-hidden px-4 py-12 sm:py-20">
      <div className="mx-auto w-full max-w-7xl min-w-0">
        <PageBreadcrumbs current={title} className="mb-5" />
        <div className="max-w-3xl">
          <p className="text-primary text-xs font-semibold tracking-[.18em] uppercase">
            {m['prompts.eyebrow']()}
          </p>
          <h1 className="mt-4 font-serif text-4xl tracking-tight sm:text-6xl">
            {hasPromptCollection(category)
              ? localizedCollection(category, contentLocale(getLocale())).title
              : category === 'chinese'
                ? m['prompts.chinese.title']()
                : category
                  ? m['prompts.category_title']({
                      category: promptCategoryName(
                        category,
                        contentLocale(getLocale())
                      ),
                    })
                  : m['prompts.title']()}
          </h1>
          <p className="text-muted-foreground mt-5 max-w-2xl leading-7">
            {hasPromptCollection(category)
              ? localizedCollection(category, contentLocale(getLocale())).intro
              : category === 'chinese'
                ? m['prompts.chinese.intro']()
                : m['prompts.description']()}
          </p>
          {!category && getLocale() === 'en' && (
            <p className="mt-5 text-sm">
              <Link
                href="/ai-christmas-photo-generator"
                className="text-primary underline underline-offset-4"
              >
                Christmas portraits, pets and cards: explore 12 editable prompts
                →
              </Link>
            </p>
          )}
          {!category ? (
            <nav
              className="mt-7 flex flex-wrap gap-2"
              aria-label="Image prompt categories"
            >
              {PROMPT_CATEGORIES.map((item) => (
                <Link
                  key={item}
                  href={'/prompts/' + item}
                  className="border-border bg-card hover:border-primary/40 hover:text-primary rounded-full border px-4 py-2 text-sm font-medium transition"
                >
                  {promptCategoryName(item, contentLocale(getLocale()))}
                </Link>
              ))}
            </nav>
          ) : null}
        </div>
      </div>
      {category === 'chinese' && (
        <div className="mx-auto max-w-7xl">
          <SeoEditorial id="chinese" />

          <p className="text-muted-foreground mt-6 max-w-3xl text-sm leading-7">
            {m['prompts.chinese.guidance']()}
          </p>
          <nav className="text-primary mt-4 flex flex-wrap gap-5 underline">
            <Link href="/blog/seedream-bilingual-poster-guide">
              {m['seo.links.poster_guide']()}
            </Link>
            <Link href="/add-text-to-image">{m['nano_site.nav_editor']()}</Link>
          </nav>
        </div>
      )}
      {hasPromptCollection(category) ? (
        <div className="mx-auto max-w-7xl">
          <PromptCollection category={category} />
        </div>
      ) : (
        <PromptLibrary showIntro={false} category={category} />
      )}
    </main>
  );
}
