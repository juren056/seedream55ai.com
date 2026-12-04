import { Link } from '@/core/i18n/navigation';
import type { PublicRestriction } from '@/lib/account-status-view';
import { ApiError } from '@/lib/api-client';
import { m } from '@/paraglide/messages.js';
import { getLocale, localizeHref } from '@/paraglide/runtime.js';
import { useAccountStatus } from '@/hooks/use-account-status';
import {
  AccountStatusCard,
  type StatusCopy,
} from '@/components/account-status-card';

const copy = (): StatusCopy => ({
  account: m['account_status.account'](),
  generation: m['account_status.generation'](),
  active: m['account_status.active'](),
  warned: m['account_status.warned'](),
  restricted: m['account_status.restricted'](),
  suspended: m['account_status.suspended'](),
  banned: m['account_status.banned'](),
  reason: m['account_status.reason'](),
  remaining: m['account_status.remaining'](),
  until: m['account_status.until'](),
  noEnd: m['account_status.no_end'](),
  verifying: m['account_status.verifying'](),
  impact: m['account_status.impact'](),
  accountImpact: m['account_status.account_impact'](),
  generationImpact: m['account_status.generation_impact'](),
  canGenerate: m['account_status.can_generate'](),
  details: m['account_status.details'](),
  appeal: m['account_status.appeal'](),
  refresh: m['account_status.refresh'](),
  checking: m['account_status.checking'](),
  restored: m['account_status.restored'](),
  stale: m['account_status.stale'](),
  reasons: {
    content_policy: m['account_status.reason_content_policy'](),
    repeated_violations: m['account_status.reason_repeated_violations'](),
    account_security: m['account_status.reason_account_security'](),
    abuse: m['account_status.reason_abuse'](),
    payment_review: m['account_status.reason_payment_review'](),
    manual_review: m['account_status.reason_manual_review'](),
  },
});
export function AccountStatusNotice({ detail = false }: { detail?: boolean }) {
  const status = useAccountStatus(detail),
    c = copy(),
    locale = getLocale();
  const unauthorized =
    status.error instanceof ApiError && status.error.message === 'Unauthorized';
  if (!detail && unauthorized)
    return (
      <div className="account-status-notice">
        <p>{m['account_status.verify_identity']()}</p>
        <Link href="/account-status">{c.details}</Link>
      </div>
    );
  if (!detail && !status.data) return null;
  if (detail && (!status.data || unauthorized)) {
    return (
      <div className="account-status-page">
        <h1>{m['account_status.title']()}</h1>
        <p role="status">
          {status.isFetching
            ? c.checking
            : unauthorized
              ? m['account_status.verify_identity']()
              : m['account_status.load_failed']()}
        </p>
        {unauthorized ? (
          <Link href="/sign-in?callbackUrl=%2Faccount-status">
            {m['account_status.sign_in']()}
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => status.refetch()}
            disabled={status.isFetching}
          >
            {c.refresh}
          </button>
        )}
        <a href="mailto:support@seedream55ai.com">{c.appeal}</a>
      </div>
    );
  }
  const data = status.data!;
  const states = [data.account, data.generation];
  const shown = detail ? states : states.filter((s) => s.status !== 'active');
  const remaining = (state: PublicRestriction) => {
    if (!state.until) return c.noEnd;
    const total = Math.ceil((Date.parse(state.until) - status.now) / 60000);
    if (total <= 0) return c.verifying;
    const days = Math.floor(total / 1440),
      hours = Math.floor((total % 1440) / 60),
      minutes = total % 60;
    return days
      ? m['account_status.duration_days']({ days, hours, minutes })
      : hours
        ? m['account_status.duration_hours']({ hours, minutes })
        : m['account_status.duration_minutes']({ minutes });
  };
  if (!detail && !shown.length && !status.restored) return null;
  return (
    <div
      className={detail ? 'account-status-page' : 'account-status-notice'}
      data-account-status
    >
      {detail && (
        <header>
          <h1>{m['account_status.title']()}</h1>
          <p>{m['account_status.intro']()}</p>
          {data.limitedAccess && <p>{m['account_status.limited_access']()}</p>}
        </header>
      )}
      {status.restored && (
        <p role="status" className="account-status-restored">
          {c.restored}
        </p>
      )}
      <p className="mb-3" role="status">
        {data.canGenerate
          ? c.canGenerate
          : m['account_status.current_blocked']()}
      </p>
      {shown.map((state) => (
        <AccountStatusCard
          key={state.scope}
          state={state}
          copy={c}
          remaining={remaining(state)}
          date={
            state.until
              ? new Intl.DateTimeFormat(locale, {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                  timeZoneName: 'short',
                }).format(new Date(state.until))
              : ''
          }
          refreshing={status.isFetching}
          stale={status.isError}
          onRefresh={() => void status.refetch()}
          detailsHref={detail ? undefined : localizeHref('/account-status')}
          appealHref={
            'mailto:support@seedream55ai.com?subject=' +
            encodeURIComponent(
              c.appeal +
                ' · ' +
                (state.scope === 'account' ? c.account : c.generation) +
                ' / ' +
                (c[state.status as 'active'] || c.restricted)
            )
          }
        />
      ))}
      {detail && (
        <footer>
          <p>{m['account_status.appeal_help']()}</p>
          <p>{m['account_status.no_billing_claim']()}</p>
          <Link href="/">{m['account_status.home']()}</Link>
          {data.limitedAccess && (
            <Link href="/sign-in">{m['account_status.sign_in']()}</Link>
          )}
        </footer>
      )}
    </div>
  );
}
