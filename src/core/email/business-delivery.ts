import {
  and,
  asc,
  desc,
  eq,
  gte,
  inArray,
  isNull,
  lte,
  or,
  sql,
} from 'drizzle-orm';

import { db } from '@/core/db';
import { deliverSupportEmail } from '@/core/email/support-delivery';
import { envConfigs } from '@/config';
import { config, credit, order, subscription, user } from '@/config/db/schema';
import { supportEmail } from '@/config/db/support-email-schema';
import { notificationEvent } from '@/config/db/system-notification-schema';
import { getAllConfigs } from '@/modules/config/service';
import { adminOrderSummary } from '@/lib/admin-order-summary';
import {
  businessEmailTemplateKind,
  renderSupportEmailTemplate,
} from '@/lib/support-email-templates';
import { presentSystemNoticeLocalized } from '@/lib/system-notification-presentation';
import {
  noticePayloadSchema,
  type SystemEventType,
} from '@/lib/system-notifications';
import { m } from '@/paraglide/messages.js';
import { locales, type Locale } from '@/paraglide/runtime.js';

export const BUSINESS_EMAIL_TYPES = [
  'account_status',
  'generation_status',
  'payment_received',
  'subscription_changed',
  'ticket_reply',
] as const;
const startKey = 'business_email_enabled_at';
const copy = {
  en: {
    original: 'Original price',
    discount: 'Discount',
    credits: 'Credits granted',
    expiry: 'Credit expiry',
    plan: 'Plan',
    price: 'Subscription price',
    renewal: 'Manage renewal and cancellation using the link below.',
  },
  zh: {
    original: '原价',
    discount: '优惠金额',
    credits: '已发放积分',
    expiry: '积分有效期',
    plan: '方案',
    price: '订阅价格',
    renewal: '请通过下方链接查看续费安排或管理取消。',
  },
  ja: {
    original: '通常価格',
    discount: '割引額',
    credits: '付与済みクレジット',
    expiry: 'クレジット有効期限',
    plan: 'プラン',
    price: '購読料金',
    renewal: '更新の予定や解約は下記のリンクから確認できます。',
  },
  es: {
    original: 'Precio original',
    discount: 'Descuento',
    credits: 'Créditos concedidos',
    expiry: 'Caducidad de créditos',
    plan: 'Plan',
    price: 'Precio de suscripción',
    renewal:
      'Consulta la renovación o gestiona la cancelación mediante el enlace siguiente.',
  },
};
export async function businessEmailStart() {
  const [saved] = await db()
    .select()
    .from(config)
    .where(eq(config.name, startKey))
    .limit(1);
  if (saved?.value) return new Date(saved.value);
  const now = new Date();
  await db()
    .insert(config)
    .values({ name: startKey, value: now.toISOString() })
    .onConflictDoNothing();
  const [row] = await db()
    .select()
    .from(config)
    .where(eq(config.name, startKey))
    .limit(1);
  return new Date(row.value);
}
export function emailLocale(value: string): Locale {
  return locales.includes(value as Locale) ? (value as Locale) : 'en';
}
export async function renderBusinessEmail(
  row: typeof notificationEvent.$inferSelect,
  locale: Locale,
  appName: string,
  appUrl: string,
  recipientName?: string
) {
  const p = noticePayloadSchema.parse(JSON.parse(row.payload));
  const c = copy[locale];
  const result = presentSystemNoticeLocalized(
    {
      id: row.id,
      recipientId: row.recipientId,
      senderId: '',
      title: '',
      body: '',
      createdAt: row.occurredAt.toISOString(),
      readAt: null,
      acknowledgedAt: null,
      appealTicketId: null,
      eventType: row.eventType as SystemEventType,
      payload: p,
    },
    locale,
    'UTC'
  );
  const extra: string[] = [];
  const money = (n: number, currency: string) => {
    const f = new Intl.NumberFormat(locale, { style: 'currency', currency });
    return f.format(n / 10 ** (f.resolvedOptions().maximumFractionDigits ?? 2));
  };
  const date = (d: Date) =>
    new Intl.DateTimeFormat(locale, {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'UTC',
    }).format(d);
  if (row.eventType === 'payment_received') {
    const [o] = await db()
      .select()
      .from(order)
      .where(
        and(
          eq(order.userId, row.recipientId),
          eq(order.orderNo, p.reference || '')
        )
      )
      .limit(1);
    if (o) {
      const s = adminOrderSummary(o);
      extra.push(
        `${c.original}: ${money(s.originalAmount, s.amountCurrency)}`,
        `${c.discount}: ${money(s.discountAmount, s.amountCurrency)}`
      );
      const grants: (typeof credit.$inferSelect)[] = await db()
        .select()
        .from(credit)
        .where(
          and(
            eq(credit.userId, row.recipientId),
            eq(credit.orderNo, o.orderNo),
            eq(credit.transactionType, 'grant')
          )
        );
      if (grants.length) {
        extra.push(
          `${c.credits}: ${grants.reduce((sum, g) => sum + g.credits, 0)}`
        );
        for (const g of grants)
          if (g.expiresAt)
            extra.push(`${c.expiry}: ${g.credits} — ${date(g.expiresAt)}`);
      }
    }
  }
  if (row.eventType === 'subscription_changed') {
    const [s] = await db()
      .select()
      .from(subscription)
      .where(
        and(
          eq(subscription.userId, row.recipientId),
          eq(subscription.subscriptionNo, p.reference || '')
        )
      )
      .limit(1);
    if (s) {
      if (s.planName || s.productName)
        extra.push(`${c.plan}: ${s.planName || s.productName}`);
      if (s.amount != null && s.currency)
        extra.push(`${c.price}: ${money(s.amount, s.currency)}`);
      extra.push(c.renewal);
    }
  }
  const account = ['account_status', 'generation_status'].includes(
    row.eventType
  );
  // Account restrictions can prevent normal login: use the status-access page.
  const destination = account
    ? '/account-status'
    : result.actionHref || '/settings/notifications';
  const kind = businessEmailTemplateKind(row.eventType as SystemEventType, p);
  if (!kind) throw new Error('Unsupported business email type');
  const options = { locale };
  const generic = m['notifications.system.generic']({}, options);
  return renderSupportEmailTemplate({
    kind,
    locale,
    appName,
    appUrl,
    name: recipientName,
    automatic: true,
    actionPath: destination,
    details: [
      m['support_email.templates.zone']({}, options),
      `${m['support_email.templates.event_time']({}, options)}: ${date(row.occurredAt)} (UTC)`,
      account
        ? `${m['support_email.templates.scope']({}, options)}: ${row.eventType === 'account_status' ? m['support_email.templates.account']({}, options) : m['support_email.templates.generation']({}, options)}`
        : '',
      result.body
        .split('\n\n')
        .filter((line) => line !== generic)
        .join('\n\n'),
      ...extra,
    ]
      .filter(Boolean)
      .join('\n\n'),
  });
}

