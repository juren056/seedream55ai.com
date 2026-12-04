import { AsyncLocalStorage } from 'node:async_hooks';

// better-auth logs delivery errors instead of propagating them to its response.
// Keep delivery status request-local so concurrent sends cannot affect each other.
const deliveries = new AsyncLocalStorage<{ failed: boolean }>();

export function withEmailDelivery<T>(action: () => Promise<T>) {
  return deliveries.run({ failed: false }, async () => ({
    result: await action(),
    failed: deliveries.getStore()?.failed === true,
  }));
}

export function markEmailDeliveryFailed() {
  const current = deliveries.getStore();
  if (current) current.failed = true;
}
