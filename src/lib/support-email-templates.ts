import { m } from '@/paraglide/messages.js';
import type { Locale } from '@/paraglide/runtime.js';

import type { NoticePayload, SystemEventType } from './system-notifications';

export const supportEmailTemplateKinds = [
  'restored',
  'restricted',
  'purchase',
  'subscription',
  'refund',
  'reply',
  'feedback',
] as const;
export type SupportEmailTemplateKind =
  (typeof supportEmailTemplateKinds)[number];
const bodies = [
  m['support_email.templates.body_0'],
  m['support_email.templates.body_1'],
  m['support_email.templates.body_2'],
  m['support_email.templates.body_3'],
  m['support_email.templates.body_4'],
  m['support_email.templates.body_5'],
  m['support_email.templates.body_6'],
];
const examples = [
  m['support_email.templates.details_0'],
  m['support_email.templates.details_1'],
  m['support_email.templates.details_2'],
  m['support_email.templates.details_3'],
  m['support_email.templates.details_4'],
  m['support_email.templates.details_5'],
  m['support_email.templates.details_6'],
];
const titles = [
  m['support_email.templates.restored'],
  m['support_email.templates.restricted'],
  m['support_email.templates.purchase'],
  m['support_email.templates.subscription'],
  m['support_email.templates.refund'],
  m['support_email.templates.reply'],
  m['support_email.templates.feedback'],
];
const actions = [
  m['support_email.templates.cta_status'],
  m['support_email.templates.cta_status'],
  m['support_email.templates.cta_billing'],
  m['support_email.templates.cta_subscription'],
  m['support_email.templates.cta_credits'],
  m['support_email.templates.cta_support'],
  m['support_email.templates.cta_support'],
];
const paths = [
  '/account-status',
  '/account-status',
  '/settings/payments',
  '/settings/billing',
  '/settings/credits',
  '/settings/tickets',
  '/settings/tickets',
];

/** Only maps templates; it does not enable new automatic email event types. */
export function businessEmailTemplateKind(
  type: SystemEventType,
  payload: NoticePayload
): SupportEmailTemplateKind | undefined {
  if (type === 'account_status' || type === 'generation_status')
    return payload.status === 'active' ? 'restored' : 'restricted';
  if (type === 'payment_received') return 'purchase';
  if (type === 'subscription_changed') return 'subscription';
  if (type === 'credits_refunded') return 'refund';
  if (type === 'ticket_reply') return 'reply';
  if (type === 'feedback_review') return 'feedback';
}

/** Single source for admin examples, drafts and automatic transactional mail. */
export function renderSupportEmailTemplate(input: {
  kind: SupportEmailTemplateKind;
  locale: Locale;
  appName: string;
  appUrl: string;
  details?: string;
  name?: string;
  actionPath?: string;
  automatic?: boolean;
}) {
  const i = supportEmailTemplateKinds.indexOf(input.kind);
  const options = { locale: input.locale };
  const cleanName = input.name?.replace(/[\r\n]/g, ' ').trim();
  const greeting = [m['support_email.templates.hello']({}, options), cleanName]
    .filter(Boolean)
    .join(' ');
  const path = input.actionPath || paths[i];
  // Internal destinations only; never accept arbitrary URLs from event payloads.
  if (!path.startsWith('/') || path.startsWith('//') || /[\\\r\n]/.test(path))
    throw new Error('Invalid email destination');
  const actionUrl = new URL(
    `${input.locale === 'en' ? '' : '/' + input.locale}${path}`,
    new URL(input.appUrl).origin
  ).href;
  return {
    subject: `${input.appName} · ${titles[i]({}, options)}`
      .replace(/[\r\n]/g, ' ')
      .slice(0, 200),
    body: [
      bodies[i](
        { greeting, details: input.details ?? examples[i]({}, options) },
        options
      ),
      `${actions[i]({}, options)}\n${actionUrl}`,
      `${m['support_email.templates.signoff']({}, options)}\n${input.appName} ${m['support_email.templates.team']({}, options)}`,
      m['support_email.templates.security_note']({}, options),
      input.automatic
        ? m['support_email.templates.automatic']({}, options)
        : '',
    ]
      .filter(Boolean)
      .join('\n\n'),
  };
}
