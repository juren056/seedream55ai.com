import { z } from 'zod';

export const ACQUISITION_DAYS = 30;
export const acquisitionChannels = [
  'paid',
  'search',
  'social',
  'ai',
  'email',
  'referral',
  'campaign',
  'direct_unknown',
] as const;
const clean = (value: string, max: number) =>
  value
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, max);
export function acquisitionPath(path: string) {
  const value = path.split(/[?#]/)[0];
  if (
    !value.startsWith('/') ||
    value.startsWith('//') ||
    /[\\\u0000-\u001f]/.test(value)
  )
    return '/';
  return value.slice(0, 160);
}
export function isAcquisitionPage(path: string) {
  return !/^\/(?:zh\/|ja\/)?(?:api|admin|settings|reset-password|verify-email|checkout)(?:\/|$)/.test(
    acquisitionPath(path)
  );
}
const utmSchema = z.object({
  source: z.string().max(200).optional(),
  medium: z.string().max(200).optional(),
  campaign: z.string().max(200).optional(),
  content: z.string().max(200).optional(),
  term: z.string().max(200).optional(),
});
export const acquisitionInputSchema = z.object({
  path: z.string().max(2048),
  referrer: z.string().max(512).default(''),
  utm: utmSchema.default({}),
});
export const acquisitionTouchSchema = z.object({
  source: z.string().max(100),
  channel: z.enum(acquisitionChannels),
  medium: z.string().max(40),
  campaign: z.string().max(80),
  content: z.string().max(80),
  term: z.string().max(80),
  referrerHost: z.string().max(100),
  path: z.string().max(160),
  at: z.string().datetime(),
  evidence: z.enum(['utm', 'referrer', 'unavailable']),
});
export type AcquisitionTouch = z.infer<typeof acquisitionTouchSchema>;
export type AcquisitionInput = z.infer<typeof acquisitionInputSchema>;
export const acquisitionCookieSchema = z.object({
  v: z.literal(1),
  visitorId: z.string().uuid(),
  first: acquisitionTouchSchema,
  last: acquisitionTouchSchema,
  currentPath: z.string().max(160),
  expiresAt: z.number(),
});
export type AcquisitionCookie = z.infer<typeof acquisitionCookieSchema>;
export type AcquisitionView = {
  first: AcquisitionTouch;
  last: AcquisitionTouch;
  signupPath: string;
  signupMethod: string;
  status: string;
};
const belongs = (host: string, domains: string[]) =>
  domains.some((d) => host === d || host.endsWith('.' + d));
const searchDomains = [
  'google.com',
  'google.co.jp',
  'google.co.uk',
  'google.com.hk',
  'google.com.tw',
  'google.de',
  'google.fr',
  'google.ca',
  'google.com.au',
  'bing.com',
  'duckduckgo.com',
  'yahoo.com',
  'baidu.com',
  'yandex.com',
  'yandex.ru',
  'ecosia.org',
];
const socialDomains = [
  'x.com',
  'twitter.com',
  't.co',
  'facebook.com',
  'instagram.com',
  'reddit.com',
  'linkedin.com',
  'youtube.com',
  'tiktok.com',
  'pinterest.com',
  'weibo.com',
  'xiaohongshu.com',
];
const aiDomains = [
  'chatgpt.com',
  'chat.openai.com',
  'perplexity.ai',
  'claude.ai',
  'gemini.google.com',
  'copilot.microsoft.com',
];
export function acquisitionTouch(
  input: AcquisitionInput,
  ownHost: string,
  now = new Date()
): AcquisitionTouch {
  let host = '';
  try {
    const ref = new URL(input.referrer);
    if (
      ['http:', 'https:'].includes(ref.protocol) &&
      !ref.username &&
      !ref.password
    )
      host = ref.hostname.toLowerCase();
  } catch {
    /* Referrer can legitimately be absent. */
  }
  if (
    host.replace(/^www\./, '') === ownHost.replace(/^www\./, '') ||
    ['accounts.google.com'].includes(host)
  )
    host = '';
  host = host.slice(0, 100);
  const u = input.utm;
  const source = clean(u.source || '', 60).toLowerCase(),
    medium = clean(u.medium || '', 40).toLowerCase();
  const campaign = clean(u.campaign || '', 80),
    content = clean(u.content || '', 80),
    term = clean(u.term || '', 80);
  const tagged = !!(source || medium || campaign || content || term);
  let channel: AcquisitionTouch['channel'] = 'direct_unknown';
  let inferred = host.replace(/^www\./, '');
  if (tagged) {
    if (/^(cpc|ppc|paid|paid_social|paid_search|display|cpm)$/.test(medium))
      channel = 'paid';
    else if (medium === 'email') channel = 'email';
    else if (/^(social|social_media|organic_social)$/.test(medium))
      channel = 'social';
    else if (
      medium === 'organic' &&
      /^(google|bing|baidu|duckduckgo|yahoo|yandex)$/.test(source)
    )
      channel = 'search';
    else if (/^(chatgpt|perplexity|claude|gemini|copilot)$/.test(source))
      channel = 'ai';
    else channel = 'campaign';
  } else if (host) {
    channel = belongs(host, aiDomains)
      ? 'ai'
      : belongs(host, searchDomains)
        ? 'search'
        : belongs(host, socialDomains)
          ? 'social'
          : 'referral';
    if (host === 't.co' || belongs(host, ['x.com', 'twitter.com']))
      inferred = 'x';
    else if (channel === 'search' && /(^|\.)google\./.test(host))
      inferred = 'google';
    else {
      const brands: Record<string, string[]> = {
        bing: ['bing.com'],
        baidu: ['baidu.com'],
        duckduckgo: ['duckduckgo.com'],
        chatgpt: ['chatgpt.com', 'chat.openai.com'],
        claude: ['claude.ai'],
        gemini: ['gemini.google.com'],
        perplexity: ['perplexity.ai'],
        copilot: ['copilot.microsoft.com'],
        facebook: ['facebook.com'],
        reddit: ['reddit.com'],
        youtube: ['youtube.com'],
        instagram: ['instagram.com'],
        linkedin: ['linkedin.com'],
        tiktok: ['tiktok.com'],
      };
      for (const [brand, domains] of Object.entries(brands))
        if (belongs(host, domains)) {
          inferred = brand;
          break;
        }
    }
  }
  return {
    source: tagged ? source || 'unknown' : inferred || 'direct_unknown',
    channel,
    medium,
    campaign,
    content,
    term,
    referrerHost: host,
    path: acquisitionPath(input.path),
    at: now.toISOString(),
    evidence: tagged ? 'utm' : host ? 'referrer' : 'unavailable',
  };
}
export function nextAcquisition(
  previous: AcquisitionCookie | null,
  input: AcquisitionInput,
  ownHost: string,
  now = new Date()
): AcquisitionCookie {
  const touch = acquisitionTouch(input, ownHost, now);
  if (!previous || previous.expiresAt <= now.getTime())
    return {
      v: 1,
      visitorId: crypto.randomUUID(),
      first: touch,
      last: touch,
      currentPath: touch.path,
      expiresAt: now.getTime() + ACQUISITION_DAYS * 86400000,
    };
  // Direct visits and internal navigation never replace the last identifiable source.
  return {
    ...previous,
    last: touch.channel === 'direct_unknown' ? previous.last : touch,
    currentPath: touch.path,
  };
}
