import { useEffect, useState, type ReactNode } from 'react';
import { ArrowRight, X, Zap } from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import { offerClock } from '@/lib/welcome-offer';
import { m } from '@/paraglide/messages.js';
import { useBlackFridayPresentation } from '@/hooks/use-black-friday-presentation';
import type { useMembershipOffer } from '@/hooks/use-membership-offer';

import '@/styles/membership-offer.css';
import '@/styles/black-friday.css';

const restoreRibbonDismissal = `try{if(sessionStorage.getItem('seedream:welcome-offer:ribbon-dismissed:v1')==='1')document.documentElement.setAttribute('data-welcome-ribbon-dismissed','')}catch{}`;

export function MembershipOfferBanner({
  onDismiss,
  dismissed,
  dismissalReady,
  campaign,
  offer,
  signedIn,
}: {
  onDismiss: () => void;
  dismissed: boolean;
  dismissalReady: boolean;
  campaign?: ReactNode;
  offer: ReturnType<typeof useMembershipOffer>['offer'];
  signedIn: boolean;
}) {
  const membership = Boolean(offer && offer.state !== 'expired');
  const blackFriday = useBlackFridayPresentation();
  const multiple = Boolean(campaign && membership);
  const [selected, setSelected] = useState(0);
  const [manual, setManual] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const motion = () => setReduceMotion(media.matches);
    const visibility = () => setHidden(document.hidden);
    motion();
    visibility();
    media.addEventListener('change', motion);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      media.removeEventListener('change', motion);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, []);
  useEffect(() => {
    if (
      !multiple ||
      manual ||
      hovered ||
      focused ||
      reduceMotion ||
      hidden ||
      dismissed
    )
      return;
    const timer = window.setInterval(
      () => setSelected((value) => 1 - value),
      3000
    );
    return () => window.clearInterval(timer);
  }, [multiple, manual, hovered, focused, reduceMotion, hidden, dismissed]);
  const showMembership = membership && (!campaign || selected === 1);
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: restoreRibbonDismissal }} />
      <div
        className="nov-promo-slot"
        data-dismissed={dismissed || undefined}
        data-dismissal-ready={dismissalReady || undefined}
        inert={dismissed || undefined}
      >
        <aside
          className="membership-offer-banner"
          data-image-pack
          data-carousel
          data-black-friday={(blackFriday && showMembership) || undefined}
          aria-label={m['campaign.label']()}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onFocusCapture={() => setFocused(true)}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget))
              setFocused(false);
          }}
        >
          <div className="membership-offer-ribbon-inner">
            <div
              className="campaign-controls"
              role="group"
              aria-label={m['campaign.switch']()}
            >
              {multiple &&
                [m['seedream_pack.public_title'](), m['offer.title']()].map(
                  (label, index) => (
                    <button
                      key={index}
                      type="button"
                      aria-label={label}
                      title={m['campaign.manual']()}
                      aria-pressed={(showMembership ? 1 : 0) === index}
                      onClick={() => {
                        setManual(true);
                        setSelected(index);
                      }}
                    >
                      <span />
                    </button>
                  )
                )}
            </div>
            <div className="campaign-slides">
              {campaign && (
                <div
                  className="campaign-slide"
                  data-active={!showMembership || undefined}
                  aria-hidden={showMembership}
                  inert={showMembership || undefined}
                >
                  {campaign}
                </div>
              )}
              {membership && (
                <div
                  className="campaign-slide"
                  data-active={showMembership || undefined}
                  aria-hidden={!showMembership}
                  inert={!showMembership || undefined}
                >
                  <Link
                    className="campaign-membership"
                    href={
                      signedIn ? '/pricing' : '/sign-in?callbackUrl=%2Fpricing'
                    }
                  >
                    <strong>
                      <Zap size={16} fill="currentColor" aria-hidden="true" />
                      {blackFriday
                        ? m['black_friday.ribbon']()
                        : m['offer.ribbon_title']()}
                    </strong>
                    {signedIn && offer?.state === 'active' && (
                      <span
                        className="campaign-clock"
                        aria-label={m['offer.remaining']()}
                      >
                        {offerClock(offer.remainingMs)}
                      </span>
                    )}
                    <span className="campaign-action">
                      <span>
                        {signedIn
                          ? m['offer.ribbon_choose']()
                          : m['offer.ribbon_claim']()}
                      </span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </span>
                  </Link>
                </div>
              )}
            </div>
            <button
              type="button"
              className="membership-offer-close"
              aria-label={m['campaign.close']()}
              onClick={onDismiss}
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        </aside>
      </div>
    </>
  );
}
