import { Link } from '@/core/i18n/navigation';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';

export function PromptDiscoveryGuide({ after = false }: { after?: boolean }) {
  if (after)
    return (
      <section
        className="border-border my-10 border-y py-8"
        aria-labelledby="adapt-image-prompts"
      >
        <h2 id="adapt-image-prompts" className="text-2xl font-semibold">
          {m['prompt_discovery.adapt_title']()}
        </h2>
        <div className="mt-5 grid gap-6 md:grid-cols-3">
          {[
            [
              m['prompt_discovery.subject_title'](),
              m['prompt_discovery.subject_body'](),
            ],
            [
              m['prompt_discovery.layout_title'](),
              m['prompt_discovery.layout_body'](),
            ],
            [
              m['prompt_discovery.check_title'](),
              m['prompt_discovery.check_body'](),
            ],
          ].map(([title, body]) => (
            <div key={title}>
              <h3 className="font-semibold">{title}</h3>
              <p className="text-muted-foreground mt-2 max-w-prose text-sm leading-6">
                {body}
              </p>
            </div>
          ))}
        </div>
        <p className="text-muted-foreground mt-6 text-sm leading-6">
          {m['prompt_discovery.free_note']()}{' '}
          <Link
            href="/free"
            className="text-primary underline underline-offset-4"
          >
            {m['prompt_discovery.credits']()}
          </Link>
        </p>
      </section>
    );
  return (
    <section className="mb-8" aria-labelledby="image-prompt-topics">
      <h2 id="image-prompt-topics" className="text-lg font-semibold">
        {m['prompt_discovery.topics_title']()}
      </h2>
      <nav
        className="mt-3 flex flex-wrap gap-2"
        aria-labelledby="image-prompt-topics"
      >
        {[
          ['/prompts/photography', m['prompt_discovery.portraits']()],
          ['/prompts/product', m['prompt_discovery.products']()],
          ['/prompts/poster', m['prompt_discovery.posters']()],
          ['/prompts/multi-round-editing', m['prompt_discovery.edits']()],
          ['/prompts/transparent-assets', m['prompt_discovery.stickers']()],
        ].map(([href, label]) => (
          <Link
            key={href}
            href={href}
            className="border-border hover:border-primary focus-visible:outline-primary inline-flex min-h-11 items-center rounded-full border px-4 text-sm"
          >
            {label}
          </Link>
        ))}
      </nav>
      {getLocale() === 'en' && (
        <Link
          href="/christmas-ai-prompts"
          className="border-border bg-muted/40 mt-4 flex min-h-14 flex-wrap items-center justify-between gap-2 rounded-xl border px-5 py-3"
        >
          <span className="font-medium">Christmas AI prompts</span>
          <span className="text-muted-foreground text-sm">
            Image examples and free prompts to adapt →
          </span>
        </Link>
      )}
    </section>
  );
}
