import { m } from '@/paraglide/messages.js';

import { resolveContentPolicyCategory } from './content-policy-category';

export function contentPolicyLabel(
  category: string,
  source: string,
  error?: string | null
) {
  const resolved = resolveContentPolicyCategory(category, source, error);
  switch (resolved) {
    case 'provider_sexual_content':
    case 'sexual':
      return m['admin.generations.policy.sexual']();
    case 'provider_minor_safety':
      return m['admin.generations.policy.minors']();
    case 'provider_violence':
    case 'violence':
    case 'violence_graphic':
      return m['admin.generations.policy.violence']();
    case 'provider_hate':
    case 'hate':
    case 'hate_threatening':
      return m['admin.generations.policy.hate']();
    case 'provider_self_harm':
    case 'self-harm':
    case 'self-harm_intent':
    case 'self-harm_instructions':
      return m['admin.generations.policy.self_harm']();
    case 'provider_policy':
    case 'provider_policy_unspecified':
      return m['admin.generations.policy.unspecified']();
    case 'provider_nsfw':
    case 'seeapi_nsfw':
      return m['admin.generations.policy.nsfw']();
    case 'sexual_minors':
      return m['admin.generations.policy.sexual_minors']();
    case 'harassment':
    case 'harassment_threatening':
      return m['admin.generations.policy.harassment']();
    case 'illicit':
    case 'illicit_violent':
      return m['admin.generations.policy.illicit']();
    case 'moderation_unavailable':
      return m['admin.generations.policy.unavailable']();
    default:
      return resolved || '—';
  }
}
