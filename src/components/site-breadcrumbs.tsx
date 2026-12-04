import { ChevronRight } from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import { cn } from '@/lib/utils';

import '@/styles/site-breadcrumbs.css';

export type SiteBreadcrumbItem = { label: string; href?: string };

export function SiteBreadcrumbs({
  items,
  label,
  className,
  inverse = false,
  compact = false,
}: {
  items: SiteBreadcrumbItem[];
  label: string;
  className?: string;
  inverse?: boolean;
  compact?: boolean;
}) {
  return (
    <nav
      aria-label={label}
      data-site-breadcrumb
      className={cn(
        'site-breadcrumbs',
        inverse && 'site-breadcrumbs--inverse',
        compact && 'site-breadcrumbs--compact',
        className
      )}
    >
      <ol role="list">
        {items.map((item, index) => (
          <li key={`${item.href ?? 'current'}-${index}`}>
            {index > 0 && (
              <ChevronRight
                size={13}
                aria-hidden="true"
                className="site-breadcrumb-separator"
              />
            )}
            {index < items.length - 1 && item.href ? (
              <Link href={item.href} activeOptions={{ exact: true }}>
                {item.label}
              </Link>
            ) : (
              <span
                aria-current={index === items.length - 1 ? 'page' : undefined}
                title={item.label}
              >
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
