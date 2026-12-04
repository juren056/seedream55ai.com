import { useId } from 'react';
import { Clock3, ShieldAlert, ShieldCheck } from 'lucide-react';

import type {
  PublicRestriction,
  PublicStatusReason,
} from '@/lib/account-status-view';

export type StatusCopy = {
  account: string;
  generation: string;
  active: string;
  warned: string;
  restricted: string;
  suspended: string;
  banned: string;
  reason: string;
  remaining: string;
  until: string;
  noEnd: string;
  verifying: string;
  impact: string;
  accountImpact: string;
  generationImpact: string;
  canGenerate: string;
  details: string;
  appeal: string;
  refresh: string;
  checking: string;
  restored: string;
  stale: string;
  reasons: Record<PublicStatusReason, string>;
};
export function AccountStatusCard({
  state,
  copy,
  remaining,
  date,
  refreshing,
  stale,
  onRefresh,
  detailsHref,
  appealHref,
}: {
  state: PublicRestriction;
  copy: StatusCopy;
  remaining: string;
  date: string;
  refreshing: boolean;
  stale: boolean;
  onRefresh: () => void;
  detailsHref?: string;
  appealHref: string;
}) {
  const id = useId(),
    normal = state.status === 'active',
    warned = state.status === 'warned';
  const Icon = normal ? ShieldCheck : warned ? Clock3 : ShieldAlert;
  return (
    <section
      className="account-status-card"
      data-tone={normal ? 'normal' : warned ? 'warning' : 'restricted'}
      aria-labelledby={id}
    >
      <Icon aria-hidden="true" className="account-status-card__icon" />
      <div className="account-status-card__body">
        <h2 id={id}>
          {state.scope === 'account' ? copy.account : copy.generation} ·{' '}
          {copy[state.status as 'active'] || copy.restricted}
        </h2>
        {!normal && (
          <p>
            {copy.reason}：{copy.reasons[state.reason]}
          </p>
        )}
        <p>
          {copy.impact}：
          {state.scope === 'account'
            ? copy.accountImpact
            : copy.generationImpact}
        </p>
        {!normal && !warned && (
          <dl>
            <div>
              <dt>{copy.remaining}</dt>
              <dd aria-live="off">{remaining}</dd>
            </div>
            <div>
              <dt>{copy.until}</dt>
              <dd>{date || copy.noEnd}</dd>
            </div>
          </dl>
        )}
        {stale && <p role="status">{copy.stale}</p>}
        <div className="account-status-card__actions">
          {detailsHref && <a href={detailsHref}>{copy.details}</a>}
          {!normal && <a href={appealHref}>{copy.appeal}</a>}
          <button type="button" onClick={onRefresh} disabled={refreshing}>
            {refreshing ? copy.checking : copy.refresh}
          </button>
        </div>
      </div>
    </section>
  );
}
