import { createFileRoute, notFound } from '@tanstack/react-router';
import { MDXProvider } from '@mdx-js/react';
import { ArrowLeft, Calendar } from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import { envConfigs } from '@/config';
import imageSrcsets from '@/config/editorial-image-srcsets.json';
import { seoHead } from '@/lib/seo';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';
import { ArticleWorkflowGuide } from '@/blocks/article-workflow-guide';
import { Footer } from '@/blocks/footer';
import { Header } from '@/blocks/header';
import { PageBreadcrumbs } from '@/blocks/page-breadcrumbs';
import { MarkdownContent } from '@/components/markdown-content';
import { mdxComponents } from '@/components/mdx-components';
import { formatPostDate, loadLocalPost } from '@/content/posts';
import { getBlogPostFn } from '@/content/posts/server';

export const Route = createFileRoute('/blog/$slug')({
  loader: async ({ params }) => {
    const locale = getLocale();
    const post = await getBlogPostFn({
      data: { slug: params.slug, locale },
    });
    if (!post) throw notFound();
    return { locale, post };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { locale, post } = loaderData;
    return seoHead({
      locale,
      path: `/blog/${post.slug}`,
      title: `${post.title} | ${envConfigs.app_name}`,
      description: post.description,
      image: post.image,
      imageWidth: 1280,
      imageHeight: 853,
      datePublished: post.createdAt,
      dateModified: post.updatedAt ?? post.createdAt,
    });
  },
  component: BlogPostPage,
});

function BlogPostPage() {
  const { locale, post } = Route.useLoaderData();

  // Local posts render their bundled MDX component; database posts render
  // raw markdown through MarkdownContent.
  const LocalContent =
    post.source === 'local' ? loadLocalPost(post.slug, locale)?.default : null;

  return (
    <div className="bg-background text-foreground flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 px-6 py-12 md:px-8 md:py-16">
        <article className="mx-auto max-w-3xl">
          <PageBreadcrumbs current={post.title} />

          <header className="border-border mt-8 mb-6 border-b pb-6">
            <h1 className="text-foreground text-3xl font-semibold tracking-tight md:text-4xl">
              {post.title}
            </h1>
            {post.description && (
              <p className="text-muted-foreground mt-3">{post.description}</p>
            )}
            <div className="text-muted-foreground mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="size-4" />
                {formatPostDate(post.createdAt, locale)}
              </span>
              {(post.authorName || post.authorImage) && (
                <span className="inline-flex items-center gap-2">
                  {post.authorImage && (
                    <img
                      src={post.authorImage}
                      alt={post.authorName || ''}
                      width={20}
                      height={20}
                      className="size-5 rounded-full object-cover"
                    />
                  )}
                  {post.authorName}
                </span>
              )}
            </div>
          </header>

          {post.slug === 'seedream-getting-started' ? (
            <ArticleWorkflowGuide locale={locale} />
          ) : post.image ? (
            <img
              src={post.image}
              srcSet={imageSrcsets[post.image as keyof typeof imageSrcsets]}
              sizes="(max-width: 816px) calc(100vw - 48px), 768px"
              alt={post.title}
              width={1280}
              height={853}
              decoding="async"
              fetchPriority="high"
              className="border-border mb-8 w-full rounded-2xl border object-cover"
            />
          ) : null}

          {LocalContent ? (
            <div className="text-foreground/90 text-base leading-8">
              <MDXProvider components={mdxComponents}>
                <LocalContent />
              </MDXProvider>
            </div>
          ) : (
            <MarkdownContent content={post.content || ''} />
          )}
          {post.slug === 'seedream-getting-started' && (
            <ArticleWorkflowGuide locale={locale} compare />
          )}
        </article>
      </main>
      <Footer />
    </div>
  );
}
