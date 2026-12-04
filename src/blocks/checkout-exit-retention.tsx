import { useCallback, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocation } from '@tanstack/react-router';

import { useSession } from '@/core/auth/client';
import { useRouter } from '@/core/i18n/navigation';
import { apiGet } from '@/lib/api-client';
import {
  blockCheckoutExitForEntry,
  CHECKOUT_INTENT_CHANGED,
  clearCheckoutIntent,
  readCheckoutIntent,
  resetCheckoutExitGuard,
  RETENTION_AVAILABLE,
  RETENTION_KEYS,
  RETENTION_SELECTION_CHANGED,
  RETENTION_SUPPRESSED,
  type CheckoutReturnIntent,
} from '@/lib/checkout-retention';
import { PricingRetention } from '@/blocks/pricing-retention';

type ExitCandidate = { intent: CheckoutReturnIntent; exitAt: number };
const normalizePath = (path: string) =>
  path.replace(/^\/(zh|ja|es)(?=\/|$)/, '') || '/';
const excluded = (path: string) =>
  /^\/(admin|api|sign-in|sign-up|sign-out)(\/|$)/.test(path);
function pendingCandidate(userId: string, path: string): ExitCandidate | null {
  try {
    if (path === '/checkout' || excluded(path)) return null;
    const pending = JSON.parse(
      sessionStorage.getItem(RETENTION_KEYS.exitPending) || 'null'
    );
    const intent = readCheckoutIntent(userId);
    if (
      !pending ||
      !intent ||
      !Number.isFinite(pending.at) ||
      Date.now() < pending.at ||
      Date.now() - pending.at > 120_000 ||
      (pending.userId && pending.userId !== userId) ||
      pending.productId !== intent.productId ||
      intent.savedAt > pending.at + 1000
    )
      return null;
    return { intent, exitAt: pending.at };
  } catch {
    return null;
  }
}
function clearPending() {
  try {
    sessionStorage.removeItem(RETENTION_KEYS.exitPending);
  } catch {
    /* Optional return assistance. */
  }
}
function available() {
  return (
    !document.hidden &&
    !document.querySelector(
      '[role="dialog"]:not([data-retention-dialog]):not([data-closed]),[role="alertdialog"]:not([data-retention-dialog]):not([data-closed])'
    ) &&
    ![...document.querySelectorAll<HTMLElement>('.purchase-receipt')].some(
      (e) => e.getClientRects().length
    ) &&
    !document.activeElement?.closest(
      'input,textarea,[contenteditable=true],iframe'
    )
  );
}

