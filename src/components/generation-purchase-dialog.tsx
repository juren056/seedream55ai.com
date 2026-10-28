import type { CheckoutProduct } from '@/types/checkout';
import { Check, CreditCard, Sparkles } from 'lucide-react';

import { estimateQuotedRequests } from '@/lib/quoted-request-estimate';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  products: CheckoutProduct[];
  recommendedProductId?: string;
  selectedProductId?: string;
  requiredCredits: number;
  balance: number;
  copy: Record<string, string>;
  onSelect: (productId: string) => void;
  onCheckout: () => void;
  onComparePlans: () => void;
};

export function GenerationPurchaseDialog({
  open,
  onOpenChange,
  products,
  recommendedProductId,
  selectedProductId,
  requiredCredits,
  balance,
  copy,
  onSelect,
  onCheckout,
  onComparePlans,
}: Props) {
  const selected = products.find(
    (product) => product.productId === selectedProductId
  );
  const shortfall = Math.max(0, requiredCredits - balance);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-border bg-popover text-popover-foreground max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] overflow-y-auto p-0 shadow-2xl sm:max-w-xl sm:rounded-[1.75rem]">
        <div className="bg-popover px-5 pt-9 pb-6 sm:px-8 sm:pt-10 sm:pb-8">
          <div className="bg-primary text-primary-foreground mb-5 flex size-11 items-center justify-center rounded-full">
            <Sparkles className="size-5" aria-hidden="true" />
          </div>
          <DialogTitle className="text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">
            {copy.purchase_title}
          </DialogTitle>
          <DialogDescription className="text-muted-foreground mt-3 text-sm leading-6 sm:text-base">
            {copy.purchase_description}
          </DialogDescription>

          <dl className="border-border bg-muted/40 mt-6 grid grid-cols-3 overflow-hidden rounded-xl border text-center">
            {[
              [copy.purchase_required, requiredCredits],
              [copy.purchase_balance, balance],
              [copy.purchase_shortfall, shortfall],
            ].map(([label, value], index) => (
              <div
                key={String(label)}
                className={cn(
                  'px-2 py-3',
                  index > 0 && 'border-border border-l'
                )}
              >
                <dt className="text-muted-foreground text-[11px] sm:text-xs">
                  {label}
                </dt>
                <dd className="mt-1 text-lg font-semibold tabular-nums sm:text-xl">
                  {value}
                </dd>
              </div>
            ))}
          </dl>

          <div
            className="mt-6 grid gap-2 sm:grid-cols-3"
            role="radiogroup"
            aria-label={copy.purchase_choose_pack}
          >
            {products.map((product) => {
              const active = product.productId === selectedProductId;
              const recommended = product.productId === recommendedProductId;
              const requests = estimateQuotedRequests(
                product.credits,
                requiredCredits
              );
              return (
                <button
                  key={product.productId}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onSelect(product.productId)}
                  className={cn(
                    'focus-visible:outline-ring relative min-h-24 rounded-xl border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2',
                    active
                      ? 'border-primary bg-primary/10'
                      : 'border-border bg-muted/40 hover:border-primary/40'
                  )}
                >
                  <span className="flex items-start justify-between gap-2">
                    <strong className="text-sm">{product.productName}</strong>
                    {active ? (
                      <Check
                        className="text-primary size-4"
                        aria-hidden="true"
                      />
                    ) : null}
                  </span>
                  <span className="text-primary mt-2 block text-xl font-semibold tabular-nums">
                    ${(product.priceInCents / 100).toFixed(2)}
                  </span>
                  <span className="text-muted-foreground mt-1 block text-xs">
                    {product.credits.toLocaleString()} {copy.credits}
                  </span>
                  {requests !== null && copy.purchase_request_estimate && (
                    <span className="text-muted-foreground mt-2 block text-xs leading-5">
                      {requests.toLocaleString()}{' '}
                      {copy.purchase_request_estimate}
                    </span>
                  )}
                  {recommended ? (
                    <span className="bg-primary text-primary-foreground mt-2 inline-flex rounded-full px-2 py-0.5 text-[9px] font-bold tracking-wide uppercase">
                      {copy.purchase_recommended}
                    </span>
                  ) : null}
                </button>
              );
            })}
            {products.length === 0 ? (
              <p
                className="border-border bg-muted/40 text-muted-foreground col-span-full rounded-xl border px-4 py-5 text-center text-sm"
                role="status"
              >
                {copy.checking}
              </p>
            ) : null}
          </div>

          <p className="text-muted-foreground mt-4 text-xs leading-5">
            {copy.purchase_validity}
          </p>
          {copy.purchase_estimate_note && (
            <p className="text-muted-foreground mt-2 text-xs leading-5">
              {copy.purchase_estimate_note}
            </p>
          )}

          <Button
            type="button"
            className="bg-primary text-primary-foreground hover:bg-primary/90 mt-6 h-12 w-full rounded-full text-base font-semibold"
            disabled={!selected}
            onClick={onCheckout}
          >
            <CreditCard className="size-4" aria-hidden="true" />
            {selected
              ? `${copy.purchase_pay} $${(selected.priceInCents / 100).toFixed(2)}`
              : copy.purchase_pay}
          </Button>
          <button
            type="button"
            className="text-muted-foreground decoration-border hover:text-foreground focus-visible:outline-ring mt-4 w-full text-center text-sm font-medium underline underline-offset-4 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2"
            onClick={onComparePlans}
          >
            {copy.purchase_compare_monthly}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
