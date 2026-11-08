export const PAYMENT_NOTIFICATION_CHANNELS = ['wecom', 'feishu'] as const;
export type PaymentNotificationChannel =
  (typeof PAYMENT_NOTIFICATION_CHANNELS)[number];

export const PAYMENT_NOTIFICATION_TEMPLATE_LIMIT = 350;
export const DEFAULT_PAYMENT_NOTIFICATION_TEMPLATE = `✅ 新订单收款成功
🌐 网站：{网站}
💰 金额：{金额} {币种}
📦 套餐：{商品名称}
🪙 积分：{积分}
🧾 类型：{订单类型}
💳 渠道：{支付渠道}
📧 邮箱：{用户邮箱}
🔖 订单号：{订单号}`;

export const PAYMENT_NOTIFICATION_SAMPLE = {
  网站: 'seedream55ai.com',
  金额: '$10.99',
  积分: '450 Credits',
  订单类型: '积分包购买',
  商品名称: 'Flex Pack',
  币种: 'USD',
  实收金额: '10.99',
  支付渠道: 'Stripe',
  用户邮箱: 'buyer@example.com',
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
