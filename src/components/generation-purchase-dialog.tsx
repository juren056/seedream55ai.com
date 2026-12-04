import { useState, type ReactNode } from 'react';
import type { CheckoutProduct } from '@/types/checkout';

import { estimateQuotedRequests } from '@/lib/quoted-request-estimate';
import { ReferencePrice } from '@/blocks/price-reference';
import { BananaUpgrade } from '@/components/banana-upgrade';

import '@/styles/generation-purchase.css';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  products: CheckoutProduct[];
  monthlyProducts?: CheckoutProduct[];
  recommendedProductId?: string;
  selectedProductId?: string;
  requiredCredits: number;
  balance: number;
  copy: Record<string, string>;
  onSelect: (id: string) => void;
  onCheckout: (id?: string) => void;
  onComparePlans: () => void;
  featuredOffer?: ReactNode;
  purpose?: 'generation' | 'queue' | 'download';
  className?: string;
  statusContent?: ReactNode;
  closeLabel?: string;
};

export function GenerationPurchaseDialog({
  open,
  onOpenChange,
  products,
  monthlyProducts = [],
  recommendedProductId,
  requiredCredits,
  balance,
  copy,
  onSelect,
  onCheckout,
  onComparePlans,
  featuredOffer,
  purpose = 'generation',
  className = '',
  statusContent,
  closeLabel,
}: Props) {
  const [mode, setMode] = useState<'credits' | 'monthly'>('credits');
  const monthly = mode === 'monthly';
  const shown = monthly ? monthlyProducts : products;
  return (
    <BananaUpgrade
      open={open}
      onOpenChange={onOpenChange}
      className={`generation-upgrade ${className}`}
      priceIncludesPeriod
      closeLabel={closeLabel}
      title={copy.purchase_title}
      description={copy.purchase_description}
      plans={shown.map((product, index) => ({
        id: product.productId,
        name: product.productName,
        price: (
          <ReferencePrice
            cents={product.priceInCents}
            period={monthly ? copy.upgrade_month_unit : undefined}
          />
        ),
        credits: product.credits,
        featured: monthly
          ? index === 1
          : product.productId === recommendedProductId,
        detail:
          purpose === 'generation' &&
          !monthly &&
          copy.purchase_request_estimate &&
          estimateQuotedRequests(product.credits, requiredCredits) !== null ? (
            <>
              {estimateQuotedRequests(
                product.credits,
                requiredCredits
              )!.toLocaleString()}{' '}
              {copy.purchase_request_estimate}
            </>
          ) : undefined,
      }))}
      popular={monthly ? copy.upgrade_popular : copy.purchase_recommended}
      creditsLabel={monthly ? copy.upgrade_monthly_credits : copy.credits}
      monthly={copy.upgrade_month_unit}
      billingNote={monthly ? copy.upgrade_billing : copy.purchase_validity}
      features={[copy.upgrade_private, copy.upgrade_refund]}
      choose={copy.purchase_pay}
      unavailable={copy.checking}
      ready={shown.length > 0}
      pending={false}
      regular={copy.upgrade_all_plans}
      skip={copy.upgrade_skip}
      onComparePlans={onComparePlans}
      footerNotice={
        purpose === 'generation' &&
        copy.purchase_estimate_note && (
          <p className="generation-upgrade-estimate">
            {copy.purchase_estimate_note}
          </p>
        )
      }
      onCheckout={(id) => {
        onSelect(id);
        onCheckout(id);
      }}
      context={
        <div className="generation-upgrade-context">
          {purpose === 'generation' && (
            <dl className="generation-upgrade-summary">
              {[
                [copy.purchase_required, requiredCredits],
                [copy.purchase_balance, balance],
                [
                  copy.purchase_shortfall,
                  Math.max(0, requiredCredits - balance),
                ],
              ].map(([label, value], i) => (
                <div key={String(label)} data-shortfall={i === 2 || undefined}>
                  <dt>{label}</dt>
                  <dd>{Number(value).toLocaleString()}</dd>
                </div>
              ))}
            </dl>
          )}
          {featuredOffer && (
            <div className="generation-upgrade-special">{featuredOffer}</div>
          )}
          <div
            className="generation-upgrade-switch"
            role="group"
            aria-label={copy.purchase_choose_pack}
          >
            <button
              type="button"
              aria-pressed={!monthly}
              onClick={() => setMode('credits')}
            >
              {copy.upgrade_credit_packs}
            </button>
            <button
              type="button"
              aria-pressed={monthly}
              onClick={() => setMode('monthly')}
            >
              {copy.upgrade_monthly}
            </button>
          </div>
          {!shown.length &&
            (statusContent ?? <p role="status">{copy.checking}</p>)}
        </div>
      }
    />
  );
}
