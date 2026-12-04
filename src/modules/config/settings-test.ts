/**
 * Server-side runner for settings tests.
 *
 * Safe side effects only: no orders are persisted, no webhooks fire —
 * just raw provider SDK calls to prove credentials work.
 *
 * Spec data lives in ./settings-test-specs so the client bundle can
 * import it without pulling provider SDKs.
 */

import { checkApineedConnection } from '@/core/ai/apineed-connection';
import { FalProvider } from '@/core/ai/fal';
import { KieImageProvider } from '@/core/ai/kie-image';
import { ReplicateProvider } from '@/core/ai/replicate';
import { moderateWithSeeAPI } from '@/core/ai/seeapi-moderation';
import { AIMediaType } from '@/core/ai/types';
import { ResendProvider } from '@/core/email/resend';
import {
  AlipayProvider,
  CreemProvider,
  PayPalProvider,
  StripeProvider,
  WaffoProvider,
  WechatPayProvider,
} from '@/core/payment';
import { PaymentType, type PaymentOrder } from '@/core/payment/types';
import { R2Provider } from '@/core/storage/r2';
import { envConfigs } from '@/config';
import { getUniSeq } from '@/lib/hash';
import {
  seeapiModerationConfig,
  validateImageModerationSettings,
} from '@/lib/image-moderation-config';
import { readWaffoConfig } from '@/lib/waffo-config';

import type { TestResult } from './settings-test-specs';

export { getTestSpec, getTestableGroups } from './settings-test-specs';
export type { TestField, TestSpec, TestResult } from './settings-test-specs';

export async function runTest(
  group: string,
  inputs: Record<string, string>,
  configs: Record<string, string>
): Promise<TestResult> {
  try {
    switch (group) {
      case 'seeapi': {
        validateImageModerationSettings(configs);
        const options = seeapiModerationConfig({
          ...configs,
          content_safety_seeapi_enabled: 'true',
        });
        if (!options)
          return { success: false, message: 'Missing config: seeapi_api_key' };
        const imageUrl = inputs.imageUrl?.trim();
        if (!imageUrl)
          return {
            success: false,
            message: 'Image URL is required / 请填写图片 URL',
          };
        const result = await moderateWithSeeAPI({
          ...options,
          imageUrls: [imageUrl],
        });
        return {
          success: result.decision !== 'review',
          message:
            result.decision === 'review'
              ? `SeeAPI review unavailable / 审核不可用: ${result.reasonCode}`
              : result.decision === 'block'
                ? 'Connected: image flagged / 已连接：图片命中 NSFW'
                : 'Connected: image passed / 已连接：图片审核通过',
          details: {
            Decision: result.decision,
            Model: result.detectorVersion,
            Categories: JSON.stringify(result.labels || {}),
          },
        };
      }
      case 'resend':
        return await testResend(inputs, configs);
      case 'stripe':
        return await testStripe(inputs, configs);
      case 'waffo': {
        const waffo = readWaffoConfig(configs);
        if (!waffo)
          return {
            success: false,
            message:
              'Check the Waffo merchant ID, store ID and PEM private key.',
          };
        try {
          await new WaffoProvider(waffo).checkConnection();
          return {
            success: true,
            message: 'Waffo store connection verified (read-only).',
          };
        } catch {
          return {
            success: false,
            message:
              'Waffo store connection failed. Check the private key and store access.',
          };
        }
      }
      case 'creem':
        return await testCreem(inputs, configs);
      case 'paypal':
        return await testPaypal(inputs, configs);
      case 'alipay':
        return await testAlipay(inputs, configs);
      case 'wechat':
        return await testWechat(inputs, configs);
      case 'r2':
        return await testR2(inputs, configs);
      case 'openai':
        return await testOpenAI(inputs, configs);
      case 'anthropic':
        return await testAnthropic(inputs, configs);
      case 'replicate':
        return await testReplicate(inputs, configs);
      case 'apineed': {
        const missing = need(configs, ['apineed_api_key']);
        if (missing) return { success: false, message: missing };
        const result = await checkApineedConnection(configs.apineed_api_key);
        return {
          success: true,
          message:
            'APINeed credentials verified using the read-only model catalog. No generation submitted; model switching is not enabled.',
          details: { models: String(result.modelCount) },
        };
      }
      case 'kie': {
        const missing = need(configs, ['kie_api_key']);
        if (missing) return { success: false, message: missing };
        const credits = await new KieImageProvider({
          apiKey: configs.kie_api_key,
        }).balance();
        return {
          success: true,
          message:
            'Kie API connected. Read-only balance check; no generation submitted.',
          details: { credits: String(credits) },
        };
      }
      case 'fal':
        return await testFal(inputs, configs);
      default:
        return { success: false, message: `No test available for "${group}"` };
    }
  } catch (error: any) {
    return {
      success: false,
      message: error?.message || 'Test failed with unknown error',
    };
  }
}

