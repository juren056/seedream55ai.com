import { useEffect, useState, useSyncExternalStore } from 'react';
import { useQuery } from '@tanstack/react-query';

import { apiGet } from '@/lib/api-client';
import {
  countryCurrency,
  formatReferencePrice,
  referenceCurrencies,
  referenceCurrency,
  type PriceReference,
} from '@/lib/price-reference';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';

const key = 'seedream:reference-currency:v1';
const event = 'seedream:reference-currency';
let ephemeral = 'auto';
function snapshot() {
  try {
    return localStorage.getItem(key) || ephemeral;
  } catch {
    return ephemeral;
  }
}
function subscribe(fn: () => void) {
  window.addEventListener(event, fn);
  window.addEventListener('storage', fn);
  return () => {
    window.removeEventListener(event, fn);
    window.removeEventListener('storage', fn);
  };
}
export function usePriceReference() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const preference = useSyncExternalStore(subscribe, snapshot, () => 'auto');
  const query = useQuery({
    queryKey: ['price-reference'],
    queryFn: () => apiGet<PriceReference>('/api/price-reference'),
    enabled: mounted,
    staleTime: 3600_000,
    refetchInterval: 3600_000,
    retry: 1,
  });
  const currency = referenceCurrency(query.data, preference);
  const locale = getLocale();
  const usd = (cents: number) => formatReferencePrice(cents, locale, 'USD');
  const format = (cents: number) =>
    currency === 'USD'
      ? usd(cents)
      : m['price_reference.approx']({
          price: formatReferencePrice(
            cents,
            locale,
            currency,
            query.data!.rates[currency]
          ),
        });
  return {
    currency,
    preference,
    usd,
    format,
    local: currency !== 'USD',
    unavailable:
      query.isFetched &&
      currency === 'USD' &&
      (preference === 'auto'
        ? countryCurrency(query.data?.country) !== 'USD'
        : preference !== 'USD'),
    date: query.data?.dates[currency],
    choices: referenceCurrencies.filter(
      (code) => code === 'USD' || query.data?.rates[code]
    ),
    choose(value: string) {
      if (value !== 'auto' && !referenceCurrencies.includes(value)) return;
      ephemeral = value;
      try {
        localStorage.setItem(key, value);
      } catch {}
      window.dispatchEvent(new Event(event));
    },
  };
}
