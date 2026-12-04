import { z } from 'zod';

export const notificationCategories = [
  'account',
  'billing',
  'tasks',
  'support',
] as const;
export const systemEventTypes = [
  'account_status',
  'generation_status',
  'payment_received',
  'payment_failed',
  'payment_canceled',
  'payment_expired',
  'credits_received',
  'credits_refunded',
  'credits_expiring',
  'subscription_changed',
  'subscription_ending',
  'ticket_reply',
  'feedback_review',
  'task_succeeded',
  'task_failed',
  'security_changed',
] as const;
export type SystemEventType = (typeof systemEventTypes)[number];
export type NotificationCategory = (typeof notificationCategories)[number];
// Only public, typed facts cross the notification boundary. No provider errors,
// administrator notes, prompts, tokens or arbitrary URLs are accepted.
export const noticePayloadSchema = z
  .object({
    grantKind: z
      .enum([
        'registration',
        'google',
        'purchase',
        'subscription',
        'reward',
        'other',
      ])
      .optional(),
    credits: z.number().int().nonnegative().optional(),
    amount: z.number().int().nonnegative().optional(),
    currency: z
      .string()
      .regex(/^[A-Z]{3}$/)
      .optional(),
    until: z.string().datetime().nullable().optional(),
    status: z.string().max(40).optional(),
    reason: z
      .enum([
        'content_policy',
        'repeated_violations',
        'account_security',
        'abuse',
        'payment_review',
        'manual_review',
      ])
      .optional(),
    reference: z.string().max(191).optional(),
    change: z
      .enum([
        'google_linked',
        'google_unlinked',
        'password',
        'email',
        'suspicious_login',
      ])
      .optional(),
  })
  .strict();
export type NoticePayload = z.infer<typeof noticePayloadSchema>;
export type SystemNotice = {
  eventType: SystemEventType;
  category: NotificationCategory;
  priority: 'important' | 'normal';
  payload: NoticePayload;
  sourceId: string;
};
export function eventCategory(type: SystemEventType): NotificationCategory {
  if (
    type.startsWith('account_') ||
    type === 'generation_status' ||
    type === 'security_changed'
  )
    return 'account';
  if (type.startsWith('task_')) return 'tasks';
  if (type === 'ticket_reply' || type === 'feedback_review') return 'support';
  return 'billing';
}
export function noticeDestination(
  event: Pick<SystemNotice, 'eventType' | 'payload'>
) {
  const { eventType: type, payload: p } = event;
  if (type === 'account_status' || type === 'generation_status')
    return '/settings/account-status';
  if (type === 'security_changed') return '/settings/profile';
  if (type === 'ticket_reply' || type === 'feedback_review')
    return (
      '/settings/tickets' +
      (p.reference ? `?ticketId=${encodeURIComponent(p.reference)}` : '')
    );
  if (type.startsWith('subscription_')) return '/settings/billing';
  if (type.startsWith('payment_')) return '/settings/payments';
  if (type.startsWith('task_')) return '/settings/assets';
  return '/settings/credits';
}

export function noticeGrantKind(
  scene: string | null | undefined
):
  | 'registration'
  | 'google'
  | 'purchase'
  | 'subscription'
  | 'reward'
  | 'other' {
  if (scene === 'signup_v2' || scene === 'signup') return 'registration';
  if (scene === 'google_verification_v2') return 'google';
  if (scene === 'payment') return 'purchase';
  if (scene === 'subscription' || scene === 'renewal') return 'subscription';
  if (scene === 'reward') return 'reward';
  return 'other';
}
