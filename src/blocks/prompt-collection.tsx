import { useState } from 'react';
import { toast } from 'sonner';

import { Link } from '@/core/i18n/navigation';
import { trackFunnelEvent } from '@/lib/analytics-events';
import { publicRecipeHref } from '@/lib/generator-entry';
import collections from '@/content/prompt-collections.json';

export type CollectionCategory = keyof typeof collections;
export function hasPromptCollection(
  value?: string
): value is CollectionCategory {
  return Boolean(value && Object.hasOwn(collections, value));
}

/** English editorial collections. Other locale variants remain noindex. */
export function PromptCollection({
  category,
}: {
  category: CollectionCategory;
}) {
  const collection = collections[category];
  const [copied, setCopied] = useState('');
  return (
    <section
      lang="en"
      className="mx-auto mt-10 max-w-7xl space-y-8"
      data-prompt-collection
    >
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap gap-3 text-sm underline"
      >
        <Link href="/">Home</Link>
        <span>/</span>
        <Link href="/prompts">Prompt library</Link>
        <span>/</span>
        <span>{category}</span>
      </nav>
      <p className="text-muted-foreground max-w-3xl leading-7">
        Copy a brief or open it in the generator with its canvas and any
        documented reference. Preparation is free; sign in and check the live
        quote before generating.
      </p>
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
                alt={
                  item.title +
                  (item.evidence
                    ? ' — recorded Seedream 5.0 Pro edit'
                    : ' — illustrative example')
                }
                width={960}
                height={640}
                loading="lazy"
                decoding="async"
                className="bg-muted/30 aspect-[3/2] w-full object-contain"
              />
              <figcaption className="text-muted-foreground px-5 pt-3 text-xs leading-6">
                {item.evidence
                  ? 'Recorded Seedream 5.0 Pro edit · 2026-10-29. Input, settings and original output: '
                  : 'Illustrative example; not a recorded model result. Artwork origin: '}
                <a
                  className="underline"
                  href={item.evidence || '/evidence/editorial-concepts.json'}
                >
                  Source record
                </a>
              </figcaption>
            </figure>
            <div className="space-y-4 p-5 sm:p-6">
              <h2 className="text-xl font-semibold">{item.title}</h2>
              <p className="text-muted-foreground text-sm leading-7">
                {item.note}
              </p>
              <p className="text-sm">
                {item.mode === 'edit' ? 'Reference edit' : 'Text to image'} ·
                Canvas: {item.ratio === 'auto_1K' ? 'Auto, 1K' : item.ratio} ·
                Suggested execution: Seedream 5.0 Pro
              </p>
              {item.mode === 'edit' && !item.reference && (
                <p className="text-primary text-sm">
                  Upload your own authorized reference after applying this
                  brief.
                </p>
              )}
              <pre className="bg-muted/50 overflow-x-auto rounded-xl p-4 font-sans text-sm leading-7 break-words whitespace-pre-wrap">
                {item.prompt}
              </pre>
              <p className="text-muted-foreground text-sm leading-7">
                <strong className="text-foreground">
                  Review / possible failure:{' '}
                </strong>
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
                      toast.error(
                        'Copy was blocked. Select and copy the visible prompt.'
                      );
                    }
                  }}
                >
                  {copied === item.id ? 'Copied' : 'Copy prompt'}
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
                  Use this prompt →
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
      <section className="border-border space-y-4 rounded-xl border p-6">
        <h2 className="text-2xl font-semibold">Before you generate</h2>
        <h3 className="font-semibold">Are all pictures model test results?</h3>
        <p className="text-muted-foreground leading-7">
          No. Recorded reference edits have a linked evidence manifest. Other
          pictures are original editorial illustrations or input diagrams. Their
          new prompt variations have not been measured as matching outputs.
        </p>
        <h3 className="font-semibold">How do I preserve the source?</h3>
        <p className="text-muted-foreground leading-7">
          Upload an image you may use, specify what changes and what stays, and
          compare the output at full size. Exact lettering, identity and
          geometry require review; this page makes no accuracy guarantee.
        </p>
        <h3 className="font-semibold">Does using a brief spend credits?</h3>
        <p className="text-muted-foreground leading-7">
          Copying or applying a brief does not submit generation. Inspect the
          selected model, canvas and live credit quote before clicking Generate.
          Batches multiply the quoted unit cost.
        </p>
        <nav
          aria-label="Related workflows"
          className="text-primary flex flex-wrap gap-5 underline"
        >
          <Link href="/prompts">All prompts</Link>
          <Link href={collection.tool}>Open the related tool</Link>
          <Link href={collection.guide}>Read the workflow guide</Link>
          <Link href="/pricing">Prices and credits</Link>
          <Link href="/free">Free preparation and account rewards</Link>
        </nav>
      </section>
    </section>
  );
}
