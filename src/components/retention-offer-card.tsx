import { ArrowRight, Clock3, X } from 'lucide-react';

import '@/styles/retention-offer-card.css';

/** Offer values and deadline must come from the account's server-side offer. */
export function RetentionOfferCard({
  title,
  gallery,
  description,
  discount,
  discountLabel,
  conditions,
  deadline,
  deadlineLabel,
  primary,
  dismiss,
  busy = false,
  unavailable = false,
  onPrimary,
  onDismiss,
}: {
  title: string;
  gallery?: {
    headline: string;
    caption: string;
    imageAlt: string;
    brand: string;
    logo: string;
  };
  description?: string;
  discount: string;
  discountLabel: string;
  conditions: string;
  deadline?: string;
  deadlineLabel: string;
  primary: string;
  dismiss: string;
  busy?: boolean;
  unavailable?: boolean;
  onPrimary: () => void;
  onDismiss: () => void;
}) {
  return (
    <section
      className={`retention-offer-card${gallery ? 'retention-offer-card--gallery' : ''}`}
      aria-label={title}
      aria-busy={busy || undefined}
      data-purchase-assistance="hint"
      data-purchase-activity-blocker
    >
      {gallery && (
        <div className="retention-offer-card__art">
          <img
            src="/images/offers/retention-creative-city-20261130.webp"
            alt={gallery.imageAlt}
            width={800}
            height={1200}
          />
          <p>{gallery.caption}</p>
        </div>
      )}
      <div className="retention-offer-card__content">
        {gallery && (
          <div className="retention-offer-card__brand">
            <img src={gallery.logo} width={24} height={24} alt="" />
            <span>{gallery.brand}</span>
          </div>
        )}
        <div className="retention-offer-card__heading">
          <h2>{gallery?.headline ?? title}</h2>
        </div>
        <button
          type="button"
          className="retention-offer-card__close"
          aria-label={dismiss}
          onClick={onDismiss}
        >
          <X size={18} aria-hidden="true" />
        </button>
        {description && (
          <p className="retention-offer-card__description">{description}</p>
        )}
        <div className="retention-offer-card__ticket">
          <div className="retention-offer-card__discount">
            <strong>{discount}</strong>
            <span>{discountLabel}</span>
          </div>
          <p>{conditions}</p>
        </div>
        <div className="retention-offer-card__deadline">
          <Clock3 size={16} aria-hidden="true" />
          <span>{deadlineLabel}</span>
          {deadline && (
            <strong role="timer" aria-live="off">
              {deadline}
            </strong>
          )}
        </div>
        <button
          type="button"
          className="retention-offer-card__primary"
          disabled={busy || unavailable}
          onClick={onPrimary}
        >
          {primary}
          <ArrowRight size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="retention-offer-card__dismiss"
          onClick={onDismiss}
        >
          {dismiss}
        </button>
      </div>
    </section>
  );
}
