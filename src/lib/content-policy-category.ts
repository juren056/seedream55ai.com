import { isExplicitProviderViolation } from './violation-cooldown';

export const providerPolicyCategories = [
  'sexual_content',
  'minor_safety',
  'violence',
  'hate',
  'self_harm',
  'unspecified',
] as const;
export type ProviderPolicyCategory = (typeof providerPolicyCategories)[number];

// Only explicit provider reason/category declarations are evidence. Never inspect
// the user's prompt or infer a specific category from NSFW or a status code.
export function classifyProviderPolicy(
  message: string
): `provider_${ProviderPolicyCategory}` | 'provider_policy_unspecified' {
  if (!isExplicitProviderViolation(message))
    return 'provider_policy_unspecified';
  const evidence = message
    .toLowerCase()
    .matchAll(
      /(?:["']?(?:category|reason_code|policy_category)["']?\s*[:=]\s*["']?)([a-z][a-z_/-]*)|(?:blocked|rejected) (?:due to|because of|for) (sexual content|nudity|pornography|child sexual abuse|sexual minors|graphic violence|violence|hate speech|self-harm)(?=[.,;\s]|$)/g
    );
  const found = new Set<ProviderPolicyCategory>();
  const codes: Record<string, ProviderPolicyCategory> = {
    sexual: 'sexual_content',
    sexual_content: 'sexual_content',
    nudity: 'sexual_content',
    pornography: 'sexual_content',
    sexual_minors: 'minor_safety',
    'sexual/minors': 'minor_safety',
    child_sexual_abuse: 'minor_safety',
    csam: 'minor_safety',
    violence: 'violence',
    graphic_violence: 'violence',
    'violence/graphic': 'violence',
    hate: 'hate',
    hate_speech: 'hate',
    'hate/threatening': 'hate',
    self_harm: 'self_harm',
    'self-harm': 'self_harm',
    'self-harm/intent': 'self_harm',
    'self-harm/instructions': 'self_harm',
  };
  for (const match of evidence) {
    const code = (match[1] || match[2]).replaceAll(' ', '_');
    if (codes[code]) found.add(codes[code]);
  }
  // Conflicting/multiple categories remain unspecified rather than choosing one.
  return found.size === 1
    ? `provider_${[...found][0]}`
    : 'provider_policy_unspecified';
}

export function resolveContentPolicyCategory(
  category: string,
  source: string,
  error?: string | null
): string {
  if (
    source === 'provider' &&
    (category === 'provider_policy' ||
      category === 'provider_policy_unspecified')
  )
    return classifyProviderPolicy(error || '');
  return category;
}
