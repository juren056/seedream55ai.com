import { useId, type ReactNode } from 'react';
import {
  ArrowRight,
  Check,
  Crown,
  Gift,
  LoaderCircle,
  Palette,
  Sparkles,
  X,
} from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';

export type UpgradePlan = {
  id: string;
  name: string;
  price: ReactNode;
  credits: number;
  featured: boolean;
  detail?: ReactNode;
};
export function BananaUpgrade({
  open,
  onOpenChange,
  title,
  description,
  plans,
  popular,
  creditsLabel,
  monthly,
  billingNote,
  features,
  choose,
  unavailable,
  ready,
  pending,
  regular,
  skip,
  onCheckout,
  currencyNotice,
  priceIncludesPeriod = false,
  context,
  className = '',
  onComparePlans,
  footerNotice,
  closeLabel,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  plans: UpgradePlan[];
  popular: string;
  creditsLabel: string;
  monthly: string;
  billingNote: string;
  features: string[];
  choose: string;
  unavailable: string;
  ready: boolean;
  pending: boolean;
  regular: string;
  skip: string;
  onCheckout: (id: string) => void;
  currencyNotice?: ReactNode;
  priceIncludesPeriod?: boolean;
  context?: ReactNode;
  className?: string;
  onComparePlans?: () => void;
  footerNotice?: ReactNode;
  closeLabel?: string;
}) {
  const headingId = useId();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={`banana-account banana-upgrade-dialog ${className}`}
        showCloseButton={!closeLabel}
      >
        {closeLabel && (
          <button
            type="button"
            data-slot="dialog-close"
            aria-label={closeLabel}
            className="absolute top-2 right-2 grid place-items-center rounded-lg"
            onClick={() => onOpenChange(false)}
          >
            <X size={18} aria-hidden />
          </button>
        )}
        <div className="banana-upgrade-heading">
          <span className="banana-upgrade-icon" aria-hidden="true">
            <Gift size={20} />
          </span>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </div>
        {currencyNotice}
        {context}
        <div className="banana-upgrade-grid">
          {plans.map((plan, index) => (
            <article
              key={plan.id}
              data-plan-tone={index % 3}
              className={`banana-upgrade-card ${plan.featured ? 'banana-upgrade-card--popular' : ''}`}
            >
              <div className="banana-upgrade-card-inner">
                <div className="banana-upgrade-card-heading">
                  <div className="banana-upgrade-plan-name">
                    <span
                      className="banana-upgrade-plan-icon"
                      aria-hidden="true"
                    >
                      {index === 0 ? (
                        <Sparkles size={20} />
                      ) : index === 1 ? (
                        <Palette size={20} />
                      ) : (
                        <Crown size={20} />
                      )}
                    </span>
                    <h3 id={`${headingId}-${index}`}>{plan.name}</h3>
                  </div>
                  {plan.featured && (
                    <span className="banana-upgrade-popular">{popular}</span>
                  )}
                </div>
                <p className="banana-upgrade-price">
                  <strong>{plan.price}</strong>
                  {!priceIncludesPeriod && <span>/ {monthly}</span>}
                </p>
                <p className="banana-upgrade-credit-amount">
                  <strong>{plan.credits.toLocaleString()}</strong>{' '}
                  <span>{creditsLabel}</span>
                </p>
                <p className="banana-upgrade-billing">{billingNote}</p>
                {plan.detail && (
                  <div className="generation-upgrade-estimate">
                    {plan.detail}
                  </div>
                )}
                <button
                  type="button"
                  aria-labelledby={`${headingId}-${index}-choose ${headingId}-${index}`}
                  aria-busy={pending || undefined}
                  disabled={!ready || pending}
                  onClick={() => onCheckout(plan.id)}
                  className={plan.featured ? 'banana-account-primary' : ''}
                >
                  <span id={`${headingId}-${index}-choose`}>
                    {ready ? choose : unavailable}
                  </span>
                  {pending ? (
                    <LoaderCircle
                      size={16}
                      className="banana-upgrade-spinner"
                      aria-hidden="true"
                    />
                  ) : ready ? (
                    <ArrowRight size={16} aria-hidden="true" />
                  ) : null}
                </button>
              </div>
            </article>
          ))}
        </div>
        <ul className="banana-upgrade-features">
          {features.map((feature) => (
            <li key={feature}>
              <Check size={16} aria-hidden="true" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
        {footerNotice}
        <div className="banana-upgrade-footer">
          <Link
            href="/pricing"
            onClick={(event) => {
              if (onComparePlans) {
                event.preventDefault();
                onComparePlans();
              } else onOpenChange(false);
            }}
          >
            {regular} <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <button type="button" onClick={() => onOpenChange(false)}>
            {skip}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
