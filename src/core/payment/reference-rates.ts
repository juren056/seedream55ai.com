import {
  normalizeReferenceRates,
  type PriceReference,
} from '@/lib/price-reference';

type Snapshot = Omit<PriceReference, 'country'>;
const cacheKey = 'https://seedream55ai.com/__reference/usd-v1';
const ttl = 6 * 3600_000;
let saved: { value: Snapshot; until: number } | undefined;
let pending: Promise<Snapshot> | undefined;
let retryAt = 0;
export async function getReferenceRates(): Promise<Snapshot> {
  if (saved && saved.until > Date.now()) return saved.value;
  if (pending) return pending;
  if (Date.now() < retryAt) return { rates: { USD: 1 }, dates: {} };
  pending = (async () => {
    // Shared edge cache contains public FX data only, never country/IP/account data.
    const cache = (
      globalThis as typeof globalThis & { caches?: { default?: Cache } }
    ).caches?.default;
    try {
      const cached = await cache?.match(cacheKey);
      if (cached) {
        const rows = await cached.json();
        const value = normalizeReferenceRates(rows);
        saved = { value, until: Date.now() + ttl };
        return value;
      }
      // Fixed public URL; no IP, user details or request headers leave this server.
      const response = await fetch(
        'https://api.frankfurter.dev/v2/rates?base=USD',
        { signal: AbortSignal.timeout(4000) }
      );
      if (!response.ok) throw new Error('Reference feed unavailable');
      const rows: unknown = await response.json();
      const value = normalizeReferenceRates(rows);
      saved = { value, until: Date.now() + ttl };
      await cache
        ?.put(
          cacheKey,
          new Response(JSON.stringify(rows), {
            headers: {
              'Content-Type': 'application/json',
              'Cache-Control': 'public, max-age=21600',
            },
          })
        )
        .catch(() => {});
      return value;
    } catch {
      retryAt = Date.now() + 300_000;
      // A feed failure must never block buying or manufacture a local quote.
      return { rates: { USD: 1 }, dates: {} };
    } finally {
      pending = undefined;
    }
  })();
  return pending;
}
