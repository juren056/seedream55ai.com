import { useState } from 'react';

import { Link } from '@/core/i18n/navigation';
import { contentLocale } from '@/config/locale/content';
import {
  collectionUi,
  localizedCollection,
} from '@/config/prompt-collection-localization';
import { trackFunnelEvent } from '@/lib/analytics-events';
import { publicRecipeHref } from '@/lib/generator-entry';
import { toast } from '@/lib/toast';
import { getLocale } from '@/paraglide/runtime.js';
import collections from '@/content/prompt-collections.json';

export type CollectionCategory = keyof typeof collections;
export function hasPromptCollection(
  value?: string
): value is CollectionCategory {
  return Boolean(value && Object.hasOwn(collections, value));
}
export function PromptCollection({
  category,
}: {
  category: CollectionCategory;
}) {
  const locale = contentLocale(getLocale());
  const collection = localizedCollection(category, locale);
  const copy = collectionUi[locale];
  const [copied, setCopied] = useState('');
  return (
    <section
      lang={locale}
      className="mx-auto mt-10 max-w-7xl space-y-8"
      data-prompt-collection
    >
      <p className="text-muted-foreground max-w-3xl leading-7">{copy.intro}</p>
      <div className="grid gap-6 lg:grid-cols-2">
        {collection.cases.map((item) => (
          <article
            id={item.id}
            key={item.id}
            className="border-border bg-card min-w-0 overflow-hidden rounded-2xl border"
          >
            <figure>
              <img
                src={item.image}
                alt={item.title}
                width={960}
                height={640}
                loading="lazy"
                decoding="async"
                className="bg-muted/30 aspect-[3/2] w-full object-contain"
              />
              <figcaption className="text-muted-foreground px-5 pt-3 text-xs leading-6">
                {item.evidence ? copy.recorded : copy.illustrative}{' '}
                <a
                  className="underline"
                  href={item.evidence || '/evidence/editorial-concepts.json'}
                >
                  {copy.source}
                </a>
              </figcaption>
            </figure>
            <div className="space-y-4 p-5 sm:p-6">
              <h2 className="text-xl font-semibold">{item.title}</h2>
              <p className="text-muted-foreground text-sm leading-7">
                {item.note}
              </p>
              <p className="text-sm">
                {item.mode === 'edit' ? copy.edit : copy.generate} ·{' '}
                {copy.canvas}:{' '}
                {item.ratio === 'auto_1K' ? 'Auto, 1K' : item.ratio} ·{' '}
                {copy.model}: Seedream 5.0 Pro
              </p>
              {item.mode === 'edit' && !item.reference && (
                <p className="text-primary text-sm">{copy.reference}</p>
              )}
              <pre
                lang="en"
                className="bg-muted/50 overflow-x-auto rounded-xl p-4 font-sans text-sm leading-7 break-words whitespace-pre-wrap"
              >
                {item.prompt}
              </pre>
              <p className="text-muted-foreground text-sm leading-7">
                <strong className="text-foreground">{copy.review}: </strong>
                {item.check}
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  className="border-border min-h-11 rounded-lg border px-4 text-sm"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(item.prompt);
                      setCopied(item.id);
                      trackFunnelEvent('prompt_copy', {
                        category,
                        recipe_id: item.id,
                      });
                    } catch {
                      toast.error(copy.copyError);
                    }
                  }}
                >
                  {copied === item.id ? copy.copied : copy.copy}
                </button>
                <Link
                  href={publicRecipeHref(item.id)}
                  className="bg-primary text-primary-foreground inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-semibold"
                  onClick={() =>
                    trackFunnelEvent('prompt_apply', {
                      category,
                      recipe_id: item.id,
                    })
                  }
                >
                  {copy.apply} →
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
      <section className="border-border space-y-4 rounded-xl border p-6">
        <h2 className="text-2xl font-semibold">{copy.before}</h2>
        {copy.faq.map(([question, answer]) => (
          <div key={question} className="space-y-2">
            <h3 className="font-semibold">{question}</h3>
            <p className="text-muted-foreground leading-7">{answer}</p>
          </div>
        ))}
        <nav
          aria-label={copy.guide}
          className="text-primary flex flex-wrap gap-5 underline"
        >
          <Link href="/prompts">{copy.all}</Link>
          <Link href={collection.tool}>{copy.tool}</Link>
          <Link href={collection.guide}>{copy.guide}</Link>
          <Link href="/pricing">{copy.pricing}</Link>
          <Link href="/free">{copy.free}</Link>
        </nav>
      </section>
    </section>
  );
}