/** Durable claim before sending; ambiguous sends are never retried automatically. */
export async function deliverBusinessEmails(recipientId?: string, limit = 10) {
  const start = await businessEmailStart();
  const settings = await getAllConfigs();
  if (settings.business_email_enabled === 'false') return 0;
  const sender = settings.resend_sender_email?.trim() || '';
  const ready =
    (settings.email_provider || 'resend') === 'resend' &&
    !!settings.resend_api_key &&
    !!sender &&
    !/[\r\n]/.test(sender);
  const rows = await db()
    .select()
    .from(notificationEvent)
    .where(
      and(
        inArray(notificationEvent.eventType, [...BUSINESS_EMAIL_TYPES]),
        gte(notificationEvent.occurredAt, start),
        recipientId
          ? eq(notificationEvent.recipientId, recipientId)
          : undefined,
        sql`NOT EXISTS(SELECT 1 FROM support_email s WHERE s.id = ${notificationEvent.id})`
      )
    )
    .orderBy(asc(notificationEvent.occurredAt), asc(notificationEvent.id))
    .limit(limit);
  for (const row of rows) {
    const [person] = await db()
      .select()
      .from(user)
      .where(eq(user.id, row.recipientId))
      .limit(1);
    const id = row.id;
    const locale = emailLocale(person?.locale || 'en');
    const message = await renderBusinessEmail(
      row,
      locale,
      settings.app_name || envConfigs.app_name,
      settings.app_url || envConfigs.app_url,
      person?.name
    );
    let skip = !person?.emailVerified ? 'recipient_unverified' : null;
    if (['account_status', 'generation_status'].includes(row.eventType)) {
      const [prior] = await db()
        .select()
        .from(notificationEvent)
        .where(
          and(
            eq(notificationEvent.recipientId, row.recipientId),
            eq(notificationEvent.eventType, row.eventType),
            or(
              sql`${notificationEvent.occurredAt} < ${row.occurredAt.getTime()}`,
              and(
                eq(notificationEvent.occurredAt, row.occurredAt),
                sql`${notificationEvent.id} < ${row.id}`
              )
            )
          )
        )
        .orderBy(desc(notificationEvent.occurredAt), desc(notificationEvent.id))
        .limit(1);
      if (prior && prior.occurredAt >= start) {
        const previous = noticePayloadSchema.parse(JSON.parse(prior.payload));
        const current = noticePayloadSchema.parse(JSON.parse(row.payload));
        if (
          previous.status === current.status &&
          previous.until === current.until
        )
          skip = 'duplicate_state';
      }
    }
    await db()
      .insert(supportEmail)
      .values({
        id,
        actorId: `event:${row.id}`,
        actorEmail: `system:${row.eventType}:${row.recipientId}`,
        recipient: person?.email || '',
        sender,
        ...message,
        status: skip ? 'skipped' : 'queued',
        errorCode: skip,
        createdAt: new Date(),
        completedAt: skip ? new Date() : null,
      })
      .onConflictDoNothing();
  }
  if (!ready) return 0;
  const pending = await db()
    .select()
    .from(supportEmail)
    .where(
      and(
        eq(supportEmail.status, 'queued'),
        sql`${supportEmail.actorId} LIKE 'event:%'`,
        or(
          isNull(supportEmail.completedAt),
          lte(supportEmail.completedAt, new Date(Date.now() - 3600000))
        ),
        recipientId
          ? sql`${supportEmail.actorEmail} LIKE ${'%:' + recipientId}`
          : undefined
      )
    )
    .orderBy(asc(supportEmail.createdAt))
    .limit(limit);
  let sent = 0;
  for (const row of pending) {
    const [owner] = await db()
      .select({ email: user.email, verified: user.emailVerified })
      .from(notificationEvent)
      .innerJoin(user, eq(user.id, notificationEvent.recipientId))
      .where(eq(notificationEvent.id, row.id))
      .limit(1);
    if (!owner?.verified || owner.email !== row.recipient) {
      await db()
        .update(supportEmail)
        .set({
          status: 'skipped',
          errorCode: 'recipient_changed',
          completedAt: new Date(),
        })
        .where(
          and(eq(supportEmail.id, row.id), eq(supportEmail.status, 'queued'))
        );
      continue;
    }
    const claimed = await db()
      .update(supportEmail)
      .set({ status: 'sending', sender, completedAt: new Date() })
      .where(
        and(eq(supportEmail.id, row.id), eq(supportEmail.status, 'queued'))
      )
      .returning();
    if (!claimed.length) continue;
    const outcome = await deliverSupportEmail(settings.resend_api_key!, {
      ...row,
      sender,
    });
    await db()
      .update(supportEmail)
      .set({
        ...outcome,
        status: outcome.errorCode === 'http_429' ? 'queued' : outcome.status,
        completedAt: new Date(),
      })
      .where(eq(supportEmail.id, row.id));
    if (outcome.status === 'accepted') sent++;
    if (outcome.errorCode === 'http_429') break;
  }
  return sent;
}
