export type ContentLocale = 'en' | 'zh' | 'ja';
export function contentLocale(locale: string): ContentLocale {
  return locale === 'zh' || locale === 'ja' ? locale : 'en';
}
