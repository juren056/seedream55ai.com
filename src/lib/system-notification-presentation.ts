import { m } from '@/paraglide/messages.js';
import { getLocale, type Locale } from '@/paraglide/runtime.js';

import { noticeDestination } from './system-notifications';
import type { NotificationView } from './user-notifications';

const labels = {
  expiry_date: m['notifications.system.expiry_date'],
  restore_date: m['notifications.system.restore_date'],
  period_date: m['notifications.system.period_date'],

  grant_registration: m['notifications.system.grant_registration'],
  grant_google: m['notifications.system.grant_google'],
  grant_purchase: m['notifications.system.grant_purchase'],
  grant_subscription: m['notifications.system.grant_subscription'],
  grant_reward: m['notifications.system.grant_reward'],
  grant_other: m['notifications.system.grant_other'],
  state_pending_cancel: m['notifications.system.state_pending_cancel'],
  state_incomplete: m['notifications.system.state_incomplete'],
  state_incomplete_expired: m['notifications.system.state_incomplete_expired'],

  all: m['notifications.system.all'],
  unread_filter: m['notifications.system.unread_filter'],
  account: m['notifications.system.account'],
  billing: m['notifications.system.billing'],
  tasks: m['notifications.system.tasks'],
  support: m['notifications.system.support'],
  view_record: m['notifications.system.view_record'],
  account_status: m['notifications.system.account_status'],
  generation_status: m['notifications.system.generation_status'],
  payment_received: m['notifications.system.payment_received'],
  payment_failed: m['notifications.system.payment_failed'],
  payment_canceled: m['notifications.system.payment_canceled'],
  payment_expired: m['notifications.system.payment_expired'],
  credits_received: m['notifications.system.credits_received'],
  credits_refunded: m['notifications.system.credits_refunded'],
  credits_expiring: m['notifications.system.credits_expiring'],
  subscription_changed: m['notifications.system.subscription_changed'],
  subscription_ending: m['notifications.system.subscription_ending'],
  ticket_reply: m['notifications.system.ticket_reply'],
  feedback_review: m['notifications.system.feedback_review'],
  task_succeeded: m['notifications.system.task_succeeded'],
  task_failed: m['notifications.system.task_failed'],
  security_changed: m['notifications.system.security_changed'],
  amount: m['notifications.system.amount'],
  credits: m['notifications.system.credits'],
  until: m['notifications.system.until'],
  status: m['notifications.system.status'],
  reference: m['notifications.system.reference'],
  generic: m['notifications.system.generic'],
  refund_note: m['notifications.system.refund_note'],
  no_auto: m['notifications.system.no_auto'],
  renewal: m['notifications.system.renewal'],
  google_linked: m['notifications.system.google_linked'],
  google_unlinked: m['notifications.system.google_unlinked'],
  password: m['notifications.system.password'],
  email: m['notifications.system.email'],
  suspicious_login: m['notifications.system.suspicious_login'],
  state_active: m['notifications.system.state_active'],
  state_warned: m['notifications.system.state_warned'],
  state_restricted: m['notifications.system.state_restricted'],
  state_suspended: m['notifications.system.state_suspended'],
  state_banned: m['notifications.system.state_banned'],
  state_canceled: m['notifications.system.state_canceled'],
  state_trialing: m['notifications.system.state_trialing'],
  state_past_due: m['notifications.system.state_past_due'],
  state_unpaid: m['notifications.system.state_unpaid'],
  state_expired: m['notifications.system.state_expired'],
  state_rewarded: m['notifications.system.state_rewarded'],
  state_rejected: m['notifications.system.state_rejected'],
  state_needs_changes: m['notifications.system.state_needs_changes'],
};
export function noticeLabel(
  key: string,
  value = '',
  locale: Locale = getLocale()
) {
  const fn = labels[key as keyof typeof labels];
  return fn
    ? (fn as (p: { value: string }, options: { locale: Locale }) => string)(
        { value },
        { locale }
      )
    : m['notifications.system.generic']({}, { locale });
}
export function presentSystemNotice(n: NotificationView) {
  return presentSystemNoticeLocalized(n);
}
export function presentSystemNoticeLocalized(
  n: NotificationView,
  locale: Locale = getLocale(),
  timeZone?: string
): NotificationView & { actionHref?: string } {
  if (!n.eventType || !n.payload) return n;
  const label = (key: string, value = '') => noticeLabel(key, value, locale);
  const p = n.payload,
    lines: string[] = [];
  const status = p.status ? label('state_' + p.status) : '';
  if (p.status) lines.push(label('status', status));
  if (p.reason && p.status !== 'active') {
    const reasons = {
      content_policy: m['account_status.reason_content_policy'],
      repeated_violations: m['account_status.reason_repeated_violations'],
      account_security: m['account_status.reason_account_security'],
      abuse: m['account_status.reason_abuse'],
      payment_review: m['account_status.reason_payment_review'],
      manual_review: m['account_status.reason_manual_review'],
    };
    lines.push(reasons[p.reason]({}, { locale }));
  }
  if (p.amount !== undefined && p.currency) {
    // Stripe amounts are minor units, including zero-decimal currencies.
    const formatter = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: p.currency,
    });
    const digits = formatter.resolvedOptions().maximumFractionDigits ?? 2;
    lines.push(label('amount', formatter.format(p.amount / 10 ** digits)));
  }
  if (p.grantKind) lines.push(label('grant_' + p.grantKind));
  if (p.credits !== undefined)
    lines.push(
      label('credits', new Intl.NumberFormat(locale).format(p.credits))
    );
  if (p.until)
    lines.push(
      label(
        n.eventType.startsWith('credits_')
          ? 'expiry_date'
          : ['account_status', 'generation_status'].includes(n.eventType)
            ? 'restore_date'
            : 'period_date',
        new Intl.DateTimeFormat(locale, {
          dateStyle: 'medium',
          timeStyle: 'short',
          timeZoneName: undefined,
          timeZone,
        }).format(new Date(p.until))
      )
    );
  else if (
    ['account_status', 'generation_status'].includes(n.eventType) &&
    ['banned', 'restricted', 'suspended'].includes(p.status || '')
  )
    lines.push(label('no_auto'));
  if (p.change) lines.push(label(p.change));
  if (n.eventType === 'credits_refunded') lines.push(label('refund_note'));
  if (n.eventType === 'subscription_ending') lines.push(label('renewal'));
  if (p.reference) lines.push(label('reference', p.reference));
  lines.push(label('generic'));
  return {
    ...n,
    title: label(n.eventType),
    body: lines.join('\n\n'),
    actionHref: noticeDestination({ eventType: n.eventType, payload: p }),
  };
}
