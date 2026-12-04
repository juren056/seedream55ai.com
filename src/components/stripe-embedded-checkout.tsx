import { useEffect, useRef, useState } from 'react';
import type { StripeEmbeddedCheckout as EmbeddedCheckout } from '@stripe/stripe-js';
import { loadStripe } from '@stripe/stripe-js/pure';
import { Loader2 } from 'lucide-react';

import { trackFunnelEvent } from '@/lib/analytics-events';

type Props = {
  productId: string;
  clientSecret: string;
  publishableKey: string;
  loadingLabel: string;
  errorLabel: string;
  retryLabel: string;
  fallbackLabel: string;
  fallbackPending: boolean;
  onFallback: () => void;
};

/** Stripe owns the payment fields and final submit; card data never reaches us. */
export function StripeEmbeddedCheckout({
  productId,
  clientSecret,
  publishableKey,
  loadingLabel,
  errorLabel,
  retryLabel,
  fallbackLabel,
  fallbackPending,
  onFallback,
}: Props) {
  const mount = useRef<HTMLDivElement>(null);
  const reportedSession = useRef<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let canceled = false;
    let checkout: EmbeddedCheckout | undefined;
    let frame: HTMLIFrameElement | undefined;
    let observer: MutationObserver | undefined;
    const reportFrame = () => {
      if (canceled || reportedSession.current === clientSecret) return;
      reportedSession.current = clientSecret;
      trackFunnelEvent('stripe_form_loaded', { product_id: productId });
    };
    setLoading(true);
    setFailed(false);
    async function initialize() {
      try {
        const stripe = await loadStripe(publishableKey);
        if (canceled) return;
        if (!stripe) throw new Error('Stripe did not load');
        const initialized = await stripe.initEmbeddedCheckout({ clientSecret });
        if (canceled || !mount.current) {
          initialized.destroy();
          return;
        }
        checkout = initialized;
        const target = mount.current;
        observer = new MutationObserver(() => {
          const iframe = target.querySelector('iframe');
          if (!iframe || iframe === frame) return;
          frame?.removeEventListener('load', reportFrame);
          frame = iframe;
          frame.addEventListener('load', reportFrame, { once: true });
        });
        observer.observe(target, { childList: true, subtree: true });
        initialized.mount(mount.current);
        setLoading(false);
      } catch {
        // Do not expose provider errors or session secrets in the DOM/logs.
        if (!canceled) {
          setFailed(true);
          setLoading(false);
        }
      }
    }
    void initialize();
    return () => {
      canceled = true;
      observer?.disconnect();
      frame?.removeEventListener('load', reportFrame);
      checkout?.destroy();
    };
  }, [clientSecret, publishableKey, productId, attempt]);

  return (
    <div className="checkout-embedded">
      {loading && (
        <p className="checkout-loading" role="status">
          <Loader2 size={18} className="animate-spin" />
          {loadingLabel}
        </p>
      )}
      {failed && (
        <div className="checkout-error" role="alert">
          <p>{errorLabel}</p>
          <div className="checkout-error-actions">
            <button
              type="button"
              className="checkout-fallback"
              disabled={fallbackPending}
              onClick={onFallback}
            >
              {fallbackPending ? loadingLabel : fallbackLabel}
            </button>
            <button
              type="button"
              className="checkout-retry"
              disabled={fallbackPending}
              onClick={() => setAttempt((value) => value + 1)}
            >
              {retryLabel}
            </button>
          </div>
        </div>
      )}
      <div ref={mount} aria-label="Stripe Checkout" />
    </div>
  );
}
