import { eq } from 'drizzle-orm';

import { db } from '@/core/db';
import type { PaymentSession } from '@/core/payment/types';
import { envConfigs } from '@/config';
import { paymentEvent, user } from '@/config/db/schema';
import { getAllConfigs } from '@/modules/config/service';
import { PAYMENT_NOTIFICATION_SETTINGS } from '@/lib/payment-notification-config';
import { sendPaymentNotification } from '@/lib/payment-notification-delivery';
import {
  PAYMENT_NOTIFICATION_CHANNELS,
  type PaymentNotificationChannel,
} from '@/lib/payment-notification-template';

const providers: Record<string, string> = {
  stripe: 'Stripe',
  alipay: '支付宝',
  wechat: '微信支付',
  paypal: 'PayPal',
  creem: 'Creem',
};

async function claimNotification(
  id: string,
  provider: string,
  orderNo: string
) {
  try {
    await db()
      .insert(paymentEvent)
      .values({
        id,
        provider,
        eventType: 'payment_notification',
        status: 'notification_attempted',
        payload: JSON.stringify({ orderNo }),
      });
    return true;
  } catch (error) {
    const [existing] = await db()
      .select({ id: paymentEvent.id })
      .from(paymentEvent)
      .where(eq(paymentEvent.id, id))
      .limit(1);
    if (existing) return false;
    throw error;
  }
}

export async function notifyPaidOrder(input: {
  orderNo: string;
  userId?: string;
  userEmail?: string | null;
  productName: string;
  creditsAmount?: number | null;
  monthlyCredits?: boolean;
  kind: 'subscription' | 'renewal' | 'pack';
  provider: string;
  paymentInfo?: PaymentSession['paymentInfo'];
}) {
  try {
    const configs = await getAllConfigs();
    const active = PAYMENT_NOTIFICATION_CHANNELS.filter((channel) =>
      configs[PAYMENT_NOTIFICATION_SETTINGS[channel]]?.trim()
    );
    if (!active.length) return;

    const { orderNo, productName, provider, paymentInfo, kind } = input;
    const currency = paymentInfo?.paymentCurrency?.toUpperCase() || '';
    const amount = paymentInfo?.paymentAmount;
    const format = /^[A-Z]{3}$/.test(currency)
      ? new Intl.NumberFormat('en-US', { style: 'currency', currency })
      : undefined;
    const digits = format?.resolvedOptions().maximumFractionDigits ?? 2;
    // Stripe represents ISK/UGX with two decimal places in API amounts.
    const unitDigits =
      provider === 'stripe' && ['ISK', 'UGX'].includes(currency) ? 2 : digits;
    const paidAmount =
      typeof amount === 'number' && Number.isSafeInteger(amount) && amount >= 0
        ? amount / 10 ** unitDigits
        : undefined;
    const { creditsAmount } = input;
    let email = input.userEmail?.trim();
    if (!email && input.userId) {
      const [account] = await db()
        .select({ email: user.email })
        .from(user)
        .where(eq(user.id, input.userId))
        .limit(1);
      email = account?.email?.trim();
    }
    const values = {
      网站: URL.parse(envConfigs.app_url)?.hostname || envConfigs.app_name,
      金额:
        paidAmount === undefined
          ? '—'
          : (format?.format(paidAmount) ?? paidAmount.toFixed(digits)),
      积分:
        typeof creditsAmount === 'number' &&
        Number.isSafeInteger(creditsAmount) &&
        creditsAmount >= 0
          ? `${creditsAmount.toLocaleString('en-US')} Credits${input.monthlyCredits ? ' / 月' : ''}`
          : '—',
      订单类型: {
        subscription: '首次订阅',
        renewal: '续费',
        pack: '积分包购买',
      }[kind],
      商品名称: productName || '—',
      币种: currency || '—',
      实收金额: paidAmount?.toFixed(digits) ?? '—',
      支付渠道: providers[provider] || provider,
      用户邮箱: email && !/[\r\n]/.test(email) ? email : '—',
      订单号: orderNo,
    };

    async function deliver(channel: PaymentNotificationChannel) {
      const id = `pay-notice:${channel}:${orderNo}`;
      // Claim before the POST so an ambiguous timeout cannot cause duplicates.
      if (!(await claimNotification(id, provider, orderNo))) return;
      let status = 'notification_sent';
      try {
        await sendPaymentNotification(channel, configs, values);
      } catch {
        status = 'notification_failed';
        console.warn('[payment-notification] delivery failed', {
          channel,
          orderNo,
        });
      }
      await db()
        .update(paymentEvent)
        .set({ status })
        .where(eq(paymentEvent.id, id));
    }

    const outcomes = await Promise.allSettled(active.map(deliver));
    for (const [index, outcome] of outcomes.entries()) {
      if (outcome.status === 'rejected') {
        console.warn('[payment-notification] could not record delivery', {
          channel: active[index],
          orderNo,
        });
      }
    }
  } catch {
    console.warn('[payment-notification] could not prepare delivery', {
      orderNo: input.orderNo,
    });
  }
}
