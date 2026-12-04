import { useEffect, useRef, useState } from 'react';
import type { CheckoutProduct } from '@/types/checkout';

import { useSession } from '@/core/auth/client';
import { useRouter } from '@/core/i18n/navigation';
import { apiDownloadBlob } from '@/lib/api-client';
import {
  claimLocalArtworkExport,
  saveArtworkBlob,
} from '@/lib/artwork-download';
import { DOWNLOAD_PAYMENT_REQUIRED } from '@/lib/download-events';
import { localizeNotice } from '@/lib/localized-notice';
import { toast } from '@/lib/toast';
import { m } from '@/paraglide/messages.js';
import { useMembershipOffer } from '@/hooks/use-membership-offer';
import { GenerationPurchaseDialog } from '@/components/generation-purchase-dialog';

import '@/styles/banana-account-shell.css';
import '@/styles/download-payment-prompt.css';

/** One mount for all account/generator download links. Never triggered by a moderation rejection. */
export function DownloadPaymentPrompt() {
  const { data: session } = useSession();
  const [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false);
  const downloading = useRef(false);
  useEffect(() => {
    const show = () => {
      if (session?.user) setOpen(true);
    };
    const click = (event: MouseEvent) => {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        event.defaultPrevented
      )
        return;
      const link =
        event.target instanceof Element
          ? event.target.closest<HTMLAnchorElement>('a[href]')
          : null;
      if (!link) return;
      let url: URL;
      try {
        url = new URL(link.href, location.href);
      } catch {
        return;
      }
      const protectedDownload =
        url.origin === location.origin &&
        /^\/api\/images\/[^/]+\/download$/.test(url.pathname);
      if (!protectedDownload && !link.hasAttribute('data-artwork-download'))
        return;
      event.preventDefault();
      if (downloading.current) return;
      downloading.current = true;
      setBusy(true);
      void apiDownloadBlob(
        protectedDownload ? url.pathname + url.search : url.href
      )
        .then(async (blob) => {
          if (!protectedDownload) await claimLocalArtworkExport();
          saveArtworkBlob(blob, link.download || 'seedream-artwork');
        })
        .catch((error) => {
          if (error?.code !== 40201)
            toast.error(
              localizeNotice(
                error?.message || 'Download failed',
                undefined,
                'error'
              )
            );
        })
        .finally(() => {
          downloading.current = false;
          setBusy(false);
        });
    };
    window.addEventListener(DOWNLOAD_PAYMENT_REQUIRED, show);
    document.addEventListener('click', click, true);
    return () => {
      window.removeEventListener(DOWNLOAD_PAYMENT_REQUIRED, show);
      document.removeEventListener('click', click, true);
    };
  }, [session?.user?.id]);
  useEffect(() => {
    setOpen(false);
  }, [session?.user?.id]);
  return (
    <>
      {busy && (
        <div className="download-progress-notice" role="status">
          {m['download_gate.busy']()}
        </div>
      )}
      {open && <DownloadPurchaseOptions onClose={() => setOpen(false)} />}
    </>
  );
}

/** Reuse the actual generation purchase cards, with download-specific copy and no task cost summary. */
function DownloadPurchaseOptions({ onClose }: { onClose: () => void }) {
  const offers = useMembershipOffer(false);
  const router = useRouter();
  const navigating = useRef(false);
  const products = offers.products ?? [];
  const named = (ids: string[], names: string[]): CheckoutProduct[] =>
    ids.flatMap((id, index) => {
      const product = products.find((p) => p.productId === id);
      return product ? [{ ...product, productName: names[index] }] : [];
    });
  const target = new URL(location.href);
  target.searchParams.delete('generation');
  const returnPath = target.pathname + target.search + target.hash;
  const navigate = async (path: string) => {
    if (navigating.current) return;
    navigating.current = true;
    try {
      await router.push(path);
      onClose();
    } catch {
      navigating.current = false;
      toast.error(m['download_gate.navigation_error']());
    }
  };
  return (
    <GenerationPurchaseDialog
      open
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      purpose="download"
      closeLabel={m['download_gate.dismiss']()}
      className="download-payment-options"
      products={named(
        ['credits_boost', 'credits_flex_v2', 'credits_power_v2'],
        [
          m['landing.pricing.pack_boost'](),
          m['landing.pricing.pack_flex'](),
          m['landing.pricing.pack_power'](),
        ]
      )}
      monthlyProducts={named(
        ['starter_monthly', 'creator_monthly', 'pro_monthly'],
        [
          m['landing.pricing.starter'](),
          m['landing.pricing.creator'](),
          m['landing.pricing.pro'](),
        ]
      )}
      recommendedProductId="credits_flex_v2"
      requiredCredits={0}
      balance={0}
      copy={{
        purchase_title: m['download_gate.title'](),
        purchase_description: m['download_gate.description'](),
        purchase_choose_pack: m['landing.pricing.title'](),
        purchase_validity: m['banana.purchase_validity'](),
        purchase_recommended: m['banana.purchase_recommended'](),
        purchase_pay: m['banana.purchase_pay'](),
        credits: m['nano_site.credits'](),
        checking: m['download_gate.loading'](),
        upgrade_month_unit: m['pricing.unit.month'](),
        upgrade_monthly: m['landing.pricing.monthly'](),
        upgrade_credit_packs: m['landing.pricing.credit_packs'](),
        upgrade_popular: m['landing.pricing.popular'](),
        upgrade_monthly_credits: m['account.upgrade.credits_month'](),
        upgrade_billing: m['landing.pricing.auto_renew_note'](),
        upgrade_private: m['download_gate.feature_access'](),
        upgrade_refund: m['download_gate.feature_no_debit'](),
        upgrade_all_plans: m['account.upgrade.regular'](),
        upgrade_skip: m['download_gate.dismiss'](),
      }}
      statusContent={
        offers.isError ? (
          <div className="download-payment-error" role="alert">
            <p>{m['download_gate.load_error']()}</p>
            <button type="button" onClick={() => void offers.refetch()}>
              {m['common.error.retry']()}
            </button>
          </div>
        ) : undefined
      }
      onSelect={() => {}}
      onCheckout={(id) => {
        if (!id || !products.some((product) => product.productId === id))
          return;
        void navigate(
          `/checkout?product=${encodeURIComponent(id)}&redirect=${encodeURIComponent(returnPath)}`
        );
      }}
      onComparePlans={() =>
        void navigate(`/pricing?redirect=${encodeURIComponent(returnPath)}`)
      }
    />
  );
}
