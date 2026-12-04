import { usePathname } from '@/core/i18n/navigation';
import { envConfigs } from '@/config';
import { showPageBreadcrumb } from '@/lib/breadcrumb-policy';
import { m } from '@/paraglide/messages.js';
import { getLocale, localizeUrl } from '@/paraglide/runtime.js';
import {
  SiteBreadcrumbs,
  type SiteBreadcrumbItem,
} from '@/components/site-breadcrumbs';

export function PageBreadcrumbs({
  current,
  parents,
  items: supplied,
  path: suppliedPath,
  sectionHref,
  className,
  inverse,
  compact,
  schema = true,
}: {
  current?: string;
  parents?: SiteBreadcrumbItem[];
  items?: SiteBreadcrumbItem[];
  path?: string;
  sectionHref?: string;
  className?: string;
  inverse?: boolean;
  compact?: boolean;
  schema?: boolean;
}) {
  const pathname = usePathname();
  const locale = getLocale();
  const path =
    (suppliedPath ?? pathname)
      .replace(/^\/(?:zh|ja|es)(?=\/|$)/, '')
      .replace(/\/+$/, '') || '/';
  if (!showPageBreadcrumb(pathname) || !showPageBreadcrumb(path)) return null;
  const sections: Record<string, string> = {
    '/pricing': m['navigation.breadcrumb.pricing'](),
    '/blog': m['navigation.breadcrumb.blog'](),
    '/prompts': m['navigation.breadcrumb.prompts'](),
    '/tools': m['navigation.breadcrumb.tools'](),
    '/models': m['navigation.breadcrumb.models'](),
    '/settings': m['navigation.breadcrumb.account'](),
    '/admin': m['navigation.breadcrumb.admin'](),
    '/checkout': m['navigation.breadcrumb.checkout'](),
    '/sign-in': m['common.sign.sign_in_title'](),
    '/sign-up': m['common.sign.sign_up_title'](),
    '/forgot-password': m['navigation.breadcrumb.forgot_password'](),
    '/reset-password': m['navigation.breadcrumb.reset_password'](),
    '/verify-email': m['navigation.breadcrumb.verify_email'](),
    '/redeem-invite': m['navigation.breadcrumb.invite'](),
  };
  const inferredParent = ['/blog', '/prompts', '/settings', '/admin'].find(
    (parent) => path.startsWith(parent + '/')
  );
  const ancestors =
    parents ??
    (inferredParent
      ? [{ href: inferredParent, label: sections[inferredParent] }]
      : []);
  const detail =
    sectionHref && sectionHref !== path && path.startsWith(sectionHref + '/');
  const trailParents =
    detail && !ancestors.some((item) => item.href === sectionHref)
      ? [
          ...ancestors,
          {
            href: sectionHref,
            label: current || sections[inferredParent || ''],
          },
        ]
      : ancestors;
  const leaf = detail
    ? /\/(?:new|create)$/.test(path)
      ? m['navigation.breadcrumb.create']()
      : /\/edit$/.test(path)
        ? m['navigation.breadcrumb.edit']()
        : m['navigation.breadcrumb.details']()
    : sections[path] ||
      current?.replace(/\s+/g, ' ').trim() ||
      m['navigation.breadcrumb.current']();
  const items = supplied?.length
    ? supplied.map((item) => ({
        ...item,
        label: item.label.replace(/\s+/g, ' ').trim(),
      }))
    : [
        { href: '/', label: m['tools.common.home']() },
        ...trailParents,
        { label: leaf },
      ];
  const urlFor = (href: string) =>
    localizeUrl(new URL(href, envConfigs.app_url), { locale }).href;
  const privatePath =
    /^\/(?:settings|admin|checkout|sign-in|sign-up|forgot-password|reset-password|verify-email|redeem-invite|studio\/share)(?:\/|$)/.test(
      path
    );
  const data = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.label,
      item: urlFor(index === items.length - 1 ? path : (item.href ?? path)),
    })),
  };
  return (
    <>
      <SiteBreadcrumbs
        items={items}
        label={m['navigation.breadcrumb.label']()}
        className={className}
        inverse={inverse}
        compact={compact}
      />
      {schema && !privatePath && (
        <script
          type="application/ld+json"
          data-breadcrumb-schema
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(data).replace(/</g, '\\u003c'),
          }}
        />
      )}
    </>
  );
}
