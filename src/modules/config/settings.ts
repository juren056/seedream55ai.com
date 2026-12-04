import {
  imageProviderSetting,
  KIE_ROUTABLE_MODELS,
} from '@/config/image-provider-routing';
/**
 * Settings definitions — tabs, groups, and fields.
 *
 * This drives the admin settings UI. Add new settings here
 * and they'll automatically appear in the admin panel.
 */

import { PAYMENT_NOTIFICATION_SETTINGS } from '@/lib/payment-notification-config';
import { DEFAULT_PAYMENT_NOTIFICATION_TEMPLATE } from '@/lib/payment-notification-template';
import { WAFFO_MERCHANT_ID, WAFFO_STORE_ID } from '@/lib/waffo-config';

export interface Setting {
  name: string;
  title: string;
  type: 'text' | 'password' | 'textarea' | 'number' | 'switch' | 'select';
  placeholder?: string;
  options?: { label: string; value: string }[];
  tip?: string;
  group: string;
  tab: string;
  defaultValue?: string;
}

export interface SettingGroup {
  name: string;
  title: string;
  description?: string;
  tab: string;
}

export interface SettingTab {
  name: string;
  title: string;
}

export function getSettingTabs(): SettingTab[] {
  return [
    { name: 'general', title: 'General' },
    { name: 'auth', title: 'Auth' },
    { name: 'payment', title: 'Payment' },
    { name: 'email', title: 'Email' },
    { name: 'storage', title: 'Storage' },
    { name: 'ai', title: 'AI' },
    { name: 'analytics', title: 'Analytics' },
    { name: 'customer_service', title: 'Customer Service' },
    { name: 'custom', title: 'Custom' },
  ];
}

export function getSettingGroups(): SettingGroup[] {
  return [
    // General
    {
      name: 'appinfo',
      title: 'App Info',
      description: 'Basic application settings',
      tab: 'general',
    },
    {
      name: 'user_role',
      title: 'User Roles',
      description: 'Default role for new users',
      tab: 'general',
    },
    {
      name: 'credit',
      title: 'Credits',
      description: 'Initial credits for new users',
      tab: 'general',
    },

    // Auth
    {
      name: 'email_auth',
      title: 'Email Auth',
      description: 'Email/password authentication',
      tab: 'auth',
    },
    {
      name: 'auth_security',
      title: 'Registration Security',
      description: 'Bot protection, disposable email blocking and rate limits',
      tab: 'auth',
    },
    {
      name: 'google_auth',
      title: 'Google Auth',
      description: 'Google OAuth login',
      tab: 'auth',
    },
    {
      name: 'github_auth',
      title: 'GitHub Auth',
      description: 'GitHub OAuth login',
      tab: 'auth',
    },

    // Payment
    {
      name: 'payment_notifications',
      title: 'Payment notifications',
      tab: 'payment',
    },
    {
      name: 'basic_payment',
      title: 'Basic',
      description: 'Payment general settings',
      tab: 'payment',
    },
    {
      name: 'stripe',
      title: 'Stripe',
      description: 'Stripe payment gateway',
      tab: 'payment',
    },
    {
      name: 'creem',
      title: 'Creem',
      description: 'Creem payment gateway',
      tab: 'payment',
    },
    { name: 'waffo', title: 'Waffo Pancake', tab: 'payment' },
    {
      name: 'paypal',
      title: 'PayPal',
      description: 'PayPal payment gateway',
      tab: 'payment',
    },
    {
      name: 'alipay',
      title: 'Alipay',
      description: 'Alipay payment gateway (native)',
      tab: 'payment',
    },
    {
      name: 'wechat',
      title: 'WeChat Pay',
      description: 'WeChat Pay gateway (native)',
      tab: 'payment',
    },

    // Email
    {
      name: 'email_general',
      title: 'General',
      description: 'Email provider selection',
      tab: 'email',
    },
    {
      name: 'resend',
      title: 'Resend',
      description: 'Resend email service',
      tab: 'email',
    },
    {
      name: 'cloudflare_email',
      title: 'Cloudflare Email',
      description: 'Cloudflare Email Service',
      tab: 'email',
    },

    // Storage
    {
      name: 'r2',
      title: 'Cloudflare R2 / S3',
      description: 'Object storage settings',
      tab: 'storage',
    },

    // AI
    { name: 'kie', title: 'Kie', tab: 'ai' },
    { name: 'apineed', title: 'APINeed', tab: 'ai' },
    {
      name: 'openai',
      title: 'OpenAI',
      description: 'OpenAI (or compatible) API',
      tab: 'ai',
    },
    {
      name: 'anthropic',
      title: 'Anthropic',
      description: 'Anthropic Claude API',
      tab: 'ai',
    },
    {
      name: 'replicate',
      title: 'Replicate',
      description: 'Replicate AI API',
      tab: 'ai',
    },
    { name: 'fal', title: 'Fal', description: 'Fal AI API', tab: 'ai' },
    {
      name: 'creative_studio',
      title: 'Seedream model access',
      description: 'Workspace visibility and accepted paid-model access',
      tab: 'ai',
    },
    {
      name: 'seeapi',
      title: 'SeeAPI NSFW',
      description: 'Reference and generated image moderation',
      tab: 'ai',
    },

    // Analytics
    {
      name: 'google_analytics',
      title: 'Google Analytics',
      description: 'Inject gtag.js with the configured Measurement ID',
      tab: 'analytics',
    },
    {
      name: 'plausible',
      title: 'Plausible',
      description: 'Inject plausible.js for self-hosted or cloud Plausible',
      tab: 'analytics',
    },

    // Customer Service
    {
      name: 'crisp',
      title: 'Crisp',
      description: 'Crisp live chat widget',
      tab: 'customer_service',
    },
    {
      name: 'tawk',
      title: 'Tawk.to',
      description: 'Tawk.to live chat widget',
      tab: 'customer_service',
    },
    {
      name: 'generation_feedback',
      title: 'Generation Feedback',
      description:
        'First successful generation survey and manually approved credit reward',
      tab: 'customer_service',
    },
  ];
}

