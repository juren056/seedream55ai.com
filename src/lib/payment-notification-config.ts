import {
  PAYMENT_NOTIFICATION_SAMPLE,
  PAYMENT_NOTIFICATION_TEMPLATE_LIMIT,
  type PaymentNotificationChannel,
} from './payment-notification-template';

export const PAYMENT_NOTIFICATION_SETTINGS = {
  wecom: 'payment_notice_wecom_secret',
  feishu: 'payment_notice_feishu_secret',
  sign: 'payment_notice_feishu_signing_secret',
  template: 'payment_notice_template',
} as const;

export function paymentNotificationEndpoint(
  channel: PaymentNotificationChannel,
  value: string
): string {
  const url = URL.parse(value.trim());
  if (
    url &&
    url.protocol === 'https:' &&
    !url.username &&
    !url.password &&
    !url.port &&
    !url.hash
  ) {
    if (
      channel === 'wecom' &&
      url.hostname === 'qyapi.weixin.qq.com' &&
      url.pathname === '/cgi-bin/webhook/send'
    ) {
      const key = url.searchParams.get('key');
      if (
        key &&
        /^[\w-]{16,128}$/.test(key) &&
        [...url.searchParams].length === 1
      ) {
        return `https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=${key}`;
      }
    }
    if (
      channel === 'feishu' &&
      url.hostname === 'open.feishu.cn' &&
      !url.search &&
      /^\/open-apis\/bot\/v2\/hook\/[\w-]{16,128}$/.test(url.pathname)
    ) {
      return `https://open.feishu.cn${url.pathname}`;
    }
  }
  throw new Error(
    channel === 'wecom'
      ? 'Invalid WeCom robot Webhook URL'
      : 'Invalid Feishu robot Webhook URL'
  );
}

export function validatePaymentNotificationSettings(
  configs: Record<string, string>
) {
  const { wecom, feishu, sign, template } = PAYMENT_NOTIFICATION_SETTINGS;
  for (const key of [wecom, feishu, sign, template]) {
    if (configs[key] !== undefined && typeof configs[key] !== 'string') {
      throw new Error('Invalid payment notification setting');
    }
  }
  if (configs[wecom]?.trim())
    paymentNotificationEndpoint('wecom', configs[wecom]);
  if (configs[feishu]?.trim())
    paymentNotificationEndpoint('feishu', configs[feishu]);
  if ((configs[sign]?.length ?? 0) > 256)
    throw new Error('Feishu signing secret is too long');
  const message = configs[template];
  if (message === undefined) return;
  if (message.length > PAYMENT_NOTIFICATION_TEMPLATE_LIMIT)
    throw new Error('Payment notification template is too long');
  for (const [, name] of message.matchAll(/\{([^{}\n]+)\}/g)) {
    if (!Object.hasOwn(PAYMENT_NOTIFICATION_SAMPLE, name))
      throw new Error('Unknown payment notification template variable');
  }
}
