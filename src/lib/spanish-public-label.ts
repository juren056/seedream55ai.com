import spanishLabels from '@/config/locale/spanish-public-labels.json';

/** Explicit copy lookup; it does not translate user prompts or task payloads. */
export function spanishPublicLabel(value: string, locale: string): string {
  return locale === 'es'
    ? (spanishLabels[value as keyof typeof spanishLabels] ?? value)
    : value;
}
