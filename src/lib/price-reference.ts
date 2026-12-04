import countries from '@/config/country-currencies.json';

export const referenceCurrencies = [
  ...new Set(['USD', ...Object.values(countries)]),
].sort();
export const REFERENCE_MAX_AGE = 7 * 86400_000;
export type PriceReference = {
  country: string | null;
  rates: Record<string, number>;
  dates: Record<string, string>;
};
export function countryCurrency(country?: string | null) {
  return (
    countries[(country || '').toUpperCase() as keyof typeof countries] || 'USD'
  );
}
export function normalizeReferenceRates(
  rows: unknown,
  now = Date.now()
): Omit<PriceReference, 'country'> {
  const rates: Record<string, number> = { USD: 1 };
  const dates: Record<string, string> = {};
  if (!Array.isArray(rows)) throw new Error('Invalid reference rates');
  for (const row of rows) {
    const date =
      typeof row?.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(row.date)
        ? Date.parse(row.date + 'T00:00:00Z')
        : NaN;
    if (
      row?.base !== 'USD' ||
      !referenceCurrencies.includes(row.quote) ||
      row.quote === 'USD' ||
      !Number.isFinite(row.rate) ||
      row.rate <= 0 ||
      row.rate > 1e12 ||
      !Number.isFinite(date) ||
      now - date > REFERENCE_MAX_AGE ||
      date > now + 86400_000
    )
      continue;
    rates[row.quote] = row.rate;
    dates[row.quote] = row.date;
  }
  if (Object.keys(rates).length < 2)
    throw new Error('No current reference rates');
  return { rates, dates };
}
export function referenceCurrency(
  data: PriceReference | undefined,
  preference = 'auto',
  now = Date.now()
) {
  const code =
    preference === 'auto' ? countryCurrency(data?.country) : preference;
  if (code === 'USD') return 'USD';
  const date = Date.parse((data?.dates[code] || '') + 'T00:00:00Z');
  return data?.rates[code] &&
    Number.isFinite(date) &&
    now - date <= REFERENCE_MAX_AGE
    ? code
    : 'USD';
}
export function formatReferencePrice(
  cents: number,
  locale: string,
  currency: string,
  rate = 1
) {
  const value = (cents / 100) * rate;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    currencyDisplay: 'code',
    ...(value > 0 && value < 0.01 ? { maximumFractionDigits: 4 } : {}),
  }).format(value);
}
