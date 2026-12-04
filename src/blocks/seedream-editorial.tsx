import { Link } from '@/core/i18n/navigation';
import { contentLocale as resolveContentLocale } from '@/config/locale/content';
import { spanishPageLinks } from '@/config/locale/spanish-pages';
import { SEEDREAM_SOURCES } from '@/config/seedream-family';
import guides from '@/config/seedream-guides.json';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';

/** Current brand guidance, separate from archived named-model test evidence. */
export function SeedreamEditorial({ pricing = false }: { pricing?: boolean }) {
  const locale = resolveContentLocale(getLocale());
  return (
    <section
      className="mx-auto my-12 max-w-5xl space-y-6 px-4 leading-8"
      data-seedream-editorial
    >
      <h2 className="text-2xl font-semibold">
        {pricing
          ? m['seo_editorial.evidence_title']()
          : m['seo_editorial.home_title']()}
      </h2>
      <p>
        {pricing
          ? m['seo_editorial.pricing_body']()
          : m['seo_editorial.home_body']()}
      </p>
      <nav
        aria-label={m['seo_editorial.links_title']()}
        className="grid gap-3 sm:grid-cols-2"
      >
        {getLocale() === 'es'
          ? spanishPageLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-primary inline-flex min-h-11 items-center underline underline-offset-4"
              >
                {item.label}
              </Link>
            ))
          : guides.map((guide) => (
              <Link
                key={guide.slug}
                href={`/blog/${guide.slug}`}
                className="text-primary inline-flex min-h-11 items-center underline underline-offset-4"
              >
                {guide[locale].title}
              </Link>
            ))}
      </nav>
      <p className="text-muted-foreground text-sm">
        {SEEDREAM_SOURCES.map((source, i) => (
          <span key={source.href}>
            {i > 0 && ' · '}
            <a href={source.href} className="underline underline-offset-4">
              {source.label}
            </a>
          </span>
        ))}
      </p>
    </section>
  );
}