/** After navigation completes, offer the original unpaid session without blocking browser history. */
export function CheckoutExitRetention() {
  const location = useLocation();
  const path = normalizePath(location.pathname);
  const { data: session } = useSession();
  const router = useRouter();
  const [candidate, setCandidate] = useState<ExitCandidate | null>(null);
  const [open, setOpen] = useState(false);
  const refresh = useCallback(() => {
    const next = session?.user ? pendingCandidate(session.user.id, path) : null;
    setCandidate((previous) =>
      previous?.exitAt === next?.exitAt &&
      previous?.intent.sessionId === next?.intent.sessionId
        ? previous
        : next
    );
  }, [session?.user?.id, path]);
  useEffect(() => {
    resetCheckoutExitGuard();
    try {
      const previous = JSON.parse(
        sessionStorage.getItem(RETENTION_KEYS.exitLast) || 'null'
      );
      const rawProduct =
        new URLSearchParams(location.searchStr).get('product') || '';
      const productId =
        rawProduct === 'credits_flex'
          ? 'credits_flex_v2'
          : rawProduct === 'credits_power'
            ? 'credits_power_v2'
            : rawProduct;
      if (
        path === '/checkout' ||
        excluded(path) ||
        new URLSearchParams(location.searchStr).get('purchase') === 'success'
      ) {
        clearPending();
        setOpen(false);
        setCandidate(null);
      } else if (
        previous?.path === '/checkout' &&
        previous.productId &&
        Date.now() - previous.at < 24 * 60 * 60_000
      ) {
        sessionStorage.setItem(
          RETENTION_KEYS.exitPending,
          JSON.stringify({
            at: Date.now(),
            productId: previous.productId,
            userId: previous.userId,
          })
        );
      }
      sessionStorage.setItem(
        RETENTION_KEYS.exitLast,
        JSON.stringify({
          path,
          productId,
          userId: session?.user?.id,
          at: Date.now(),
        })
      );
      refresh();
    } catch {
      /* Storage denial must not affect navigation. */
    }
  }, [location.href, session?.user?.id, path, refresh]);
  useEffect(() => {
    window.addEventListener(CHECKOUT_INTENT_CHANGED, refresh);
    return () => window.removeEventListener(CHECKOUT_INTENT_CHANGED, refresh);
  }, [refresh]);
  const status = useQuery({
    queryKey: [
      'checkout-recovery',
      session?.user?.id,
      candidate?.intent.sessionId,
    ],
    queryFn: () =>
      apiGet<{ state: string; productId: string }>(
        `/api/payment/recovery?session_id=${encodeURIComponent(candidate!.intent.sessionId)}`
      ),
    enabled: !!candidate,
    staleTime: 0,
    retry: 1,
    retryDelay: 1100,
    refetchOnWindowFocus: true,
  });
  useEffect(() => {
    if (!candidate) {
      setOpen(false);
      return;
    }
    const attempt = () => {
      if (status.isFetching || status.isError || !status.data) return;
      if (['paid', 'closed', 'processing'].includes(status.data.state)) {
        blockCheckoutExitForEntry();
        clearPending();
        setOpen(false);
        setCandidate(null);
        if (status.data.state !== 'processing') clearCheckoutIntent();
        return;
      }
      if (
        open ||
        !['ready', 'expired'].includes(status.data.state) ||
        status.data.productId !== candidate.intent.productId ||
        !available()
      )
        return;
      const pending = session?.user
        ? pendingCandidate(session.user.id, path)
        : null;
      if (!pending || pending.exitAt !== candidate.exitAt) return;
      if (Date.now() - status.dataUpdatedAt > 2000) {
        void status.refetch({ cancelRefetch: false });
        return;
      }
      setOpen(true);
    };
    attempt();
    let focusFrame = 0;
    const focusChanged = () => {
      cancelAnimationFrame(focusFrame);
      focusFrame = requestAnimationFrame(attempt);
    };
    window.addEventListener(RETENTION_AVAILABLE, attempt);
    document.addEventListener('visibilitychange', attempt);
    document.addEventListener('focusout', focusChanged);
    window.addEventListener('pageshow', attempt);
    return () => {
      cancelAnimationFrame(focusFrame);
      window.removeEventListener(RETENTION_AVAILABLE, attempt);
      document.removeEventListener('visibilitychange', attempt);
      document.removeEventListener('focusout', focusChanged);
      window.removeEventListener('pageshow', attempt);
    };
  }, [
    candidate,
    status.data,
    status.isFetching,
    status.isError,
    status.dataUpdatedAt,
    open,
    path,
    session?.user?.id,
  ]);
  const close = useCallback(() => {
    clearPending();
    setOpen(false);
    setCandidate(null);
  }, []);
  useEffect(() => {
    const suppress = () => {
      if (open) {
        clearPending();
        setOpen(false);
        setCandidate(null);
      }
    };
    window.addEventListener(RETENTION_SUPPRESSED, suppress);
    return () => window.removeEventListener(RETENTION_SUPPRESSED, suppress);
  }, [open]);
  if (!open || !candidate || path === '/checkout' || excluded(path))
    return null;
  return (
    <PricingRetention
      key={candidate.exitAt}
      checkoutExit
      onShown={clearPending}
      onDismiss={close}
      onApplyOffer={() => {
        try {
          sessionStorage.setItem(
            RETENTION_KEYS.selectedProduct,
            candidate.intent.productId
          );
        } catch {
          /* Applying the verified offer still works without optional storage. */
        }
        // The user explicitly chose new discounted prices. Keep the original
        // provider session untouched; only stop automatically resuming it.
        clearCheckoutIntent();
        close();
        if (path === '/pricing')
          window.dispatchEvent(new Event(RETENTION_SELECTION_CHANGED));
        else router.push('/pricing');
      }}
    />
  );
}
