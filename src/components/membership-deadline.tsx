import { Clock3, TicketPercent, Zap } from 'lucide-react';

import { offerClock } from '@/lib/welcome-offer';

import '@/styles/membership-deadline.css';

export function MembershipDeadline({
  remainingMs,
  percentOff,
  copy,
  seasonal = false,
}: {
  remainingMs: number;
  percentOff: number;
  seasonal?: boolean;
  copy: {
    title: string;
    description: string;
    remaining: string;
    units: string[];
    discount: string;
    conditions: string;
    accessible: string;
  };
}) {
  const digits = offerClock(remainingMs).split(':');
  return (
    <aside
      className="membership-deadline"
      data-membership-countdown
      data-black-friday={seasonal || undefined}
      aria-label={copy.title}
    >
      <div className="membership-deadline__offer">
        <span className="membership-deadline__seal" aria-hidden="true">
          <TicketPercent size={28} />
        </span>
        <div className="membership-deadline__discount">
          <strong>
            {percentOff}
            <span>%</span>
          </strong>
          <span>{copy.discount}</span>
        </div>
      </div>
      <div className="membership-deadline__message">
        <h3>
          <Zap size={20} aria-hidden="true" />
          {copy.title}
        </h3>
        <p>{copy.description}</p>
        <small>{copy.conditions}</small>
      </div>
      <div className="membership-deadline__clock">
        <p>
          <Clock3 size={15} aria-hidden="true" />
          {copy.remaining}
        </p>
        <div
          className="membership-deadline__digits"
          role="timer"
          aria-live="off"
          aria-label={copy.accessible}
        >
          {digits.map((digit, index) => (
            <div key={index}>
              <strong>{digit}</strong>
              <span>{copy.units[index]}</span>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
