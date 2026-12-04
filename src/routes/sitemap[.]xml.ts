import { createFileRoute } from '@tanstack/react-router';

import { envConfigs } from '@/config';
import { GPT_IMAGE_OPPORTUNITIES } from '@/config/gpt-image-opportunities';
import { HOMEPAGE_SCENARIOS, scenarioImage } from '@/config/homepage-scenarios';
import { NANO_SITE_PAGES, NANO_SITE_REVIEW_DATE } from '@/config/nano-site';
import {
  PUBLIC_MODEL_PAGES,
  PUBLIC_TOOL_PAGES,
} from '@/config/public-creative';
import { isSearchExcludedPath } from '@/config/search-indexing';
import { launchRoutes, seedreamReleaseDate } from '@/config/seedream-launch';
import { sitemapLastModified } from '@/config/sitemap-updates';
import { FREE_TOOL_IDS } from '@/lib/free-image-tools';
import {
  INDEXABLE_LOCALES,
  publishedIndexableLocales,
  seoLanguageTag,
} from '@/lib/seo';
import { baseLocale, locales, localizeUrl } from '@/paraglide/runtime.js';
import { getLocalPosts, mergePosts } from '@/content/posts';

const SITE_LAST_UPDATED = '2026-10-06';

const STATIC_PATHS: Array<
  Pick<
    Entry,
    | 'path'
    | 'lastModified'
    | 'changeFrequency'
    | 'priority'
    | 'indexableLocales'
  >
