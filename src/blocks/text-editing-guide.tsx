import { Link } from '@/core/i18n/navigation';
import { TARGET_IMAGE_MODEL_ID } from '@/config/brand';
import cases from '@/config/text-editing-cases.json';
import { trackFunnelEvent } from '@/lib/analytics-events';
import { prepareBananaGenerator } from '@/lib/banana-generator-navigation';
import { publicRecipeHref } from '@/lib/generator-entry';
import { m } from '@/paraglide/messages.js';

const ownImageHref = () =>
  `/?mode=edit&model=${TARGET_IMAGE_MODEL_ID}&resolution=1K&prompt=${encodeURIComponent(cases[0].prompt)}#tool-generator`;

function useTextEditingCopy() {
  return {
    sale: {
      title: m['text_edit.sale_title'](),
      note: m['text_edit.sale_note'](),
    },
    bilingual: {
      title: m['text_edit.bilingual_title'](),
      note: m['text_edit.bilingual_note'](),
    },
    packaging: {
      title: m['text_edit.packaging_title'](),
      note: m['text_edit.packaging_note'](),
    },
    complex: {
      title: m['text_edit.complex_title'](),
      note: m['text_edit.complex_note'](),
    },
  };
}

export function TextEditingEntry() {
  return (
    <section
      data-content-update="text-editing-entry"
      className="banana-container my-12"
    >
      <div className="border-border bg-card grid overflow-hidden rounded-2xl border md:grid-cols-2">
        <div
          className="grid grid-cols-2 gap-px"
          aria-label={m['text_edit.comparison']()}
        >
          {[cases[0].input, cases[0].output].map((src, i) => (
            <figure key={src} className="min-w-0">
              <img
                src={src}
                alt={
                  i === 0
                    ? m['text_edit.sale_before_alt']()
                    : m['text_edit.sale_after_alt']()
                }
                width={960}
                height={640}
                loading="lazy"
                decoding="async"
                className="aspect-[3/2] h-auto w-full object-cover"
              />
              <figcaption className="text-muted-foreground px-4 py-2 text-xs">
                {i === 0 ? m['text_edit.before']() : m['text_edit.after']()}
              </figcaption>
            </figure>
          ))}
        </div>
        <div className="flex flex-col justify-center gap-4 p-6 sm:p-8">
          <h2 className="text-2xl font-semibold">
            {m['text_edit.entry_title']()}
          </h2>
          <p className="text-muted-foreground leading-7">
            {m['text_edit.entry_body']()}
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href={ownImageHref()}
              className="banana-button"
              onClick={(event) => {
                trackFunnelEvent('lab_to_generator', {
                  source: 'text-editing-home',
                  case_id: 'own-image',
                });
                if (
                  event.metaKey ||
                  event.ctrlKey ||
                  event.shiftKey ||
                  event.altKey
                )
                  return;
                event.preventDefault();
                prepareBananaGenerator({
                  model: TARGET_IMAGE_MODEL_ID,
                  mode: 'edit',
                  prompt: cases[0].prompt,
                  aspectRatio: 'auto_1K',
                  resolution: '1K',
                  imageUrls: [],
                  outputCount: 1,
                  focus: 'prompt',
                });
              }}
            >
              {m['text_edit.upload']()}
            </Link>
            <Link
              href="/blog/readable-text-in-ai-images#text-editing-guide"
              className="inline-flex min-h-11 items-center underline underline-offset-4"
            >
              {m['text_edit.view_cases']()}
            </Link>
          </div>
          <p className="text-muted-foreground text-xs">
            {m['text_edit.entry_note']()}
          </p>
        </div>
      </div>
    </section>
  );
}

