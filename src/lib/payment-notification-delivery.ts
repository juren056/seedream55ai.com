import { createHmac } from 'node:crypto';

import {
  PAYMENT_NOTIFICATION_SETTINGS,
  paymentNotificationEndpoint,
} from './payment-notification-config';
import {
  renderPaymentNotification,
  type PaymentNotificationChannel,
  type PaymentNotificationValues,
} from './payment-notification-template';

export async function sendPaymentNotification(
  channel: PaymentNotificationChannel,
  configs: Record<string, string>,
  values: PaymentNotificationValues,
  test = false
) {
  const endpoint = paymentNotificationEndpoint(
    channel,
    configs[PAYMENT_NOTIFICATION_SETTINGS[channel]] || ''
  );
  const message = renderPaymentNotification(
    configs[PAYMENT_NOTIFICATION_SETTINGS.template],
    values
  );
  const content = test ? `【测试 · TEST】\n${message}` : message;
  if (new TextEncoder().encode(content).length > 2048)
    throw new Error('Payment notification message is too long');

  const secret = configs[PAYMENT_NOTIFICATION_SETTINGS.sign]?.trim();
  const timestamp = String(Math.floor(Date.now() / 1000));
  const body =
    channel === 'wecom'
      ? { msgtype: 'text', text: { content } }
      : {
          msg_type: 'text',
          content: { text: content },
          ...(secret && {
            timestamp,
            sign: createHmac('sha256', `${timestamp}\n${secret}`).digest(
              'base64'
            ),
          }),
        };

  // Never include an upstream error or URL in logs or the admin response.
  const failure = new Error(
    channel === 'wecom'
      ? 'WeCom rejected the message or could not be reached'
      : 'Feishu rejected the message or could not be reached'
  );
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      redirect: 'manual',
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) throw failure;
    const result = await response.json();
    const code =
      channel === 'wecom'
        ? result?.errcode
        : (result?.code ?? result?.StatusCode);
    if (code !== 0) throw failure;
  } catch {
    throw failure;
  }
}
