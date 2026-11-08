export const PAYMENT_NOTIFICATION_CHANNELS = ['wecom', 'feishu'] as const;
export type PaymentNotificationChannel =
  (typeof PAYMENT_NOTIFICATION_CHANNELS)[number];

export const PAYMENT_NOTIFICATION_TEMPLATE_LIMIT = 350;
export const DEFAULT_PAYMENT_NOTIFICATION_TEMPLATE = `💳 Seedream 收款成功
{订单类型} · {商品名称}
实收：{币种} {实收金额} · 渠道：{支付渠道}
订单号：{订单号}`;

export const PAYMENT_NOTIFICATION_SAMPLE = {
  订单类型: '首次订阅',
  商品名称: 'Pro 月付',
  币种: 'USD',
  实收金额: '9.99',
  支付渠道: 'Stripe',
  订单号: 'DEMO-20261108',
};

export type PaymentNotificationValues = typeof PAYMENT_NOTIFICATION_SAMPLE;

export function renderPaymentNotification(
  template: string | undefined,
  values: PaymentNotificationValues
) {
  return (template?.trim() || DEFAULT_PAYMENT_NOTIFICATION_TEMPLATE).replace(
    /\{([^{}\n]+)\}/g,
    (token, name: keyof PaymentNotificationValues) =>
      Object.hasOwn(values, name) ? values[name] : token
  );
}
