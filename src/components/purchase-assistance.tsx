import type { ReactNode } from 'react';
import { ArrowRight, LifeBuoy, PackageOpen, RotateCcw, X } from 'lucide-react';

import { cn } from '@/lib/utils';

import '@/styles/purchase-assistance.css';

export function PurchaseAssistance({
  title,
  description,
  detail,
  primary,
  secondary,
  help,
  onPrimary,
  onSecondary,
  onDismiss,
  dismiss,
  busy,
  floating = false,
}: {
  title: string;
  description: string;
  detail?: ReactNode;
  primary?: string;
  secondary?: string;
  help?: ReactNode;
  onPrimary?: () => void;
  onSecondary?: () => void;
  onDismiss?: () => void;
  dismiss: string;
  busy?: boolean;
  floating?: boolean;
}) {
  return (
    <section
      className={cn(
        'purchase-assistance',
        floating && 'purchase-assistance--floating'
      )}
      aria-label={title}
      data-purchase-assistance={floating ? 'hint' : 'recovery'}
      data-purchase-activity-blocker={floating || undefined}
    >
      <div className="purchase-assistance-icon" aria-hidden="true">
        {floating ? <PackageOpen size={22} /> : <RotateCcw size={22} />}
      </div>
      <div className="purchase-assistance-content">
        <h2>{title}</h2>
        <p>{description}</p>
        {detail && <div className="purchase-assistance-detail">{detail}</div>}
        <div className="purchase-assistance-actions">
          {primary && onPrimary && (
            <button
              type="button"
              className="purchase-assistance-primary"
              disabled={busy}
              onClick={onPrimary}
            >
              {primary}
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          )}
          {secondary && onSecondary && (
            <button type="button" disabled={busy} onClick={onSecondary}>
              {secondary}
            </button>
          )}
        </div>
        {help && (
          <div className="purchase-assistance-help">
            <LifeBuoy size={14} aria-hidden="true" />
            {help}
          </div>
        )}
      </div>
      {onDismiss && (
        <button
          type="button"
          className="purchase-assistance-close"
          aria-label={dismiss}
          onClick={onDismiss}
        >
          <X size={17} aria-hidden="true" />
        </button>
      )}
    </section>
  );
}
