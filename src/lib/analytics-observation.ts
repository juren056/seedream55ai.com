/** Exact owner-specified QA identities; never sent to analytics. */
export function isAnalyticsTestIdentity(email = '', name = '') {
  const local = email.trim().toLowerCase().split('@')[0];
  return (
    ['marcushuang6279', 'marcushuang4595', '#cheers'].includes(local) ||
    ['marcushuang6279', 'marcushuang4595', '#cheers'].includes(
      name.trim().toLowerCase()
    )
  );
}

export function ignoreAuthenticationReferrer(referrer: string) {
  try {
    return ['accounts.google.com', 'checkout.stripe.com'].includes(
      new URL(referrer).hostname
    );
  } catch {
    return false;
  }
}

export type ObservationStorage = Pick<Storage, 'getItem' | 'setItem'>;
const memory = new Set<string>();
/** Storage improves reload deduplication; GA4 also deduplicates transaction IDs. */
export function claimAnalyticsObservation(
  kind: 'generation' | 'purchase',
  id: string,
  storage?: ObservationStorage
) {
  const key = `seedream:analytics:${kind}:v1:${id}`;
  if (!id || memory.has(key)) return false;
  try {
    if (storage?.getItem(key)) return false;
    storage?.setItem(key, '1');
  } catch {
    /* Optional storage. */
  }
  memory.add(key);
  return true;
}