function need(configs: Record<string, string>, keys: string[]): string | null {
  const missing = keys.filter((k) => !configs[k]);
  return missing.length ? `Missing config: ${missing.join(', ')}` : null;
}

function configuredAppName(configs: Record<string, string>) {
  return configs.app_name || envConfigs.app_name;
}

function configuredSuccessUrl(group: string, configs: Record<string, string>) {
  return `${configs.app_url || envConfigs.app_url || 'http://localhost:3000'}/admin/settings?test=${group}`;
}

// --- Resend ---------------------------------------------------------------

async function testResend(
  inputs: Record<string, string>,
  configs: Record<string, string>
): Promise<TestResult> {
  const missing = need(configs, ['resend_api_key', 'resend_sender_email']);
  if (missing) return { success: false, message: missing };

  const provider = new ResendProvider({
    apiKey: configs.resend_api_key,
    defaultFrom: configs.resend_sender_email,
  });

  const result = await provider.sendEmail({
    to: inputs.to,
    subject: `[${configuredAppName(configs)}] Test email`,
    text: `This is a test email from ${configuredAppName(configs)} admin settings. If you received it, Resend is configured correctly.`,
  });

  if (!result.success) {
    return { success: false, message: result.error || 'Send failed' };
  }

  return {
    success: true,
    message: 'Email sent successfully',
    details: result.messageId ? { 'Message ID': result.messageId } : undefined,
  };
}

// --- Stripe ---------------------------------------------------------------

