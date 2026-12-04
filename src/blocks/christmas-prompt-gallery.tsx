import '@/styles/interior-studios.css';

import { useState } from 'react';
import { ArrowUpRight, Check, Copy } from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import {
  christmasGallery,
  christmasGalleryHref,
} from '@/config/christmas-prompt-gallery';
import { PageBreadcrumbs } from '@/blocks/page-breadcrumbs';

export function ChristmasPromptGallery() {
  const [copied, setCopied] = useState('');
  const [notice, setNotice] = useState('');
  async function copy(id: string, prompt: string) {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(id);
      setNotice('Prompt copied.');
    } catch {
      setNotice('Open the prompt text below, then select and copy it.');
    }
  }
  return (
    <main className="interior-studio studio-gallery mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14">
      <PageBreadcrumbs current="Christmas AI Prompts" className="mb-8" />
      <header className="season-cover">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">
          Christmas AI prompts, with images to inspire you
        </h1>
        <p className="text-muted-foreground mt-6 text-lg leading-8">
          Cozy moments, festive products and gifts with a sense of humor.
          Explore three published examples, copy an adapted prompt and make the
          scene your own.
        </p>
        <p className="text-muted-foreground mt-3 text-sm leading-6">
          Free to browse and copy. Generating images uses credits. These are
          community examples from the models credited below; the adapted prompts
          open in Seedream 5.5, so results will differ.
        </p>
        <img
          className="season-cover-image"
          src="/imgs/christmas-prompts/cocoa.webp"
          width={600}
          height={750}
          alt=""
        />
      </header>
      <nav
        aria-label="Christmas prompt examples"
        className="my-8 grid gap-3 sm:grid-cols-3"
      >
        {christmasGallery.map((item) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            className="border-border hover:border-primary focus-visible:outline-primary flex min-w-0 items-center gap-4 overflow-hidden rounded-xl border p-3 text-sm font-medium"
          >
            <img
              src={`/imgs/christmas-prompts/${item.id}.webp`}
              alt=""
              width={64}
              height={64}
              className="size-16 shrink-0 rounded-lg object-cover"
              loading="lazy"
            />
            {item.category}
            <ArrowUpRight
              className="ml-auto size-4 shrink-0"
              aria-hidden="true"
            />
          </a>
        ))}
      </nav>
      <p role="status" className="sr-only">
        {notice}
      </p>
      <div className="space-y-12 sm:space-y-16">
        {christmasGallery.map((item, index) => (
          <article
            key={item.id}
            id={item.id}
            className="border-border grid scroll-mt-24 gap-6 border-t pt-8 md:grid-cols-2 md:gap-10"
          >
            <figure className="min-w-0">
              <div className="bg-muted overflow-hidden rounded-2xl">
                <img
                  src={`/imgs/christmas-prompts/${item.id}.webp`}
                  alt={item.alt}
                  width={item.width}
                  height={item.height}
                  loading={index === 0 ? 'eager' : 'lazy'}
                  fetchPriority={index === 0 ? 'high' : 'auto'}
                  className="max-h-[540px] w-full object-contain"
                />
              </div>
              <figcaption className="text-muted-foreground mt-3 text-xs leading-5">
                Published example: {item.model}.{' '}
                <a
                  href={item.source}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4"
                >
                  {item.author}
                </a>
                .{' '}
                <a
                  href="https://creativecommons.org/licenses/by/4.0/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4"
                >
                  CC BY 4.0
                </a>
                . Image resized/compressed; prompt adapted.
              </figcaption>
            </figure>
            <div className="min-w-0 self-center">
              <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                {item.title}
              </h2>
              <p className="text-muted-foreground mt-4 leading-7">{item.tip}</p>
              <dl className="mt-5 grid grid-cols-2 gap-4 border-y py-4 text-sm">
                <div>
                  <dt className="text-muted-foreground">Starting point</dt>
                  <dd className="mt-1 font-medium">
                    {item.mode === 'edit'
                      ? 'Your own product photo'
                      : 'A written description'}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Make it yours</dt>
                  <dd className="mt-1 font-medium">
                    {item.id === 'product'
                      ? 'Product, palette & props'
                      : item.id === 'cocoa'
                        ? 'Subject, setting & light'
                        : 'Gift, room & greeting'}
                  </dd>
                </div>
              </dl>
              <details
                open
                className="bg-muted/40 mt-5 rounded-xl border p-4 sm:p-5"
              >
                <summary className="cursor-pointer font-medium">
                  Adapted prompt
                </summary>
                <p className="mt-3 text-sm leading-7 select-text">
                  {item.prompt}
                </p>
              </details>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  href={christmasGalleryHref(item)}
                  className="bg-primary text-primary-foreground inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 font-semibold"
                >
                  Use prompt <ArrowUpRight size={18} />
                </Link>
                <button
                  type="button"
                  onClick={() => copy(item.id, item.prompt)}
                  className="border-border hover:bg-muted inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border px-5 font-medium"
                >
                  {copied === item.id ? (
                    <Check size={17} />
                  ) : (
                    <Copy size={17} />
                  )}
                  {copied === item.id ? 'Copied' : 'Copy prompt'}
                </button>
              </div>
              <p className="text-muted-foreground mt-3 text-xs leading-5">
                {item.mode === 'edit'
                  ? 'Upload your own product photo in the generator. '
                  : ''}
                Review the prompt and credit quote before generating.
              </p>
            </div>
          </article>
        ))}
      </div>
      <section className="mt-12 grid gap-5 rounded-2xl border p-6 sm:grid-cols-[1fr_auto] sm:items-center sm:p-8">
        <div>
          <h2 className="text-xl font-semibold">
            Finish the image for sharing
          </h2>
          <p className="text-muted-foreground mt-2 max-w-2xl text-sm leading-7">
            Once you have a result, make a card collage or reduce the file size
            locally. These tools do not use generation credits.
          </p>
        </div>
        <div className="flex flex-wrap gap-4 text-sm font-medium">
          <Link
            href="/photo-collage-maker"
            className="text-primary inline-flex min-h-11 items-center underline underline-offset-4"
          >
            Make a collage
          </Link>
          <Link
            href="/image-compressor"
            className="text-primary inline-flex min-h-11 items-center underline underline-offset-4"
          >
            Compress an image
          </Link>
        </div>
      </section>
      <section className="border-border mt-14 border-t py-10">
        <h2 className="text-2xl font-semibold">
          Make a Christmas photo that feels like yours
        </h2>
        <div className="mt-5 grid gap-6 md:grid-cols-3">
          <div>
            <h3 className="font-semibold">Choose one clear subject</h3>
            <p className="text-muted-foreground mt-2 leading-7">
              Start with a person, pet or product. Describe the setting and
              light instead of stacking unrelated style words.
            </p>
          </div>
          <div>
            <h3 className="font-semibold">Give the image a purpose</h3>
            <p className="text-muted-foreground mt-2 leading-7">
              Use a portrait crop for a social post or leave clear space for a
              card greeting. Check small text and faces before sharing.
            </p>
          </div>
          <div>
            <h3 className="font-semibold">Edit one thing at a time</h3>
            <p className="text-muted-foreground mt-2 leading-7">
              Change the background, outfit or lighting separately. For a
              reference edit, explain which details must stay unchanged.
            </p>
          </div>
        </div>
        <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3">
          <Link
            href="/ai-christmas-photo-generator#christmas-templates"
            className="text-primary inline-flex min-h-11 items-center underline underline-offset-4"
          >
            Try 12 Christmas portrait, pet and card templates
          </Link>
          <Link
            href="/prompts"
            className="text-primary inline-flex min-h-11 items-center underline underline-offset-4"
          >
            Browse all AI image prompts
          </Link>
        </div>
      </section>
    </main>
  );
}