export function TextEditingGuide() {
  const copy = useTextEditingCopy();
  return (
    <section
      id="text-editing-guide"
      data-content-update="text-editing-workflow"
      className="mx-auto max-w-5xl scroll-mt-24 space-y-10"
    >
      <header className="max-w-3xl space-y-4">
        <h2 className="text-2xl font-semibold sm:text-3xl">
          {m['text_edit.guide_title']()}
        </h2>
        <p className="text-muted-foreground leading-8">
          {m['text_edit.answer']()}
        </p>
      </header>
      <div className="grid gap-5 sm:grid-cols-3">
        {[
          [m['text_edit.ocr_title'](), m['text_edit.ocr_body']()],
          [m['text_edit.edit_title'](), m['text_edit.edit_body']()],
          [m['text_edit.layer_title'](), m['text_edit.layer_body']()],
        ].map(([title, body]) => (
          <div key={title} className="border-border rounded-xl border p-5">
            <h3 className="font-semibold">{title}</h3>
            <p className="text-muted-foreground mt-3 text-sm leading-7">
              {body}
            </p>
          </div>
        ))}
      </div>
      <div className="max-w-3xl space-y-4">
        <h3 className="text-xl font-semibold">
          {m['text_edit.steps_title']()}
        </h3>
        <ol className="list-decimal space-y-3 pl-6 leading-8">
          {[
            m['text_edit.step_1'](),
            m['text_edit.step_2'](),
            m['text_edit.step_3'](),
            m['text_edit.step_4'](),
          ].map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p className="text-muted-foreground text-sm leading-7">
          {m['text_edit.method']()}
        </p>
        <a
          href="/evidence/text-editing-20261029.json"
          className="inline-flex min-h-11 items-center text-sm underline underline-offset-4"
        >
          {m['text_edit.records']()}
        </a>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {cases.map((item) => (
          <article
            key={item.id}
            id={`text-case-${item.id}`}
            className="border-border overflow-hidden rounded-2xl border"
          >
            <div className="bg-border grid grid-cols-2 gap-px">
              {[item.input, item.output].map((src, i) => (
                <figure key={src} className="bg-card min-w-0">
                  <a
                    href={src}
                    className="block"
                    aria-label={`${copy[item.id as keyof typeof copy].title} · ${i === 0 ? m['text_edit.before']() : m['text_edit.after']()}`}
                  >
                    <img
                      src={src}
                      alt={`${copy[item.id as keyof typeof copy].title} · ${i === 0 ? m['text_edit.before']() : m['text_edit.after']()}`}
                      width={960}
                      height={640}
                      loading="lazy"
                      decoding="async"
                      className="aspect-[3/2] h-auto w-full object-contain"
                    />
                  </a>
                  <figcaption className="px-4 py-2 text-xs">
                    {i === 0 ? m['text_edit.before']() : m['text_edit.after']()}
                  </figcaption>
                </figure>
              ))}
            </div>
            <div className="space-y-4 p-5 sm:p-6">
              <h3 className="text-xl font-semibold">
                {copy[item.id as keyof typeof copy].title}
              </h3>
              <p className="text-muted-foreground text-sm leading-7">
                {copy[item.id as keyof typeof copy].note}
              </p>
              <p className="text-muted-foreground text-xs">
                {m['text_edit.record']({ date: item.date })}
              </p>
              <a
                href={item.output.replace('-output.webp', '-output.png')}
                className="inline-flex min-h-10 items-center text-sm underline underline-offset-4"
              >
                {m['text_edit.original_output']()}
              </a>
              <details>
                <summary className="cursor-pointer py-2 text-sm underline underline-offset-4">
                  {m['text_edit.prompt']()}
                </summary>
                <pre className="bg-muted mt-2 rounded-lg p-4 text-xs leading-6 break-words whitespace-pre-wrap">
                  {item.prompt}
                </pre>
              </details>
              <Link
                href={publicRecipeHref(`text-edit-${item.id}`)}
                className="banana-button"
                onClick={() =>
                  trackFunnelEvent('lab_to_generator', {
                    source: 'text-editing-guide',
                    case_id: item.id,
                  })
                }
              >
                {m['text_edit.try_case']()}
              </Link>
            </div>
          </article>
        ))}
      </div>
      <div className="max-w-3xl space-y-4">
        <h3 className="text-xl font-semibold">
          {m['text_edit.limits_title']()}
        </h3>
        <p className="text-muted-foreground leading-8">
          {m['text_edit.limits']()}
        </p>
        <h3 className="text-xl font-semibold">{m['text_edit.faq_title']()}</h3>
        {[
          [m['text_edit.faq_1_q'](), m['text_edit.faq_1_a']()],
          [m['text_edit.faq_2_q'](), m['text_edit.faq_2_a']()],
          [m['text_edit.faq_3_q'](), m['text_edit.faq_3_a']()],
        ].map(([q, a]) => (
          <details key={q} className="border-border border-b">
            <summary className="cursor-pointer py-4 font-medium">{q}</summary>
            <p className="text-muted-foreground pb-4 leading-7">{a}</p>
          </details>
        ))}
        <nav
          className="flex flex-wrap gap-5 text-sm underline underline-offset-4"
          aria-label={m['text_edit.next']()}
        >
          <Link href="/add-text-to-image">{m['text_edit.text_tool']()}</Link>
          <Link href="/image-layers-editor">
            {m['text_edit.layers_tool']()}
          </Link>
          <Link href="/blog/seedream-bilingual-poster-guide">
            {m['text_edit.poster_guide']()}
          </Link>
        </nav>
      </div>
    </section>
  );
}

export function TextEditingToolNotes({ layers = false }: { layers?: boolean }) {
  return (
    <section
      data-content-update="text-editing-tool-notes"
      className="banana-container border-border my-12 max-w-3xl space-y-4 rounded-xl border p-6 leading-8"
    >
      <h2 className="text-xl font-semibold">
        {layers
          ? m['text_edit.tool_layers_title']()
          : m['text_edit.tool_text_title']()}
      </h2>
      <p className="text-muted-foreground">
        {layers
          ? m['text_edit.tool_layers_body']()
          : m['text_edit.tool_text_body']()}
      </p>
      <Link
        href="/blog/readable-text-in-ai-images#text-editing-guide"
        className="inline-flex min-h-11 items-center underline underline-offset-4"
      >
        {m['text_edit.view_cases']()}
      </Link>
    </section>
  );
}
