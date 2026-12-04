import { useState } from 'react';
import { Calendar } from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import { homepagePhotoSrcSet } from '@/lib/evidence-preview';

export type BlogCardProps = {
  href: string;
  title: string;
  description?: string;
  image?: string;
  date?: string;
  authorName?: string;
  authorImage?: string;
  eager?: boolean;
  placeholderLogo?: string;
};

export function BlogCard({
  href,
  title,
  description,
  image,
  date,
  authorName,
  authorImage,
  eager,
  placeholderLogo,
}: BlogCardProps) {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const sources = image?.startsWith(
    '/images/seedream55/auth/auth-jellyfish-city.webp'
  )
    ? `${image.replace('.webp', '-384.webp')} 384w, ${image.replace('.webp', '-640.webp')} 640w, ${image} 1280w`
    : image
      ? homepagePhotoSrcSet(image)
      : undefined;
  return (
    <Link
      href={href}
      className="group border-border bg-card hover:border-foreground/20 relative flex flex-col overflow-hidden rounded-2xl border transition-all hover:shadow-sm"
    >
      <div
        className="nov-blog-cover"
        data-ready={ready || undefined}
        data-loading={Boolean(image && !failed && !ready) || undefined}
      >
        {placeholderLogo && (
          <img
            className="nov-blog-mark"
            src={placeholderLogo}
            alt=""
            width={52}
            height={52}
            loading="lazy"
            aria-hidden="true"
          />
        )}
        {image && !failed && (
          <img
            src={image}
            alt={title}
            width={640}
            height={360}
            loading={eager ? 'eager' : 'lazy'}
            srcSet={eager ? sources || `${image} 1x` : undefined}
            sizes={
              eager && sources
                ? '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 360px'
                : undefined
            }
            className="nov-blog-photo"
            onLoad={() => setReady(true)}
            onError={() => setFailed(true)}
            ref={(element) => {
              if (!element?.complete) return;
              if (element.naturalWidth) setReady(true);
              else setFailed(true);
            }}
          />
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-6">
        <h3 className="leading-snug font-medium group-hover:underline group-hover:underline-offset-4">
          {title}
        </h3>
        {description && (
          <p className="text-muted-foreground line-clamp-3 text-sm leading-relaxed">
            {description}
          </p>
        )}
        <div className="text-muted-foreground mt-auto flex items-center gap-2 pt-2 text-xs">
          {date && (
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="size-3.5" />
              {date}
            </span>
          )}
          <span className="flex-1" />
          {(authorName || authorImage) && (
            <span className="inline-flex items-center gap-2">
              {authorImage && (
                <img
                  src={authorImage}
                  alt={authorName || ''}
                  width={20}
                  height={20}
                  loading="lazy"
                  className="size-5 rounded-full object-cover"
                />
              )}
              {authorName}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