async function testStripe(
  inputs: Record<string, string>,
  configs: Record<string, string>
): Promise<TestResult> {
  const key = configs.stripe_secret_key || configs.stripe_api_key;
  if (!key)
    return { success: false, message: 'Missing config: stripe_secret_key' };

  if (inputs.action === 'health') {
    const read = async (path: string) => {
      const response = await fetch(`https://api.stripe.com/v1/${path}`, {
        headers: { Authorization: `Bearer ${key}` },
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok)
        throw new Error(
          `Stripe read-only check failed (HTTP ${response.status})`
        );
      return response.json();
    };
    const [account, hooks] = await Promise.all([
      read('account'),
      read('webhook_endpoints?limit=100'),
    ]);
    const expected = new URL(
      '/api/payment/notify/stripe',
      configs.app_url || envConfigs.app_url
    ).href;
    const requiredGroups = [
      ['checkout.session.completed'],
      ['checkout.session.expired'],
      ['payment_intent.payment_failed'],
      ['payment_intent.canceled'],
      ['invoice.payment_succeeded', 'invoice.paid', 'invoice_payment.paid'],
      ['invoice.payment_failed'],
      ['customer.subscription.updated'],
      ['customer.subscription.deleted'],
      ['charge.refunded'],
      ['charge.dispute.created'],
      ['charge.dispute.closed'],
    ];
    if (configs.stripe_managed_payments_tax_code?.trim()) {
      requiredGroups.push(
        ['checkout.session.async_payment_succeeded'],
        ['checkout.session.async_payment_failed']
      );
    }
    const live = /^(sk|rk)_live_/.test(key);
    const endpoints = (hooks.data || []) as Array<{
      url: string;
      status: string;
      livemode: boolean;
      enabled_events: string[];
    }>;
    const matching = endpoints.filter(
      (endpoint) =>
        endpoint.url === expected &&
        endpoint.status === 'enabled' &&
        endpoint.livemode === live
    );
    const missingFor = (enabled: string[]) => {
      const events = new Set(enabled);
      return requiredGroups
        .filter(
          (group) =>
            !events.has('*') && !group.some((event) => events.has(event))
        )
        .map((group) => group.join(' or '));
    };
    // One endpoint must cover the lifecycle; separate endpoints may use different
    // signing secrets, so their event sets must never be combined as a pass.
    const missing =
      matching
        .map((endpoint) => missingFor(endpoint.enabled_events))
        .sort((left, right) => left.length - right.length)[0] ?? missingFor([]);
    const hasSigningSecret = Boolean(
      configs.stripe_signing_secret || configs.stripe_webhook_secret
    );
    const publicKeyMatches = (configs.stripe_publishable_key || '').startsWith(
      live ? 'pk_live_' : 'pk_test_'
    );
    const success = Boolean(
      account.charges_enabled &&
      matching.length &&
      !missing.length &&
      hasSigningSecret &&
      publicKeyMatches
    );
    return {
      success,
      message: success
        ? 'Stripe account and webhook configuration passed (no payment)'
        : 'Stripe launch check needs attention (no payment)',
      details: {
        Mode: live ? 'live' : 'test',
        'Charges enabled': String(Boolean(account.charges_enabled)),
        'Publishable key mode matches': String(publicKeyMatches),
        'Signing secret configured': String(hasSigningSecret),
        'Expected webhook': expected,
        'Enabled matching webhooks': String(matching.length),
        'Missing events': missing.join(', ') || 'none',
        'Endpoint list truncated': String(Boolean(hooks.has_more)),
        'Live payment and webhook delivery':
          'Not performed by this read-only check',
      },
    };
  }
  if (inputs.action && inputs.action !== 'checkout') {
    return { success: false, message: 'Action must be health or checkout' };
  }

  const provider = new StripeProvider({
    secretKey: key,
    publishableKey: configs.stripe_publishable_key || '',
    managedPaymentsTaxCode: configs.stripe_managed_payments_tax_code,
    signingSecret:
      configs.stripe_signing_secret ||
      configs.stripe_webhook_secret ||
      undefined,
    allowedPaymentMethods: ['card'],
  });

  const order: PaymentOrder = {
    type: PaymentType.ONE_TIME,
    orderNo: getUniSeq('TEST'),
    price: {
      amount: Number(inputs.amount) || 100,
      currency: (inputs.currency || 'usd').toLowerCase(),
    },
    description: inputs.description || 'Test checkout',
    successUrl: configuredSuccessUrl('stripe', configs),
    cancelUrl: configuredSuccessUrl('stripe', configs),
  };

  const session = await provider.createPayment({ order });
  return {
    success: true,
    message: 'Checkout session created',
    details: {
      'Session ID': session.checkoutInfo.sessionId,
      'Checkout URL': session.checkoutInfo.checkoutUrl,
    },
  };
}

// --- Creem ----------------------------------------------------------------

async function testCreem(
  inputs: Record<string, string>,
  configs: Record<string, string>
): Promise<TestResult> {
  const missing = need(configs, ['creem_api_key']);
  if (missing) return { success: false, message: missing };

  const provider = new CreemProvider({
    apiKey: configs.creem_api_key,
    signingSecret: configs.creem_signing_secret || undefined,
    environment:
      configs.creem_environment === 'production' ? 'production' : 'sandbox',
  });

  const order: PaymentOrder = {
    type: PaymentType.ONE_TIME,
    orderNo: getUniSeq('TEST'),
    productId: inputs.productId,
    description: inputs.description || 'Test checkout',
    successUrl: configuredSuccessUrl('creem', configs),
    cancelUrl: configuredSuccessUrl('creem', configs),
  };

  const session = await provider.createPayment({ order });
  return {
    success: true,
    message: 'Checkout session created',
    details: {
      'Session ID': session.checkoutInfo.sessionId,
      'Checkout URL': session.checkoutInfo.checkoutUrl,
    },
  };
}

// --- PayPal ---------------------------------------------------------------

async function testPaypal(
  inputs: Record<string, string>,
  configs: Record<string, string>
): Promise<TestResult> {
  const missing = need(configs, ['paypal_client_id', 'paypal_client_secret']);
  if (missing) return { success: false, message: missing };

  const provider = new PayPalProvider({
    clientId: configs.paypal_client_id,
    clientSecret: configs.paypal_client_secret,
    environment:
      configs.paypal_environment === 'live' ? 'production' : 'sandbox',
    webhookId: configs.paypal_webhook_id || undefined,
  });

  const order: PaymentOrder = {
    type: PaymentType.ONE_TIME,
    orderNo: getUniSeq('TEST'),
    price: {
      amount: Number(inputs.amount) || 100,
      currency: (inputs.currency || 'USD').toUpperCase(),
    },
    description: inputs.description || 'Test checkout',
    successUrl: configuredSuccessUrl('paypal', configs),
    cancelUrl: configuredSuccessUrl('paypal', configs),
  };

  const session = await provider.createPayment({ order });
  return {
    success: true,
    message: 'Checkout session created',
    details: {
      'Order ID': session.checkoutInfo.sessionId,
      'Approval URL': session.checkoutInfo.checkoutUrl,
    },
  };
}

// --- Alipay ---------------------------------------------------------------

async function testAlipay(
  inputs: Record<string, string>,
  configs: Record<string, string>
): Promise<TestResult> {
  const missing = need(configs, [
    'alipay_app_id',
    'alipay_private_key',
    'alipay_public_key',
  ]);
  if (missing) return { success: false, message: missing };

  const provider = new AlipayProvider({
    appId: configs.alipay_app_id,
    privateKey: configs.alipay_private_key,
    alipayPublicKey: configs.alipay_public_key,
    notifyUrl: configs.alipay_notify_url || undefined,
  });

  const order: PaymentOrder = {
    type: PaymentType.ONE_TIME,
    orderNo: getUniSeq('TEST'),
    price: { amount: Number(inputs.amount) || 1, currency: 'CNY' },
    description: inputs.description || 'Test checkout',
    successUrl: configuredSuccessUrl('alipay', configs),
  };

  const session = await provider.createPayment({ order });
  return {
    success: true,
    message: 'Checkout created',
    details: {
      'Order No': session.checkoutInfo.sessionId,
      'Checkout URL': session.checkoutInfo.checkoutUrl,
    },
  };
}

// --- WeChat Pay -----------------------------------------------------------

async function testWechat(
  inputs: Record<string, string>,
  configs: Record<string, string>
): Promise<TestResult> {
  const missing = need(configs, [
    'wechat_app_id',
    'wechat_mch_id',
    'wechat_private_key',
    'wechat_api_v3_key',
    'wechat_serial_no',
  ]);
  if (missing) return { success: false, message: missing };

  const provider = new WechatPayProvider({
    appId: configs.wechat_app_id,
    mchId: configs.wechat_mch_id,
    apiV3Key: configs.wechat_api_v3_key,
    privateKey: configs.wechat_private_key,
    serialNo: configs.wechat_serial_no,
    notifyUrl: configs.wechat_notify_url || undefined,
  });

  const order: PaymentOrder = {
    type: PaymentType.ONE_TIME,
    orderNo: getUniSeq('TEST'),
    price: { amount: Number(inputs.amount) || 1, currency: 'CNY' },
    description: inputs.description || 'Test checkout',
  };

  const session = await provider.createPayment({ order });
  return {
    success: true,
    message: 'Checkout created',
    details: {
      'Order No': session.checkoutInfo.sessionId,
      'Checkout URL': session.checkoutInfo.checkoutUrl,
    },
  };
}

// --- Storage --------------------------------------------------------------

async function testR2(
  inputs: Record<string, string>,
  configs: Record<string, string>
): Promise<TestResult> {
  const missing = need(configs, [
    'r2_access_key',
    'r2_secret_key',
    'r2_bucket_name',
  ]);
  if (missing) return { success: false, message: missing };

  const provider = new R2Provider({
    accountId: configs.r2_account_id || '',
    accessKeyId: configs.r2_access_key,
    secretAccessKey: configs.r2_secret_key,
    bucket: configs.r2_bucket_name,
    uploadPath: configs.r2_upload_path,
    region: 'auto',
    endpoint: configs.r2_endpoint || undefined,
    publicDomain: configs.r2_domain || undefined,
  });

  const safeName = (inputs.filename || 'image-studio-storage-test.txt').replace(
    /[^a-zA-Z0-9._-]/g,
    '_'
  );
  const key = `settings-test/${Date.now()}-${safeName}`;
  const body = Buffer.from(
    `AI Image storage test\nTimestamp: ${new Date().toISOString()}\n`,
    'utf-8'
  );

  const result = await provider.uploadFile({
    body,
    key,
    contentType: 'text/plain',
  });

  if (!result.success) {
    return { success: false, message: result.error || 'Upload failed' };
  }

  const details: Record<string, string> = { Key: key };
  if (result.url) details['URL'] = result.url;
  if (result.location) details['Location'] = result.location;
  return { success: true, message: 'Uploaded test object', details };
}

// --- AI -------------------------------------------------------------------

async function testOpenAI(
  inputs: Record<string, string>,
  configs: Record<string, string>
): Promise<TestResult> {
  const missing = need(configs, ['openai_api_key']);
  if (missing) return { success: false, message: missing };

  const baseUrl = (
    configs.openai_base_url || 'https://api.openai.com/v1'
  ).replace(/\/+$/, '');
  const resp = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${configs.openai_api_key}`,
    },
    body: JSON.stringify({
      model: inputs.model,
      messages: [{ role: 'user', content: inputs.prompt }],
      max_tokens: 64,
    }),
  });

  const data: any = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    return {
      success: false,
      message: data?.error?.message || `Request failed (${resp.status})`,
    };
  }

  const reply = String(data?.choices?.[0]?.message?.content ?? '').trim();
  return {
    success: true,
    message: 'OpenAI accepted the request',
    details: {
      Model: data?.model || inputs.model,
      Reply: reply.slice(0, 200) || '(empty)',
    },
  };
}

async function testAnthropic(
  inputs: Record<string, string>,
  configs: Record<string, string>
): Promise<TestResult> {
  const missing = need(configs, ['anthropic_api_key']);
  if (missing) return { success: false, message: missing };

  const baseUrl = (
    configs.anthropic_base_url || 'https://api.anthropic.com'
  ).replace(/\/+$/, '');
  const resp = await fetch(`${baseUrl}/v1/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': configs.anthropic_api_key,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: inputs.model,
      max_tokens: 64,
      messages: [{ role: 'user', content: inputs.prompt }],
    }),
  });

  const data: any = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    return {
      success: false,
      message: data?.error?.message || `Request failed (${resp.status})`,
    };
  }

  const reply = Array.isArray(data?.content)
    ? data.content
        .map((b: any) => b?.text || '')
        .join('')
        .trim()
    : '';
  return {
    success: true,
    message: 'Anthropic accepted the request',
    details: {
      Model: data?.model || inputs.model,
      Reply: reply.slice(0, 200) || '(empty)',
    },
  };
}

