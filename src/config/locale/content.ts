export type ContentLocale = 'en' | 'zh' | 'ja' | 'es';
export function contentLocale(locale: string): ContentLocale {
  return locale === 'zh' || locale === 'ja' || locale === 'es' ? locale : 'en';
}

/** UI translations include Spanish while other editorial collections stay scoped. */
export function messageLocale(locale: string): ContentLocale | 'es' {
  return locale === 'es' ? 'es' : contentLocale(locale);
}
