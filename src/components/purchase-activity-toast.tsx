import { X } from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import type { PurchaseActivity } from '@/lib/purchase-activity';

import '@/styles/purchase-activity.css';

export function PurchaseActivityToast({
  item,
  verb,
  period,
  time,
  closeLabel,
  onClose,
  paused,
  onPause,
}: {
  item: PurchaseActivity;
  verb: string;
  period: string;
  time: string;
  closeLabel: string;
  onClose: () => void;
  paused: boolean;
  onPause: (value: boolean) => void;
}) {
  return (
    <aside
      className="purchase-receipt"
      data-paused={paused || undefined}
      onMouseEnter={() => onPause(true)}
      onMouseLeave={() => onPause(false)}
      onFocusCapture={() => onPause(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) onPause(false);
      }}
    >
      <svg
        className="purchase-receipt-icon"
        aria-hidden="true"
        width="24"
        height="28"
        viewBox="0 0 24 28"
      >
        <path
          fill="currentColor"
          d="M3 1h18a2 2 0 0 1 2 2v23l-4-3-3.5 3-3.5-3-3.5 3L5 23l-4 3V3a2 2 0 0 1 2-2Z"
        />
        <path
          fill="none"
          stroke="#302319"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="m7 12 3.2 3.2L17 8.5"
        />
      </svg>
      <Link href="/pricing" className="purchase-receipt-message">
        <span role="status" aria-live="polite" aria-atomic="true">
          <strong className="purchase-receipt-name">{item.name}</strong>{' '}
          <span className="purchase-receipt-verb">{verb}</span>{' '}
          <strong className="purchase-receipt-product">{item.product}</strong>{' '}
          <span className="purchase-receipt-period">{period}</span>
        </span>
      </Link>
      <time className="purchase-receipt-time" dateTime={item.paidAt}>
        {time}
      </time>
      <button
        type="button"
        className="purchase-receipt-close"
        onClick={onClose}
        aria-label={closeLabel}
      >
        <X size={14} aria-hidden="true" />
      </button>
    </aside>
  );
}
