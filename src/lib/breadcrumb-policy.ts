import policy from '@/config/breadcrumb-policy.json';

/** Content hierarchy only; transactional, standalone and workspace pages opt out. */
export function showPageBreadcrumb(pathname: string): boolean {
  const path =
    pathname
      .split(/[?#]/, 1)[0]
      .replace(/^\/(?:zh|ja|es)(?=\/|$)/, '')
      .replace(/\/+$/, '') || '/';
  return (
    !policy.hiddenExact.includes(path) &&
    !policy.hiddenPrefixes.some(
      (prefix) => path === prefix || path.startsWith(prefix + '/')
    )
  );
}