> = [
  ...['free-tools', ...FREE_TOOL_IDS].map((id) => ({
    path: `/${id}`,
    lastModified: '2026-12-03',
    changeFrequency: 'monthly',
    priority: 0.7,
    indexableLocales: INDEXABLE_LOCALES,
  })),
  {
    path: '/christmas-ai-prompts',
    lastModified: '2026-12-03',
    changeFrequency: 'monthly',
    priority: 0.7,
    indexableLocales: ['en'],
  },
  {
    path: '/ai-christmas-photo-generator',
    lastModified: '2026-12-03',
    changeFrequency: 'monthly',
    priority: 0.7,
    indexableLocales: ['en'],
  },
  ...launchRoutes.map(({ path, locales: indexableLocales }) => ({
    path,
    indexableLocales,
    lastModified: seedreamReleaseDate,
    changeFrequency: 'weekly',
    priority: 0.8,
  })),
  {
    path: '',
    lastModified: '2026-10-10',
    changeFrequency: 'weekly',
    priority: 1,
  },
  {
    path: '/pricing',
    lastModified: NANO_SITE_REVIEW_DATE,
    changeFrequency: 'weekly',
    priority: 0.9,
  },
  {
    path: '/prompts',
    lastModified: NANO_SITE_REVIEW_DATE,
    changeFrequency: 'weekly',
    priority: 0.95,
  },
  ...[
    'poster',
    'product',
    'typography',
    'infographic',
    'ecommerce',
    'ui',
    'illustration',
    'photography',
    'chinese',
  ].map((category) => ({
    path: `/prompts/${category}`,
    lastModified: SITE_LAST_UPDATED,
    changeFrequency: 'monthly',
    priority: 0.75,
    indexableLocales: INDEXABLE_LOCALES,
  })),
  {
    path: '/tools',
    lastModified: SITE_LAST_UPDATED,
    changeFrequency: 'weekly',
    priority: 0.9,
  },
  {
    path: '/models',
    lastModified: SITE_LAST_UPDATED,
    changeFrequency: 'weekly',
    priority: 0.9,
  },
  // The homepage already has its own bilingual entry. A model using `/` must
  // not create a second English root or override its Chinese alternate.
  ...PUBLIC_MODEL_PAGES.filter((model) => model.path !== '/').map((model) => ({
    path: model.path,
    lastModified:
      model.id === 'nano-banana-pro'
        ? NANO_SITE_REVIEW_DATE
        : (model.dateModified ?? SITE_LAST_UPDATED),
    changeFrequency: 'weekly',
    priority: 0.9,
    indexableLocales: model.availability ? ['en'] : INDEXABLE_LOCALES,
  })),
  ...Object.values(GPT_IMAGE_OPPORTUNITIES).map((page) => ({
    path: page.path,
    lastModified: '2026-09-29',
    changeFrequency: 'weekly',
    priority: 0.9,
    indexableLocales: INDEXABLE_LOCALES,
  })),
  ...PUBLIC_TOOL_PAGES.filter(
    (tool) => tool.path !== '/image-background-remover'
  ).map((tool) => ({
    path: tool.path,
    lastModified: SITE_LAST_UPDATED,
    changeFrequency: 'weekly',
    priority: 0.85,
    indexableLocales: INDEXABLE_LOCALES,
  })),
  {
    path: '/shirt-mockup-generator',
    lastModified: SITE_LAST_UPDATED,
    changeFrequency: 'weekly',
    priority: 0.85,
  },
  {
    path: '/pixel-art-generator',
    lastModified: SITE_LAST_UPDATED,
    changeFrequency: 'weekly',
    priority: 0.85,
  },
  {
    path: '/ai-poster-generator',
    lastModified: SITE_LAST_UPDATED,
    changeFrequency: 'weekly',
    priority: 0.9,
  },
  {
    path: '/ai-product-photo-generator',
    lastModified: SITE_LAST_UPDATED,
    changeFrequency: 'weekly',
    priority: 0.9,
  },
  {
    path: '/ai-youtube-thumbnail-generator',
    lastModified: SITE_LAST_UPDATED,
    changeFrequency: 'weekly',
    priority: 0.9,
  },
  {
    path: '/ai-video-generator',
    lastModified: SITE_LAST_UPDATED,
    changeFrequency: 'weekly',
    priority: 0.9,
  },
  {
    path: '/minimax-h3',
    lastModified: SITE_LAST_UPDATED,
    changeFrequency: 'daily',
    priority: 1,
  },
  {
    path: '/wan-3-0',
    lastModified: SITE_LAST_UPDATED,
    changeFrequency: 'daily',
    priority: 1,
  },
  {
    path: '/seedance-2-5',
    lastModified: SITE_LAST_UPDATED,
    changeFrequency: 'daily',
    priority: 0.9,
  },
  {
    path: '/seedance-2-5-draft-mode',
    lastModified: SITE_LAST_UPDATED,
    changeFrequency: 'daily',
    priority: 0.9,
  },
  {
    path: '/image-background-remover',
    lastModified: SITE_LAST_UPDATED,
    changeFrequency: 'weekly',
    priority: 0.9,
  },
  {
    path: '/remove-matcha-filter',
    lastModified: SITE_LAST_UPDATED,
    changeFrequency: 'weekly',
    priority: 0.9,
  },
  ...Object.values(NANO_SITE_PAGES)
    .filter(
      (page) =>
        !['/', '/prompts', '/pricing', '/nano-banana-pro'].includes(page.path)
    )
    .map((page) => ({
      path: page.path,
      lastModified: NANO_SITE_REVIEW_DATE,
      changeFrequency: 'weekly',
      priority: 0.85,
      indexableLocales: INDEXABLE_LOCALES,
    })),
  { path: '/privacy-policy', changeFrequency: 'monthly', priority: 0.5 },
  { path: '/terms-of-service', changeFrequency: 'monthly', priority: 0.5 },
  { path: '/refund-policy', changeFrequency: 'monthly', priority: 0.5 },
  { path: '/contact', changeFrequency: 'monthly', priority: 0.5 },
  { path: '/about', changeFrequency: 'monthly', priority: 0.6 },
  {
    path: '/evaluation-method',
    lastModified: '2026-10-13',
    changeFrequency: 'monthly',
    priority: 0.7,
    indexableLocales: INDEXABLE_LOCALES,
  },
];

