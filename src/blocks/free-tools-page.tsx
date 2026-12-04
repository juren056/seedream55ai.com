import '@/styles/interior-studios.css';

import {
  ArrowRight,
  Circle,
  Combine,
  FileDown,
  FileImage,
  GalleryHorizontalEnd,
  Grid2X2,
  Layers,
  Minimize2,
  Palette,
  Pipette,
  ScanLine,
  Scissors,
  ShieldCheck,
  Sticker,
} from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import { trackFunnelEvent } from '@/lib/analytics-events';
import type { FreeToolId } from '@/lib/free-image-tools';
import { seoHead } from '@/lib/seo';
import { getLocale } from '@/paraglide/runtime.js';
import { Footer } from '@/blocks/footer';
import { freeToolEntries, freeToolsCopy } from '@/blocks/free-tools-copy';
import { Header } from '@/blocks/header';
import { PageBreadcrumbs } from '@/blocks/page-breadcrumbs';
import { FreeImageWorkspace } from '@/components/free-image-workspace';

import '@/styles/free-tools.css';

const icons = [
  Combine,
  Minimize2,
  FileDown,
  GalleryHorizontalEnd,
  Grid2X2,
  Layers,
  Scissors,
  ScanLine,
  Pipette,
  Palette,
  Sticker,
  FileImage,
  Circle,
];
const toolGroups: FreeToolId[][] = [
  [
    'image-compressor',
    'compress-image-to-100kb',
    'image-converter',
    'webp-to-jpg',
  ],
  ['image-combiner', 'photo-collage-maker', 'image-overlay', 'image-splitter'],
  [
    'image-color-picker',
    'color-palette-from-image',
    'add-outline-to-image',
    'sticker-maker',
    'circle-crop-image',
  ],
];
export function FreeToolsPage({ id }: { id: 'free-tools' | FreeToolId }) {
  const copy = freeToolsCopy(),
    entries = freeToolEntries(),
    entry = entries.find((e) => e.id === id),
    title = entry?.title || copy.title;
  const groupNames = [copy.exportGroup, copy.composeGroup, copy.colorGroup];
  const relatedIds = toolGroups.find((group) =>
    group.includes(id as FreeToolId)
  );
  return (
    <div className="bg-background text-foreground min-h-screen">
      <Header />
      <main className="interior-studio studio-tools mx-auto w-full max-w-7xl px-4 py-7 sm:px-6 sm:py-10">
        <PageBreadcrumbs
          current={title}
          parents={
            entry ? [{ href: '/free-tools', label: copy.title }] : undefined
          }
        />
        <header className="mt-7 mb-8 max-w-3xl">
          <h1 className="text-3xl leading-tight font-semibold tracking-tight sm:text-5xl">
            {title}
          </h1>
          <p className="text-muted-foreground mt-4 text-base leading-relaxed sm:text-lg">
            {entry?.description || copy.description}
          </p>
          <p className="text-muted-foreground mt-4 flex items-center gap-2 text-sm">
            <ShieldCheck
              className="text-primary size-4 shrink-0"
              aria-hidden="true"
            />
            {copy.privacy}
          </p>
        </header>
        {entry ? (
          <FreeImageWorkspace
            key={id}
            id={entry.id}
            copy={copy}
            note={entry.note}
          />
        ) : null}
        {entry && (
          <section
            className="mt-12 grid gap-7 border-t pt-8 lg:grid-cols-[0.65fr_1.35fr]"
            aria-labelledby="tool-guide"
          >
            <h2
              id="tool-guide"
              className="text-2xl font-semibold tracking-tight"
            >
              {copy.guide}
            </h2>
            <div className="grid gap-7 sm:grid-cols-2">
              <div>
                <h3 className="font-semibold">{copy.approach}</h3>
                <p className="text-muted-foreground mt-3 text-sm leading-7">
                  {entry.approach}
                </p>
              </div>
              <div>
                <h3 className="font-semibold">{copy.review}</h3>
                <p className="text-muted-foreground mt-3 text-sm leading-7">
                  {entry.review}
                </p>
              </div>
            </div>
          </section>
        )}
        {!entry && (
          <nav aria-label={copy.browse} className="mb-9 flex flex-wrap gap-3">
            {groupNames.map((name, i) => (
              <a
                key={name}
                href={`#tool-group-${i}`}
                className="hover:bg-muted focus-visible:outline-primary inline-flex min-h-11 items-center gap-3 rounded-lg border px-4 text-sm font-medium"
              >
                {name}
                <span className="text-muted-foreground tabular-nums">
                  {toolGroups[i].length}
                </span>
              </a>
            ))}
          </nav>
        )}
        {(entry ? [relatedIds || []] : toolGroups).map((group, groupIndex) => (
          <section
            key={groupIndex}
            id={`tool-group-${groupIndex}`}
            className="mt-10 scroll-mt-24"
            aria-label={entry ? copy.related : groupNames[groupIndex]}
          >
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b pb-4">
              <h2 className="text-xl font-semibold">
                {entry ? copy.related : groupNames[groupIndex]}
              </h2>
              {entry && (
                <Link
                  href="/free-tools"
                  className="text-primary inline-flex min-h-11 items-center gap-2 text-sm"
                >
                  {copy.more}
                  <ArrowRight className="size-4" />
                </Link>
              )}
            </div>
            <div className="grid gap-x-8 gap-y-2 sm:grid-cols-2 xl:grid-cols-3">
              {entries
                .filter((e) => e.id !== id && group.includes(e.id))
                .map((e) => {
                  const Icon = icons[entries.indexOf(e)];
                  return (
                    <Link
                      key={e.id}
                      href={`/${e.id}`}
                      className="ft-tile group hover:bg-muted/40 focus-visible:outline-primary relative flex flex-col rounded-xl px-4 py-5 transition-colors focus-visible:outline-2"
                    >
                      <div className="mb-4 flex items-center justify-between">
                        <Icon
                          className="text-primary size-7"
                          aria-hidden="true"
                        />
                        <span className="text-primary bg-primary/10 rounded-full px-2.5 py-1 text-xs font-semibold">
                          {copy.badge}
                        </span>
                      </div>
                      <h3 className="text-base leading-snug font-semibold">
                        {e.title}
                      </h3>
                      <p className="text-muted-foreground mt-3 flex-1 text-sm leading-relaxed">
                        {e.description}
                      </p>
                      <ArrowRight
                        className="text-primary mt-4 size-4"
                        aria-hidden="true"
                      />
                    </Link>
                  );
                })}
            </div>
          </section>
        ))}
        <section className="mt-12 max-w-3xl">
          <h2 className="mb-5 text-2xl font-semibold">{copy.faq}</h2>
          {[
            [copy.q1, copy.a1],
            [copy.q2, copy.a2],
            [copy.q3, copy.a3],
          ].map(([q, a]) => (
            <details key={q} className="border-b py-4">
              <summary className="min-h-10 cursor-pointer font-medium">
                {q}
              </summary>
              <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                {a}
              </p>
            </details>
          ))}
        </section>
        <aside className="mt-12 flex flex-wrap items-center justify-between gap-5 rounded-xl border p-6">
          <div>
            <h2 className="font-semibold">{copy.ai}</h2>
            <p className="text-muted-foreground mt-2 text-sm">{copy.aiNote}</p>
          </div>
          <Link
            href="/tools"
            onClick={() => trackFunnelEvent('free_tool_to_ai', { tool: id })}
            className="text-primary flex min-h-11 items-center gap-2 font-semibold"
          >
            {copy.aiLink}
            <ArrowRight className="size-4" />
          </Link>
        </aside>
      </main>
      <Footer />
    </div>
  );
}
export function freeToolRouteOptions(id: 'free-tools' | FreeToolId) {
  return {
    loader: () => {
      const copy = freeToolsCopy(),
        entry = freeToolEntries().find((e) => e.id === id);
      return {
        locale: getLocale(),
        title: entry?.title || copy.title,
        description: entry?.description || copy.description,
      };
    },
    head: ({
      loaderData,
    }: {
      loaderData?: { locale: string; title: string; description: string };
    }) =>
      loaderData
        ? seoHead({ ...loaderData, path: `/${id}`, type: 'website' })
        : {},
    component: () => <FreeToolsPage id={id} />,
  };
}
