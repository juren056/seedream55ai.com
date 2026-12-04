const localeTags: Record<string, string> = {
  en: 'en-US',
  zh: 'zh-CN',
  ja: 'ja-JP',
  es: 'es-ES',
};
export function formatUsdPrice(cents: number, locale: string): string {
  return new Intl.NumberFormat(localeTags[locale] ?? locale, {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}
/** Calendar-only publication dates must not shift to the previous day in another time zone. */
export function formatEditorialDate(value: string, locale: string): string {
  return new Intl.DateTimeFormat(localeTags[locale] ?? locale, {
    year: 'numeric',
    month: locale.startsWith('en') ? 'short' : 'long',
    day: 'numeric',
    ...(/^\d{4}-\d{2}-\d{2}$/.test(value) ? { timeZone: 'UTC' } : {}),
  }).format(new Date(value));
}

/** Keep the precision supplied by local editorial metadata. */
export function normalizeEditorialDate(value: string): string {
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? value
    : new Date(value).toISOString();
}
