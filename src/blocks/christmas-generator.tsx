import '@/styles/christmas-studio.css';
import '@/styles/interior-studios.css';

import { useState } from 'react';
import { ArrowDown, ArrowRight, Check, Copy } from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import {
  CHRISTMAS_CATEGORY_HEADINGS,
  CHRISTMAS_PATH,
  CHRISTMAS_TEMPLATE_GUIDANCE,
  CHRISTMAS_TEMPLATES,
  christmasSelection,
  type ChristmasTemplate,
} from '@/config/christmas-templates';
import { trackFunnelEvent } from '@/lib/analytics-events';
import { prepareBananaGenerator } from '@/lib/banana-generator-navigation';
import { getNanoGeneratorContent } from '@/blocks/nano-site-content';
import { PageBreadcrumbs } from '@/blocks/page-breadcrumbs';
import { BananaGenerator } from '@/components/banana-generator';

const categories = [
  'All',
  'Portraits',
  'Pets',
  'Together',
  'Cards',
  'Stickers',
  'Products',
];
export function ChristmasGenerator() {
  const [category, setCategory] =
    useState<keyof typeof CHRISTMAS_CATEGORY_HEADINGS>('All');
  const [copied, setCopied] = useState('');
  const [notice, setNotice] = useState('');
  const content = getNanoGeneratorContent('en');
  function useTemplate(template: ChristmasTemplate) {
    try {
      sessionStorage.setItem('seedream:christmas-template', template.id);
    } catch {
      /* Selection works without analytics storage. */
    }
    prepareBananaGenerator(christmasSelection(template));
    trackFunnelEvent('seasonal_template_selected', {
      template_id: template.id,
      category: template.category,
      model: 'seedream-5.5',
    });
    setNotice(
      template.photo
        ? `${template.title}: upload your photo in the generator, then review the credit quote.`
        : `${template.title}: your prompt is ready. Review the credit quote before generating.`
    );
  }
  async function copy(template: ChristmasTemplate) {
    try {
      await navigator.clipboard.writeText(template.prompt);
      setCopied(template.id);
      setNotice(`Copied: ${template.title}.`);
      trackFunnelEvent('prompt_copy', {
        template_id: template.id,
        source: 'christmas_templates',
      });
    } catch {
      setNotice(
        'Copy is unavailable in this browser. Open the prompt below to select and copy it.'
      );
    }
  }
  return (
    <main className="christmas-studio mx-auto w-full max-w-7xl min-w-0 px-5 py-6 sm:px-8 sm:py-8">
      <PageBreadcrumbs
        current="AI Christmas Photo Generator"
        className="mb-5"
      />
      <section className="christmas-studio-hero">
        <div>
          <span className="christmas-studio-badge">
            <i /> Seedream 5.5 <span>· Christmas Studio</span>
          </span>
          <h1 className="text-3xl leading-[1.12] font-semibold tracking-tight sm:text-4xl">
            AI Christmas Photo Generator
          </h1>
          <p className="text-muted-foreground mt-3 max-w-3xl text-base leading-7">
            Make a festive portrait, dress up your pet, or send a personal card.
            Start with a prompt, add your photo, and create with Seedream 5.5.
          </p>
          <a
            href="#christmas-templates"
            className="text-primary mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-medium underline underline-offset-4"
          >
            Browse 12 templates <ArrowDown size={17} />
          </a>
          <p className="text-muted-foreground text-xs leading-5">
            12 editable prompts · Free to browse and copy · Generation uses
            credits
          </p>
        </div>
      </section>
      <section
        id="tool-generator"
        aria-label="Christmas image workspace"
        className="min-w-0 scroll-mt-24 pb-4"
      >
        <div className="christmas-workspace-label">
          <h2>Your photo. Your holiday.</h2>
          <span>Workspace · Seedream 5.5</span>
        </div>
        <BananaGenerator
          copy={content.copy}
          recipes={[]}
          initialModel="seedream-5.5"
          returnPath={CHRISTMAS_PATH}
        />
      </section>
      <section id="christmas-templates" className="scroll-mt-24 py-10 sm:py-14">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight">
              {CHRISTMAS_CATEGORY_HEADINGS[category]}
            </h2>
          </div>
          <p className="text-muted-foreground max-w-sm text-sm">
            Free Christmas AI image prompts for Seedream 5.5. Copy a prompt or
            load it into the generator above; photo templates need your own
            reference image.
          </p>
        </div>
        <Link
          href="/christmas-ai-prompts"
          className="text-primary mb-5 inline-flex min-h-11 items-center gap-2 text-sm font-medium"
        >
          See image examples before choosing <ArrowRight size={16} />
        </Link>
        <div
          className="mb-6 flex flex-wrap gap-2 border-b pb-5"
          aria-label="Template categories"
        >
          {categories.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={category === item}
              onClick={() =>
                setCategory(item as keyof typeof CHRISTMAS_CATEGORY_HEADINGS)
              }
              className={`min-h-11 rounded-full border px-4 text-sm transition ${category === item ? 'border-emerald-300 bg-emerald-300 text-emerald-950' : 'border-border bg-card hover:border-emerald-300'}`}
            >
              {item}
            </button>
          ))}
        </div>
        <p className="text-muted-foreground mb-5 text-sm" role="status">
          {
            CHRISTMAS_TEMPLATES.filter(
              (t) => category === 'All' || t.category === category
            ).length
          }{' '}
          templates · Select one to prepare the generator above
        </p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CHRISTMAS_TEMPLATES.filter(
            (t) => category === 'All' || t.category === category
          ).map((template) => (
            <article
              key={template.id}
              className="border-border bg-card flex min-w-0 flex-col rounded-2xl border p-6"
            >
              <figure className="christmas-template-image">
                <img
                  src={`/imgs/christmas-templates/${template.id}.webp`}
                  alt={`Christmas ${template.category.toLowerCase()} style reference: ${template.title}`}
                  width="800"
                  height="800"
                  loading="lazy"
                  decoding="async"
                />
                <figcaption>Style reference</figcaption>
              </figure>
              <div className="text-muted-foreground mb-5 flex justify-between gap-2 text-xs">
                <span className="text-emerald-700 dark:text-emerald-300">
                  {template.category}
                </span>
                <span>
                  {template.photo ? 'Upload a photo' : 'Text to image'} ·{' '}
                  {template.ratio}
                </span>
              </div>
              <h3 className="text-xl font-semibold">{template.title}</h3>
              <p className="text-muted-foreground mt-3 min-h-12 text-sm leading-6">
                {template.hint}
              </p>
              <p className="text-muted-foreground mt-3 border-t pt-3 text-sm leading-6">
                {CHRISTMAS_TEMPLATE_GUIDANCE[template.id][0]}
              </p>
              <details className="my-5 text-sm">
                <summary className="cursor-pointer py-2 underline underline-offset-4">
                  Read the prompt
                </summary>
                <p className="text-muted-foreground mt-3 leading-6">
                  {template.prompt}
                </p>
                <dl className="border-border mt-4 space-y-3 border-t pt-4 text-sm leading-6">
                  <div>
                    <dt className="font-medium">If the result needs work</dt>
                    <dd className="text-muted-foreground">
                      {CHRISTMAS_TEMPLATE_GUIDANCE[template.id][1]}
                    </dd>
                  </div>
                </dl>
              </details>
              <div className="mt-auto flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => useTemplate(template)}
                  className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-300 px-3 text-sm font-semibold text-emerald-950 hover:bg-emerald-200"
                >
                  Use template <ArrowRight size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => void copy(template)}
                  aria-label={`Copy prompt: ${template.title}`}
                  className="border-border min-h-11 min-w-11 rounded-lg border p-3 hover:border-emerald-300"
                >
                  {copied === template.id ? (
                    <Check size={17} />
                  ) : (
                    <Copy size={17} />
                  )}
                </button>
              </div>
            </article>
          ))}
        </div>
        <p
          role="status"
          className="mt-5 text-sm text-emerald-700 dark:text-emerald-300"
        >
          {notice}
        </p>
      </section>
      <figure className="border-border bg-card my-8 grid overflow-hidden rounded-2xl border sm:grid-cols-[240px_1fr]">
        <img
          src="/imgs/model-examples/christmas-vinyl.webp"
          width="1024"
          height="1531"
          alt="Seedream 5.5 example of a Christmas vinyl record display with evergreen branches and snowflakes"
          className="bg-muted mx-auto h-64 w-full object-contain p-4"
          loading="lazy"
        />
        <figcaption className="self-center p-6 text-sm leading-7">
          <span className="font-medium">Seedream 5.5 model example</span>
          <span className="text-muted-foreground mt-1 block">
            A festive object design. The templates are editable starting points;
            they are not exact reproductions of this image.
          </span>
        </figcaption>
      </figure>
      <section className="christmas-practices border-border grid gap-8 border-t py-12 md:grid-cols-3">
        <div>
          <h2 className="text-xl font-semibold">A better starting photo</h2>
          <p className="text-muted-foreground mt-3 leading-7">
            Choose a sharp photo with visible faces or pet markings. For couples
            and families, start with one existing group photo. Check likeness
            and hands before sharing.
          </p>
          <Link
            href="/seedream-5-5-portrait-editor"
            className="text-primary mt-4 inline-block underline"
          >
            Explore portrait editing
          </Link>
        </div>
        <div>
          <h2 className="text-xl font-semibold">Cards that read clearly</h2>
          <p className="text-muted-foreground mt-3 leading-7">
            Keep your greeting short and put the exact words in quotes.
            Proofread the generated lettering. Use the result’s editing controls
            to adjust the background or wording.
          </p>
          <Link
            href="/add-text-to-image"
            className="text-primary mt-4 inline-block underline"
          >
            Add text to an image
          </Link>
        </div>
        <div>
          <h2 className="text-xl font-semibold">Details worth checking</h2>
          <p className="text-muted-foreground mt-3 leading-7">
            Inspect product labels and small details. For stickers, request a
            transparent background and check the downloaded PNG. A white
            background alone does not mean transparency.
          </p>
          <Link
            href="/ai-product-photo-generator"
            className="text-primary mt-4 inline-block underline"
          >
            Explore product photos
          </Link>
          <Link
            href="/image-background-remover"
            className="text-primary mt-3 block underline"
          >
            Remove a sticker background
          </Link>
        </div>
      </section>
      <section className="max-w-3xl pb-10">
        <h2 className="mb-6 text-3xl font-semibold">Before you create</h2>
        {[
          [
            'How do I use these Christmas AI prompts?',
            'Open a prompt, copy it and replace the details you want to change. Use template prepares the prompt, aspect ratio and Seedream 5.5 in the generator without starting a task. For photo edits, upload your own reference before generating.',
          ],
          [
            'Can I use these prompts with another image model?',
            'You can adapt the plain-language descriptions to another image model, but reference-image support, settings and results differ. These templates are prepared for Seedream 5.5; they are not tested equivalents for every model.',
          ],
          [
            'Is this Christmas photo generator free?',
            'Browsing templates and copying prompts is free. Generating or editing an image uses account credits. The generator shows the current quote before you submit; it is not unlimited free generation.',
          ],
          [
            'Can I make a Christmas profile picture or pet photo?',
            'Yes. Choose a portrait or pet template, upload a clear photo and review the prepared prompt. The output can vary, so check faces and markings before using it.',
          ],
          [
            'Can I make a family Christmas card?',
            'Use the family or photo-card template with an existing group photo. Avoid overlapping or hidden faces, and check every person and the spelling of the greeting in the output.',
          ],
          [
            'What happens if generation fails?',
            'Check the task’s status and message in your generation history. Failed tasks follow the site’s credit return rules. If a request was blocked, revise the content before retrying; buying credits does not change the content rules.',
          ],
        ].map(([q, a]) => (
          <details key={q} className="border-border border-b py-4">
            <summary className="cursor-pointer py-2 font-medium">{q}</summary>
            <p className="text-muted-foreground mt-3 leading-7">{a}</p>
          </details>
        ))}
        <p className="text-muted-foreground mt-6 text-sm">
          See{' '}
          <Link href="/free" className="text-primary underline">
            free access and credits
          </Link>
          ,{' '}
          <Link href="/pricing" className="text-primary underline">
            current plans
          </Link>
          , or{' '}
          <Link href="/prompts" className="text-primary underline">
            more image prompts
          </Link>
          .
        </p>
      </section>
    </main>
  );
}