async function testReplicate(
  inputs: Record<string, string>,
  configs: Record<string, string>
): Promise<TestResult> {
  const missing = need(configs, ['replicate_api_token']);
  if (missing) return { success: false, message: missing };

  const provider = new ReplicateProvider({
    apiToken: configs.replicate_api_token,
  });
  const result = await provider.generate({
    params: {
      mediaType: AIMediaType.IMAGE,
      model: inputs.model,
      prompt: inputs.prompt,
      options: {
        image_size: 'square_hd',
        enable_prompt_expansion: true,
        enable_safety_checker: true,
        num_images: 1,
        output_format: 'png',
      },
    },
  });
  return {
    success: true,
    message: 'Replicate accepted the request',
    details: { 'Task ID': result.taskId, Status: result.taskStatus },
  };
}

async function testFal(
  inputs: Record<string, string>,
  configs: Record<string, string>
): Promise<TestResult> {
  const missing = need(configs, ['fal_api_key']);
  if (missing) return { success: false, message: missing };

  const provider = new FalProvider({ apiKey: configs.fal_api_key });
  const result = await provider.generate({
    params: {
      mediaType: AIMediaType.IMAGE,
      model: inputs.model,
      prompt: inputs.prompt,
    },
  });
  return {
    success: true,
    message: 'Fal accepted the request',
    details: { 'Task ID': result.taskId, Status: result.taskStatus },
  };
}
