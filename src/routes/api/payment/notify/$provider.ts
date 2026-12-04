import { createFileRoute } from '@tanstack/react-router';

import { WaffoWebhookVerificationError } from '@/core/payment/waffo';
import { handleWebhook } from '@/modules/payment/service';
import { respErr, respOk } from '@/lib/resp';

export const Route = createFileRoute('/api/payment/notify/$provider')({
  server: {
    handlers: {
      // Pass the untouched Request through — webhook signature
      // verification needs the raw body.
      POST: async ({ request, params }) => {
        const { provider } = params;

        try {
          const event = await handleWebhook({ req: request, provider });

          console.log(`Payment event [${provider}]: ${event.eventType}`);

          // Alipay expects plain text "success"
          if (provider === 'alipay') {
            return new Response('success', {
              status: 200,
              headers: { 'Content-Type': 'text/plain' },
            });
          }

          // WeChat expects JSON { code, message }
          if (provider === 'wechat') {
            return Response.json({ code: 'SUCCESS', message: 'OK' });
          }

          return respOk();
        } catch (error: any) {
          if (provider === 'waffo') {
            if (error instanceof WaffoWebhookVerificationError) {
              return respErr('Invalid webhook signature or source', {
                status: 401,
              });
            }
            console.error(
              'Waffo webhook failed:',
              error instanceof Error ? error.name : 'unknown'
            );
            return respErr('Webhook handling failed', { status: 503 });
          }
          console.error('webhook error:', error);

          if (provider === 'alipay') {
            return new Response('fail', {
              status: 200,
              headers: { 'Content-Type': 'text/plain' },
            });
          }

          // A non-2xx response tells the provider to retry this event. Returning
          // a JSON error with HTTP 200 would silently lose renewals and refunds.
          return respErr(error.message || 'Webhook handling failed', {
            status: 500,
          });
        }
      },
    },
  },
});