type Entry = {
  path: string;
  lastModified?: string;
  changeFrequency: string;
  priority: number;
  indexableLocales?: readonly string[];
};

function urlFor(path: string, locale: string): string {
  return localizeUrl(`${envConfigs.app_url}${path || '/'}`, {
    locale: locale as (typeof locales)[number],
  }).href;
}

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function entryXml(e: Entry, locale: string): string {
  const lastModified = sitemapLastModified(e.path, e.lastModified, locale);
  const indexableLocales = publishedIndexableLocales(
    e.path,
    e.indexableLocales ?? INDEXABLE_LOCALES
  );
  const alternates = indexableLocales
    .map(
      (loc) =>
        `    <xhtml:link rel="alternate" hreflang="${seoLanguageTag(loc)}" href="${escapeXml(urlFor(e.path, loc))}"/>`
    )
    .join('\n');
  const imagePaths =
    e.path === ''
      ? HOMEPAGE_SCENARIOS.map((scene) => scenarioImage(scene.id))
      : [];
  const images = imagePaths.map(
    (path) =>
      `    <image:image><image:loc>${escapeXml(new URL(path, envConfigs.app_url).href)}</image:loc></image:image>`
  );
  const xDefault = `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(urlFor(e.path, baseLocale))}"/>`;
  return [
    '  <url>',
    `    <loc>${escapeXml(urlFor(e.path, locale))}</loc>`,
    alternates,
    xDefault,
    ...images,
    lastModified ? `    <lastmod>${escapeXml(lastModified)}</lastmod>` : null,
    `    <changefreq>${e.changeFrequency}</changefreq>`,
    `    <priority>${e.priority}</priority>`,
    '  </url>',
  ]
    .filter(Boolean)
    .join('\n');
}

export const Route = createFileRoute('/sitemap.xml')({
  server: {
    handlers: {
      GET: async () => {
        const entries: Entry[] = STATIC_PATHS.map((entry) => ({ ...entry }));

        // Blog posts: db posts merged with local MDX posts.
        try {
          const { listPublishedArticles } =
            await import('@/modules/posts/service');
          const rows = await listPublishedArticles().catch(() => []);
          const dbPosts = rows.map((row) => ({
            slug: row.slug,
            title: row.title || row.slug,
            description: row.description || '',
            createdAt: new Date(row.createdAt).toISOString(),
            updatedAt: new Date(row.updatedAt).toISOString(),
            source: 'db' as const,
          }));
          const posts = mergePosts(dbPosts, getLocalPosts(baseLocale));
          for (const post of posts) {
            entries.push({
              path: `/blog/${post.slug}`,
              lastModified: post.updatedAt ?? post.createdAt,
              changeFrequency: 'monthly',
              priority: 0.6,
            });
          }
        } catch {
          // Database unreachable — static paths + local posts still listed.
          for (const post of getLocalPosts(baseLocale)) {
            entries.push({
              path: `/blog/${post.slug}`,
              lastModified: post.updatedAt ?? post.createdAt,
              changeFrequency: 'monthly',
              priority: 0.6,
            });
          }
        }

        const uniqueEntries = Array.from(
          new Map(
            entries
              .filter((entry) => !isSearchExcludedPath(entry.path))
              .map((entry) => [
                entry.path,
                {
                  ...entry,
                  lastModified: sitemapLastModified(
                    entry.path,
                    entry.lastModified
                  ),
                },
              ])
          ).values()
        );

        const xml = [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
          ...uniqueEntries.flatMap((entry) =>
            publishedIndexableLocales(
              entry.path,
              entry.indexableLocales ?? INDEXABLE_LOCALES
            ).map((locale) => entryXml(entry, locale))
          ),
          '</urlset>',
          '',
        ].join('\n');

        return new Response(xml, {
          headers: {
            'Content-Type': 'application/xml; charset=utf-8',
            'Cache-Control':
              'public, max-age=0, s-maxage=300, stale-while-revalidate=300',
          },
        });
      },
    },
  },
});