export function getSettings(): Setting[] {
  return [
    ...(
      [
        {
          name: PAYMENT_NOTIFICATION_SETTINGS.wecom,
          title: 'WeCom Webhook',
          type: 'password',
        },
        {
          name: PAYMENT_NOTIFICATION_SETTINGS.feishu,
          title: 'Feishu Webhook',
          type: 'password',
        },
        {
          name: PAYMENT_NOTIFICATION_SETTINGS.sign,
          title: 'Feishu signing secret',
          type: 'password',
        },
        {
          name: PAYMENT_NOTIFICATION_SETTINGS.template,
          title: 'Message template',
          type: 'textarea',
          defaultValue: DEFAULT_PAYMENT_NOTIFICATION_TEMPLATE,
        },
      ] satisfies Omit<Setting, 'group' | 'tab'>[]
    ).map((field) => ({
      ...field,
      group: 'payment_notifications',
      tab: 'payment',
    })),
    // ─── General / App Info ──────────────────────────────────────────
    {
      name: 'app_name',
      title: 'App Name',
      type: 'text',
      placeholder: 'My App',
      group: 'appinfo',
      tab: 'general',
    },
    {
      name: 'app_description',
      title: 'App Description',
      type: 'textarea',
      placeholder: 'Ship your SaaS faster',
      group: 'appinfo',
      tab: 'general',
    },
    {
      name: 'app_url',
      title: 'App URL',
      type: 'text',
      placeholder: 'https://example.com',
      group: 'appinfo',
      tab: 'general',
    },

    // ─── General / User Roles ────────────────────────────────────────
    {
      name: 'initial_role_enabled',
      title: 'Auto-assign role for new users',
      type: 'switch',
      group: 'user_role',
      tab: 'general',
    },
    {
      name: 'initial_role_name',
      title: 'Default role name',
      type: 'text',
      placeholder: 'viewer',
      group: 'user_role',
      tab: 'general',
    },

    // ─── General / Credits ───────────────────────────────────────────
    {
      name: 'promotional_daily_task_limit',
      title: 'Daily free generation task limit',
      type: 'number',
      defaultValue: '-1',
      tip: '-1 means unlimited; 0 disables this allowance. UTC daily limit across the site; paid-credit generation is excluded.',
      group: 'credit',
      tab: 'general',
    },
    {
      name: 'promotional_daily_credit_limit',
      title: 'Daily free generation credit budget',
      type: 'number',
      defaultValue: '1000',
      tip: '-1 means unlimited; 0 disables this allowance. Counts submitted task quotes, including failed tasks. Does not change user refunds or registration rewards.',
      group: 'credit',
      tab: 'general',
    },
    {
      name: 'registration_reward_credits',
      title: 'Registration reward credits per user',
      type: 'number',
      defaultValue: '100',
      group: 'credit',
      tab: 'general',
    },
    {
      name: 'registration_reward_valid_days',
      title: 'Registration reward validity in days',
      type: 'number',
      defaultValue: '30',
      group: 'credit',
      tab: 'general',
    },

    // ─── Auth / Email ────────────────────────────────────────────────
    {
      name: 'email_auth_enabled',
      title: 'Enable email auth',
      type: 'switch',
      group: 'email_auth',
      tab: 'auth',
      defaultValue: 'true',
    },
    {
      name: 'email_otp_sign_in_enabled',
      title: 'Enable passwordless email code sign-in',
      type: 'switch',
      group: 'email_auth',
      tab: 'auth',
      defaultValue: 'true',
      tip: 'Let users sign in or create an account with a six-digit email code. Requires a configured email provider.',
    },
    {
      name: 'email_verification_enabled',
      title: 'Send email verification codes for trial eligibility',
      type: 'switch',
      group: 'email_auth',
      tab: 'auth',
      defaultValue: 'true',
    },
    {
      name: 'invite_code_required',
      title: 'Require invite code on sign up',
      type: 'switch',
      group: 'email_auth',
      tab: 'auth',
      defaultValue: 'false',
    },

    // ─── Auth / Registration Security ──────────────────────────────
    {
      name: 'turnstile_enabled',
      title: 'Enable Cloudflare Turnstile on sign up and anonymous generation',
      type: 'switch',
      group: 'auth_security',
      tab: 'auth',
      defaultValue: 'false',
    },
    {
      name: 'turnstile_site_key',
      title: 'Turnstile site key',
      type: 'text',
      placeholder: '0x4AAAAAAA...',
      group: 'auth_security',
      tab: 'auth',
    },
    {
      name: 'turnstile_secret_key',
      title: 'Turnstile secret key',
      type: 'password',
      placeholder: '0x4AAAAAAA...',
      group: 'auth_security',
      tab: 'auth',
    },
    {
      name: 'blocked_email_domains',
      title: 'Additional blocked email domains',
      type: 'textarea',
      placeholder: 'example-tempmail.com\none-domain-per-line.com',
      tip: 'Built-in disposable domains are always blocked. Add one domain per line without @.',
      group: 'auth_security',
      tab: 'auth',
    },
    {
      name: 'auth_signup_interval_seconds',
      title: 'Minimum seconds between sign-ups per IP',
      type: 'number',
      placeholder: '30',
      group: 'auth_security',
      tab: 'auth',
      defaultValue: '30',
    },
    {
      name: 'auth_otp_interval_seconds',
      title: 'Minimum seconds between verification emails',
      type: 'number',
      placeholder: '60',
      group: 'auth_security',
      tab: 'auth',
      defaultValue: '60',
    },

    // ─── Auth / Google ───────────────────────────────────────────────
    {
      name: 'google_auth_enabled',
      title: 'Enable Google auth',
      type: 'switch',
      group: 'google_auth',
      tab: 'auth',
      tip: 'Create a Google OAuth web client and register /api/auth/callback/google on your production domain.',
    },
    {
      name: 'google_one_tap_enabled',
      title: 'Enable Google One Tap',
      type: 'switch',
      group: 'google_auth',
      tab: 'auth',
      tip: 'Show the Google One Tap prompt to signed-out visitors. Requires Client ID.',
    },
    {
      name: 'google_client_id',
      title: 'Client ID',
      type: 'text',
      placeholder: 'xxx.apps.googleusercontent.com',
      group: 'google_auth',
      tab: 'auth',
    },
    {
      name: 'google_client_secret',
      title: 'Client Secret',
      type: 'password',
      placeholder: 'GOCSPX-xxx',
      group: 'google_auth',
      tab: 'auth',
    },

    // ─── Auth / GitHub ───────────────────────────────────────────────
    {
      name: 'github_auth_enabled',
      title: 'Enable GitHub auth',
      type: 'switch',
      group: 'github_auth',
      tab: 'auth',
      tip: 'Create a GitHub OAuth App and register /api/auth/callback/github on your production domain.',
    },
    {
      name: 'github_client_id',
      title: 'Client ID',
      type: 'text',
      placeholder: 'Ov23xxx',
      group: 'github_auth',
      tab: 'auth',
    },
    {
      name: 'github_client_secret',
      title: 'Client Secret',
      type: 'password',
      placeholder: 'xxx',
      group: 'github_auth',
      tab: 'auth',
    },

    // ─── Payment / Basic ─────────────────────────────────────────────
    {
      name: 'select_payment_enabled',
      title: 'Show payment method selector',
      type: 'switch',
      group: 'basic_payment',
      tab: 'payment',
    },
    {
      name: 'default_payment_provider',
      title: 'Default provider',
      type: 'select',
      options: [
        { label: 'Stripe', value: 'stripe' },
        { label: 'Creem', value: 'creem' },
        { label: 'PayPal', value: 'paypal' },
        { label: 'Alipay', value: 'alipay' },
        { label: 'WeChat Pay', value: 'wechat' },
      ],
      group: 'basic_payment',
      tab: 'payment',
    },

    // ─── Payment / Stripe ────────────────────────────────────────────
    {
      name: 'stripe_enabled',
      title: 'Enable Stripe',
      type: 'switch',
      group: 'stripe',
      tab: 'payment',
    },
    {
      name: 'stripe_publishable_key',
      title: 'Publishable Key',
      type: 'text',
      placeholder: 'pk_xxx',
      group: 'stripe',
      tab: 'payment',
    },
    {
      name: 'stripe_secret_key',
      title: 'Secret Key',
      type: 'password',
      placeholder: 'sk_xxx',
      group: 'stripe',
      tab: 'payment',
    },
    {
      name: 'stripe_signing_secret',
      title: 'Webhook Signing Secret',
      type: 'password',
      placeholder: 'whsec_xxx',
      group: 'stripe',
      tab: 'payment',
    },
    {
      name: 'stripe_managed_payments_tax_code',
      title: 'Managed Payments Tax Code',
      type: 'text',
      placeholder: 'txcd_…',
      group: 'stripe',
      tab: 'payment',
    },

    // Waffo is an additional hosted method. Do not replace the Stripe default.
    {
      name: 'waffo_enabled',
      title: 'Enable Waffo checkout',
      type: 'switch',
      group: 'waffo',
      tab: 'payment',
    },
    {
      name: 'waffo_merchant_id',
      title: 'Merchant ID',
      type: 'text',
      defaultValue: WAFFO_MERCHANT_ID,
      group: 'waffo',
      tab: 'payment',
    },
    {
      name: 'waffo_store_id',
      title: 'Store ID',
      type: 'text',
      defaultValue: WAFFO_STORE_ID,
      group: 'waffo',
      tab: 'payment',
    },
    {
      name: 'waffo_environment',
      title: 'Environment',
      type: 'select',
      defaultValue: 'prod',
      options: [
        { label: 'Production', value: 'prod' },
        { label: 'Test', value: 'test' },
      ],
      group: 'waffo',
      tab: 'payment',
    },
    {
      name: 'waffo_private_key',
      title: 'RSA private key (PEM)',
      type: 'password',
      placeholder: 'PEM with escaped \\n line breaks',
      group: 'waffo',
      tab: 'payment',
    },
    {
      name: 'waffo_product_ids_mapping',
      title: 'Product mapping (JSON)',
      type: 'textarea',
      placeholder: '{"credits_boost":"PROD_..."}',
      group: 'waffo',
      tab: 'payment',
    },

    // ─── Payment / Creem ─────────────────────────────────────────────
    {
      name: 'creem_enabled',
      title: 'Enable Creem',
      type: 'switch',
      group: 'creem',
      tab: 'payment',
    },
    {
      name: 'creem_environment',
      title: 'Environment',
      type: 'select',
      options: [
        { label: 'Sandbox', value: 'sandbox' },
        { label: 'Production', value: 'production' },
      ],
      group: 'creem',
      tab: 'payment',
      defaultValue: 'sandbox',
    },
    {
      name: 'creem_api_key',
      title: 'API Key',
      type: 'password',
      placeholder: 'creem_xxx',
      group: 'creem',
      tab: 'payment',
    },
    {
      name: 'creem_signing_secret',
      title: 'Signing Secret',
      type: 'password',
      placeholder: 'whsec_xxx',
      group: 'creem',
      tab: 'payment',
    },
    {
      name: 'creem_product_ids_mapping',
      title: 'Product IDs Mapping',
      type: 'textarea',
      placeholder: '{"starter_monthly": "prod_xxx"}',
      tip: 'Map the product_id in pricing catalog to the product ID created in Creem. Must be a valid JSON object.',
      group: 'creem',
      tab: 'payment',
    },
    {
      name: 'creem_test_amount',
      title: 'Test amount (cents)',
      type: 'number',
      placeholder: '留空使用实际金额，填 1 则支付 $0.01',
      group: 'creem',
      tab: 'payment',
    },

    // ─── Payment / PayPal ────────────────────────────────────────────
    {
      name: 'paypal_enabled',
      title: 'Enable PayPal',
      type: 'switch',
      group: 'paypal',
      tab: 'payment',
    },
    {
      name: 'paypal_client_id',
      title: 'Client ID',
      type: 'text',
      placeholder: 'xxx',
      group: 'paypal',
      tab: 'payment',
    },
    {
      name: 'paypal_client_secret',
      title: 'Client Secret',
      type: 'password',
      placeholder: 'xxx',
      group: 'paypal',
      tab: 'payment',
    },
    {
      name: 'paypal_webhook_id',
      title: 'Webhook ID',
      type: 'text',
      placeholder: 'xxx',
      group: 'paypal',
      tab: 'payment',
    },
    {
      name: 'paypal_environment',
      title: 'Environment',
      type: 'select',
      options: [
        { label: 'Sandbox', value: 'sandbox' },
        { label: 'Live', value: 'live' },
      ],
      group: 'paypal',
      tab: 'payment',
    },
    {
      name: 'paypal_test_amount',
      title: 'Test amount (cents)',
      type: 'number',
      placeholder: '留空使用实际金额，填 1 则支付 $0.01',
      group: 'paypal',
      tab: 'payment',
    },

    // ─── Payment / Alipay ─────────────────────────────────────────────
    {
      name: 'alipay_enabled',
      title: 'Enable Alipay',
      type: 'switch',
      group: 'alipay',
      tab: 'payment',
    },
    {
      name: 'alipay_app_id',
      title: 'App ID',
      type: 'text',
      placeholder: '2021xxx',
      group: 'alipay',
      tab: 'payment',
    },
    {
      name: 'alipay_private_key',
      title: 'Private Key (RSA2)',
      type: 'textarea',
      placeholder: 'MIIEvQIBADANBgkq...',
      group: 'alipay',
      tab: 'payment',
    },
    {
      name: 'alipay_public_key',
      title: 'Alipay Public Key',
      type: 'textarea',
      placeholder: 'MIIBIjANBgkq...',
      group: 'alipay',
      tab: 'payment',
    },
    {
      name: 'alipay_notify_url',
      title: 'Notify URL (Webhook)',
      type: 'text',
      placeholder: 'https://hersoul.cn/api/payment/notify/alipay',
      group: 'alipay',
      tab: 'payment',
    },
    {
      name: 'alipay_test_amount',
      title: 'Test amount (分)',
      type: 'number',
      placeholder: '留空使用实际金额，填 1 则支付 ¥0.01',
      group: 'alipay',
      tab: 'payment',
    },

    // ─── Payment / WeChat Pay ───────────────────────────────────────
    {
      name: 'wechat_enabled',
      title: 'Enable WeChat Pay',
      type: 'switch',
      group: 'wechat',
      tab: 'payment',
    },
    {
      name: 'wechat_app_id',
      title: 'AppID',
      type: 'text',
      placeholder: 'wx1234567890',
      group: 'wechat',
      tab: 'payment',
    },
    {
      name: 'wechat_mch_id',
      title: 'Merchant ID (商户号)',
      type: 'text',
      placeholder: '1900000001',
      group: 'wechat',
      tab: 'payment',
    },
    {
      name: 'wechat_api_v3_key',
      title: 'APIv3 Key (32位密钥)',
      type: 'password',
      placeholder: '32 chars',
      group: 'wechat',
      tab: 'payment',
    },
    {
      name: 'wechat_private_key',
      title: 'Merchant Private Key (PEM)',
      type: 'textarea',
      placeholder: 'MIIEvgIBADANBgkq...',
      group: 'wechat',
      tab: 'payment',
    },
    {
      name: 'wechat_serial_no',
      title: 'Certificate Serial No',
      type: 'text',
      placeholder: 'xxx',
      group: 'wechat',
      tab: 'payment',
    },
    {
      name: 'wechat_notify_url',
      title: 'Notify URL (Webhook)',
      type: 'text',
      placeholder: 'https://hersoul.cn/api/payment/notify/wechat',
      group: 'wechat',
      tab: 'payment',
    },
    {
      name: 'wechat_test_amount',
      title: 'Test amount (分)',
      type: 'number',
      placeholder: '留空使用实际金额，填 1 则支付 ¥0.01',
      group: 'wechat',
      tab: 'payment',
    },

    // ─── Email / General ────────────────────────────────────────────
    {
      name: 'email_provider',
      title: 'Email Provider',
      type: 'select',
      options: [
        { label: 'Resend', value: 'resend' },
        { label: 'Cloudflare Email', value: 'cloudflare' },
      ],
      group: 'email_general',
      tab: 'email',
      defaultValue: 'resend',
    },

    // ─── Email / Resend ──────────────────────────────────────────────
    {
      name: 'resend_api_key',
      title: 'API Key',
      type: 'password',
      placeholder: 're_xxx',
      group: 'resend',
      tab: 'email',
    },
    {
      name: 'resend_sender_email',
      title: 'Sender Email',
      type: 'text',
      placeholder: 'hello@example.com',
      group: 'resend',
      tab: 'email',
    },

    // ─── Email / Cloudflare Email ────────────────────────────────────
    {
      name: 'cloudflare_email_api_token',
      title: 'API Token',
      type: 'password',
      placeholder: 'Bearer token with Email Send permission',
      group: 'cloudflare_email',
      tab: 'email',
    },
    {
      name: 'cloudflare_email_account_id',
      title: 'Account ID',
      type: 'text',
      placeholder: 'Cloudflare account ID',
      group: 'cloudflare_email',
      tab: 'email',
    },
    {
      name: 'cloudflare_email_sender_email',
      title: 'Sender Email',
      type: 'text',
      placeholder: 'hello@yourdomain.com',
      group: 'cloudflare_email',
      tab: 'email',
    },

    // ─── Storage / R2 ────────────────────────────────────────────────
    // Keep legacy `r2_*` keys so existing database configuration remains compatible.
    {
      name: 'r2_access_key',
      title: 'Cloudflare Access Key',
      type: 'text',
      placeholder: '',
      group: 'r2',
      tab: 'storage',
    },
    {
      name: 'r2_secret_key',
      title: 'Cloudflare Secret Key',
      type: 'password',
      placeholder: '',
      group: 'r2',
      tab: 'storage',
    },
    {
      name: 'r2_bucket_name',
      title: 'Bucket Name',
      type: 'text',
      placeholder: '',
      group: 'r2',
      tab: 'storage',
    },
    {
      name: 'r2_upload_path',
      title: 'Upload Path',
      type: 'text',
      placeholder: 'uploads',
      tip: 'Path to upload files to; leave empty to use the default. Example: uploads/foo/bar',
      group: 'r2',
      tab: 'storage',
    },
    {
      name: 'r2_endpoint',
      title: 'Endpoint',
      type: 'text',
      placeholder: 'https://<account-id>.r2.cloudflarestorage.com',
      tip: 'Leave empty to use the default R2 endpoint',
      group: 'r2',
      tab: 'storage',
    },
    {
      name: 'r2_domain',
      title: 'Domain',
      type: 'text',
      placeholder: 'https://cdn.example.com',
      group: 'r2',
      tab: 'storage',
    },

    // ─── AI / OpenAI ─────────────────────────────────────────────────
    {
      name: 'content_safety_openai_enabled',
      title: 'OpenAI image review',
      type: 'switch',
      defaultValue: 'true',
      group: 'openai',
      tab: 'ai',
    },
    {
      name: 'openai_base_url',
      title: 'Base URL',
      type: 'text',
      placeholder: 'https://api.openai.com/v1',
      group: 'openai',
      tab: 'ai',
    },
    {
      name: 'openai_api_key',
      title: 'API Key',
      type: 'password',
      placeholder: 'sk-xxx',
      group: 'openai',
      tab: 'ai',
    },
    {
      name: 'content_safety_openai_model',
      title: 'Content safety model',
      type: 'text',
      placeholder: 'omni-moderation-latest',
      tip: 'When an OpenAI API key is configured, prompts and generated images are checked before they are exposed. Leave blank to use omni-moderation-latest.',
      group: 'openai',
      tab: 'ai',
    },

    // SeeAPI is image-only; existing OpenAI prompt moderation remains independent.
    {
      name: 'content_safety_seeapi_enabled',
      title: 'SeeAPI image review',
      type: 'switch',
      defaultValue: 'true',
      group: 'seeapi',
      tab: 'ai',
    },
    {
      name: 'seeapi_api_key',
      title: 'API Key',
      type: 'password',
      placeholder: 'SeeAPI API Key',
      group: 'seeapi',
      tab: 'ai',
    },
    {
      name: 'seeapi_threshold_offset',
      title: 'NSFW threshold offset (0–0.10, step 0.01)',
      type: 'select',
      defaultValue: '0.02',
      options: Array.from({ length: 11 }, (_, i) => ({
        label: (i / 100).toFixed(2),
        value: (i / 100).toFixed(2),
      })),
      group: 'seeapi',
      tab: 'ai',
    },
    {
      name: 'seeapi_strict_special_care',
      title: 'Strict special-care handling',
      type: 'switch',
      defaultValue: 'true',
      group: 'seeapi',
      tab: 'ai',
    },

    // ─── AI / Google Gemini ─────────────────────────────────────────
    {
      name: 'gemini_api_key',
      title: 'API Key',
      type: 'password',
      placeholder: 'AIza...',
      tip: 'Used only by server-side Gemini image requests.',
      group: 'gemini',
      tab: 'ai',
    },

    // ─── AI / Anthropic ──────────────────────────────────────────────
    {
      name: 'anthropic_base_url',
      title: 'Base URL',
      type: 'text',
      placeholder: 'https://api.anthropic.com',
      group: 'anthropic',
      tab: 'ai',
    },
    {
      name: 'anthropic_api_key',
      title: 'API Key',
      type: 'password',
      placeholder: 'sk-ant-xxx',
      group: 'anthropic',
      tab: 'ai',
    },

    // ─── AI / Replicate ──────────────────────────────────────────────
    {
      name: 'replicate_api_token',
      title: 'API Token',
      type: 'password',
      placeholder: 'r8_xxx',
      group: 'replicate',
      tab: 'ai',
    },

    {
      name: 'apineed_api_key',
      title: 'APINeed API Key',
      type: 'password',
      group: 'apineed',
      tab: 'ai',
    },
    {
      name: 'kie_api_key',
      title: 'Kie API Key',
      type: 'password',
      group: 'kie',
      tab: 'ai',
    },
    ...KIE_ROUTABLE_MODELS.map(
      ({ id, label }): Setting => ({
        name: imageProviderSetting(id),
        title: label,
        type: 'select',
        group: 'kie',
        tab: 'ai',
        defaultValue: 'fal',
        options: [
          { label: 'Fal', value: 'fal' },
          { label: 'Kie', value: 'kie' },
        ],
      })
    ),
    // ─── AI / Fal ────────────────────────────────────────────────────
    {
      name: 'fal_api_key',
      title: 'API Key',
      type: 'password',
      placeholder: 'xxx',
      group: 'fal',
      tab: 'ai',
    },
    {
      name: 'creative_studio_enabled',
      title: 'Enable Creative Studio UI',
      type: 'switch',
      tip: 'Shows the unified workspace. This does not enable paid model calls.',
      group: 'creative_studio',
      tab: 'ai',
    },
    {
      name: 'creative_paid_models_enabled',
      title: 'Enable accepted paid models',
      type: 'switch',
      tip: 'Global kill switch. Keep off until the paid acceptance plan is approved and completed.',
      group: 'creative_studio',
      tab: 'ai',
    },
    {
      name: 'creative_enabled_model_ids',
      title: 'Accepted model IDs',
      type: 'text',
      placeholder: 'seedream-5-pro,seedream-5-flash',
      tip: 'Comma-separated allowlist. Both this list and the global paid-model switch are required.',
      group: 'creative_studio',
      tab: 'ai',
    },
    // ─── Analytics / Google Analytics ────────────────────────────────
    {
      name: 'google_analytics_id',
      title: 'Measurement ID',
      type: 'text',
      placeholder: 'G-XXXXXXXXXX',
      group: 'google_analytics',
      tab: 'analytics',
    },

    // ─── Analytics / Plausible ───────────────────────────────────────
    {
      name: 'plausible_domain',
      title: 'Domain',
      type: 'text',
      placeholder: 'example.com',
      tip: 'The domain registered in your Plausible dashboard',
      group: 'plausible',
      tab: 'analytics',
    },
    {
      name: 'plausible_src',
      title: 'Script Src',
      type: 'text',
      placeholder: 'https://plausible.io/js/script.js',
      tip: 'Use https://plausible.io/js/script.js for cloud, or your self-hosted URL',
      group: 'plausible',
      tab: 'analytics',
    },

    // ─── Customer Service / Crisp ───────────────────────────────────
    {
      name: 'crisp_enabled',
      title: 'Enable Crisp',
      type: 'switch',
      group: 'crisp',
      tab: 'customer_service',
    },
    {
      name: 'crisp_website_id',
      title: 'Website ID',
      type: 'text',
      placeholder: 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx',
      group: 'crisp',
      tab: 'customer_service',
    },

    // ─── Customer Service / Tawk.to ─────────────────────────────────
    {
      name: 'tawk_enabled',
      title: 'Enable Tawk.to',
      type: 'switch',
      group: 'tawk',
      tab: 'customer_service',
    },
    {
      name: 'tawk_property_id',
      title: 'Property ID',
      type: 'text',
      placeholder: 'xxxxxxxxxxxxxxxxxxxxxxxx',
      group: 'tawk',
      tab: 'customer_service',
    },
    {
      name: 'tawk_widget_id',
      title: 'Widget ID',
      type: 'text',
      placeholder: '1xxxxx/default',
      group: 'tawk',
      tab: 'customer_service',
    },

    // ─── Customer Service / Generation Feedback ─────────────────────
    {
      name: 'generation_feedback_enabled',
      title: 'Enable generation feedback',
      type: 'switch',
      defaultValue: 'true',
      group: 'generation_feedback',
      tab: 'customer_service',
    },
    {
      name: 'generation_feedback_reward_credits',
      title: 'Reward credits',
      type: 'number',
      defaultValue: '10',
      tip: 'Granted once after an administrator approves useful feedback.',
      group: 'generation_feedback',
      tab: 'customer_service',
    },
    {
      name: 'generation_feedback_reward_valid_days',
      title: 'Reward validity (days)',
      type: 'number',
      defaultValue: '30',
      group: 'generation_feedback',
      tab: 'customer_service',
    },
    {
      name: 'generation_feedback_delay_seconds',
      title: 'Popup delay (seconds)',
      type: 'number',
      defaultValue: '5',
      tip: 'Counts only after a successful paid result is available.',
      group: 'generation_feedback',
      tab: 'customer_service',
    },
    {
      name: 'generation_feedback_rollout_percent',
      title: 'Rollout percentage',
      type: 'number',
      defaultValue: '100',
      tip: 'Stable per-user rollout between 0 and 100.',
      group: 'generation_feedback',
      tab: 'customer_service',
    },
    {
      name: 'generation_feedback_launch_at',
      title: 'Eligible task start time',
      type: 'text',
      defaultValue: '2026-09-29T00:00:00.000Z',
      tip: 'ISO timestamp. Earlier generations never trigger the popup.',
      group: 'generation_feedback',
      tab: 'customer_service',
    },
  ];
}
