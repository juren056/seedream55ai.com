import { X } from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import { offerClock } from '@/lib/welcome-offer';
import { m } from '@/paraglide/messages.js';
import { useMembershipOffer } from '@/hooks/use-membership-offer';

import '@/styles/membership-offer.css';

export function MembershipOfferBanner({
  onDismiss,
}: {
  onDismiss?: () => void;
}) {
  const { offer, signedIn } = useMembershipOffer();
  if (!offer || offer.state === 'expired') return null;
  return (
    <aside className="membership-offer-banner" aria-label={m['offer.title']()}>
      <Link
        className="membership-offer-content"
        href={signedIn ? '/pricing' : '/sign-in?callbackUrl=%2Fpricing'}
      >
        <strong>{m['offer.ribbon_title']()}</strong>
        {offer.state === 'active' ? (
          <span
            className="membership-offer-clock"
            aria-label={m['offer.remaining']()}
          >
            {offerClock(offer.remainingMs)}
          </span>
        ) : (
          <span className="membership-offer-condition">
            {m['offer.ribbon_condition']()}
          </span>
        )}
        <small>{m['offer.ribbon_exclusion']()}</small>
        <span className="membership-offer-cta">
          {signedIn ? m['offer.ribbon_choose']() : m['offer.ribbon_claim']()}{' '}
          <span aria-hidden="true">→</span>
        </span>
      </Link>
      {onDismiss && (
        <button
          type="button"
          className="membership-offer-close"
          aria-label={m['offer.ribbon_close']()}
          onClick={onDismiss}
        >
          <X size={14} aria-hidden="true" />
        </button>
      )}
    </aside>
  );
}
