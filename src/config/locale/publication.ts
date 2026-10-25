import archivedLocales from './archived-locales.json';

const archived = new Set(archivedLocales.map((locale) => locale.toLowerCase()));

/** Keep paused translations recoverable without exposing their routes in this release. */
export function unpublishedLocaleTarget(pathname: string): string | null {
  const match = /^\/([^/]+)(\/.*)?$/.exec(pathname);
  if (!match) return null;
  let prefix: string;
  try {
    prefix = decodeURIComponent(match[1])
      .toLowerCase()
      .replace(/\.html$/, '');
  } catch {
    return null;
  }
  if (!archived.has(prefix)) return null;
  // Use the raw remainder: decoding it could turn a relative path into a host redirect.
  const remainder = (match[2] || '')
    .replace(/\.html\/?$/i, '')
    .replace(/^\/+|\/+$/g, '');
  const base = prefix === 'zh-tw' ? '/zh' : '';
  return `${base}${remainder ? `/${remainder}` : ''}` || '/';
}
