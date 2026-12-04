import { useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useSession } from '@/core/auth/client';
import { envConfigs } from '@/config';
import { trackFunnelEvent } from '@/lib/analytics-events';
import { apiPost } from '@/lib/api-client';
import {
  CHECKOUT_EXIT_BLOCKED,
  CHECKOUT_INTENT_CHANGED,
  isCheckoutExitBlocked,
  markRetentionDeliveredForEntry,
  readCheckoutIntent,
  RETENTION_AVAILABLE,
  RETENTION_DELAY_MS,
  RETENTION_SUPPRESSED,
  wasRetentionDeliveredForEntry,
} from '@/lib/checkout-retention';
import {
  readStoredRetentionOffer,
  storeRetentionOffer,
  type StoredRetentionOffer,
} from '@/lib/retention-offer';
import { offerClock } from '@/lib/welcome-offer';
import { m } from '@/paraglide/messages.js';
import { useMembershipOffer } from '@/hooks/use-membership-offer';
import { RetentionDialog } from '@/components/retention-dialog';
import { RetentionOfferCard } from '@/components/retention-offer-card';

export function PricingRetention({
  onApplyOffer,
  checkoutExit = false,
  onDismiss,
  onShown,
}: {
  onApplyOffer: () => void;
  checkoutExit?: boolean;
  onDismiss?: () => void;
  onShown?: () => void;
}) {
  const { data: session, isPending } = useSession();
  const membership = useMembershipOffer(false);
  const eligible = !!session?.user && membership.offer?.state === 'expired';
  const cache = useQueryClient();
  const [offer, setOffer] = useState<StoredRetentionOffer | null>(null);
  const [remaining, setRemaining] = useState(0);
  const received = useRef(0);
  const attempted = useRef(false);
  const { mutateAsync: claim } = useMutation({
    mutationFn: (previous_token?: string) =>
      apiPost<StoredRetentionOffer>('/api/payment/retention-offer', {
        previous_token,
      }),
    retry: 1,
    retryDelay: 1100,
  });
  useEffect(() => {
    if (isPending || !eligible || !session?.user) return;
    let elapsed = false,
      canceled = false;
    const safe = () =>
      !document.hidden &&
      !isCheckoutExitBlocked() &&
      !wasRetentionDeliveredForEntry() &&
      !document.querySelector(
        '[role="dialog"]:not([data-retention-dialog]):not([data-closed]), [role="alertdialog"]:not([data-retention-dialog]):not([data-closed])'
      ) &&
      ![
        ...document.querySelectorAll<HTMLElement>(
          '.purchase-receipt, .nov-sticky-create, .banana-mobile-sticky'
        ),
      ].some((e) => e.getClientRects().length) &&
      !(document.activeElement instanceof HTMLIFrameElement) &&
      !document.activeElement?.closest(
        'input:not([type="range"]),textarea,[contenteditable=true]'
      ) &&
      (checkoutExit || !readCheckoutIntent(session.user.id));
    const show = async () => {
      if (!elapsed || attempted.current || !safe()) return;
      attempted.current = true;
      trackFunnelEvent('retention_eligible', {
        source: checkoutExit ? 'checkout_return' : 'pricing_exit',
        variant: 'all',
      });
      try {
        const previous = readStoredRetentionOffer(session.user.id);
        const result = await claim(previous?.token);
        const value = {
          ...result,
          applied: previous?.token === result.token && previous.applied,
        };
        if (canceled || value.state !== 'active') return;
        if (!safe()) {
          attempted.current = false;
          return;
        }
        if (!storeRetentionOffer(session.user.id, value)) return;
        markRetentionDeliveredForEntry();
        onShown?.();
        received.current = performance.now();
        setRemaining(Math.max(0, value.expiresAt - value.serverNow));
        setOffer(value);
        trackFunnelEvent('retention_shown', {
          source: checkoutExit ? 'checkout_return' : 'pricing_exit',
          variant: 'all',
        });
      } catch {
        attempted.current = false;
        /* No fallback claim or countdown when the real offer cannot be verified. */
      }
    };
    const available = () => void show();
    let focusFrame = 0;
    const focusChanged = () => {
      cancelAnimationFrame(focusFrame);
      focusFrame = requestAnimationFrame(available);
    };
    const suppress = () => {
      setOffer(null);
      onDismiss?.();
    };
    const paymentStarted = () => {
      if (!checkoutExit && readCheckoutIntent(session.user.id)) setOffer(null);
      else void show();
    };
    const timer = setTimeout(
      () => {
        elapsed = true;
        void show();
      },
      checkoutExit ? 0 : RETENTION_DELAY_MS
    );
    window.addEventListener(RETENTION_AVAILABLE, available);
    document.addEventListener('visibilitychange', available);
    document.addEventListener('focusout', focusChanged);
    window.addEventListener(RETENTION_SUPPRESSED, suppress);
    window.addEventListener(CHECKOUT_EXIT_BLOCKED, suppress);
    window.addEventListener(CHECKOUT_INTENT_CHANGED, paymentStarted);
    return () => {
      canceled = true;
      clearTimeout(timer);
      cancelAnimationFrame(focusFrame);
      window.removeEventListener(RETENTION_AVAILABLE, available);
      document.removeEventListener('visibilitychange', available);
      document.removeEventListener('focusout', focusChanged);
      window.removeEventListener(RETENTION_SUPPRESSED, suppress);
      window.removeEventListener(CHECKOUT_EXIT_BLOCKED, suppress);
      window.removeEventListener(CHECKOUT_INTENT_CHANGED, paymentStarted);
    };
  }, [
    isPending,
    eligible,
    session?.user?.id,
    claim,
    checkoutExit,
    onDismiss,
    onShown,
  ]);
  useEffect(() => {
    if (!offer) return;
    const update = () =>
      setRemaining(
        Math.max(
          0,
          offer.expiresAt -
            (offer.serverNow + performance.now() - received.current)
        )
      );
    const timer = setInterval(() => {
      if (!document.hidden) update();
    }, 1000);
    document.addEventListener('visibilitychange', update);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, [offer]);
  if (!offer || !eligible) return null;
  const dismiss = () => {
    setOffer(null);
    onDismiss?.();
    trackFunnelEvent('retention_dismissed', {
      source: checkoutExit ? 'checkout_return' : 'pricing_exit',
    });
  };
  return (
    <RetentionDialog
      open
      title={m['retention.offer.title']()}
      kind="offer"
      onDismiss={dismiss}
    >
      <RetentionOfferCard
        title={m['retention.offer.title']()}
        gallery={{
          headline: m['retention.offer.gallery_headline'](),
          caption: m['retention.offer.gallery_caption'](),
          imageAlt: m['retention.offer.gallery_alt'](),
          brand: envConfigs.app_name,
          logo: envConfigs.app_logo,
        }}
        discount={m['retention.offer.discount']()}
        discountLabel={m['retention.offer.payment']()}
        conditions={m['retention.offer.scope']()}
        deadlineLabel={
          remaining > 0
            ? m['retention.offer.remaining']()
            : m['retention.offer.expired']()
        }
        deadline={remaining > 0 ? offerClock(remaining) : undefined}
        primary={m['retention.offer.apply']()}
        dismiss={m['retention.dismiss']()}
        unavailable={remaining <= 0}
        onDismiss={dismiss}
        onPrimary={() => {
          if (remaining <= 0 || !session?.user) return;
          if (
            !storeRetentionOffer(session.user.id, { ...offer, applied: true })
          )
            return;
          cache.removeQueries({
            queryKey: ['embedded-checkout', session.user.id],
          });
          setOffer(null);
          onApplyOffer();
          trackFunnelEvent('retention_action', {
            source: checkoutExit ? 'checkout_return' : 'pricing_exit',
            action: 'apply_offer',
          });
        }}
      />
    </RetentionDialog>
  );
}
