const PROVIDER_VALIDATION_ERROR =
  /\b422\b|validation failed|invalid input|required field/i;

export function sanitizeProviderError(message: string): string {
  return message
    .replace(
      /\b(?:Bearer|Key)\s+[A-Za-z0-9_.:+/=-]+/gi,
      '[credential redacted]'
    )
    .replace(
      /((?:api[_-]?key|token|secret|authorization)["']?\s*[:=]\s*["']?)[^\s,"';&]+/gi,
      '$1[redacted]'
    )
    .replace(/https?:\/\/[^\s<>"']+/gi, '[provider URL]')
    .slice(0, 2000);
}

const PROVIDER_SAFETY_ERROR =
  /flagged by a content checker|content (?:safety|policy)|safety (?:checker|filter)|nsfw|not safe for work|moderation/i;

const PROVIDER_AVAILABILITY_ERROR =
  /fal|queue\.fal\.run|downstream service|provider (?:status|result|request)|service unavailable|request timed out/i;

export function generationFailureCategory(message: string, code = '') {
  const text = code + ' ' + message;
  if (
    /moderation_unavailable|safety review.*(?:unavailable|could not)/i.test(
      text
    )
  )
    return 'provider_5xx';
  if (
    PROVIDER_SAFETY_ERROR.test(text) ||
    /safety[_-]block|safety_quarantined|content[_-]policy/i.test(text)
  )
    return 'safety_block';
  if (/\b(?:429|quota)\b|rate limit|too many requests/i.test(text))
    return 'quota';
  if (/timeout|timed out|deadline|\b(?:408|504)\b/i.test(text))
    return 'timeout';
  if (/upload.*(?:fail|error)|(?:fail|error).*upload/i.test(text))
    return 'upload_error';
  if (/billing|insufficient (?:balance|credits)|payment required/i.test(text))
    return 'billing_error';
  if (PROVIDER_VALIDATION_ERROR.test(text)) return 'invalid_input';
  if (
    /\b(?:400|401|403|404)\b|unauthorized|invalid api key|permission denied/i.test(
      text
    )
  )
    return 'provider_4xx';
  if (/\b5\d\d\b|service unavailable|provider service failure/i.test(text))
    return 'provider_5xx';
  return 'unknown';
}

export function getPublicGenerationError(message: string): string {
  const category = generationFailureCategory(message);
  if (category === 'safety_block') {
    return 'This request was blocked by the content safety policy. Return to the editor and start a new prompt for an allowed subject, such as a product photo or landscape.';
  }
  if (category === 'invalid_input') {
    return 'The AI provider rejected an input. Check the file format, model settings and prompt, then try again.';
  }

  if (PROVIDER_AVAILABILITY_ERROR.test(message)) {
    return 'The AI generation service is temporarily unavailable. Please try again shortly. Credits are restored when a generation task fails.';
  }

  return message;
}

const GENERATION_SIGNATURE_KEYS = [
  'studioModelId',
  'operation',
  'resolution',
  'image_size',
  'aspect_ratio',
  'num_images',
  'image_urls',
  'input_images',
  'image_input',
] as const;

function comparableGenerationOptions(options: Record<string, unknown>) {
  return Object.fromEntries(
    GENERATION_SIGNATURE_KEYS.filter((key) => options[key] !== undefined).map(
      (key) => [key, options[key]]
    )
  );
}

export function isSameGenerationAttempt(
  storedOptions: string | null,
  requestedOptions: Record<string, unknown>
) {
  if (!storedOptions) return false;
  try {
    const parsed = JSON.parse(storedOptions) as Record<string, unknown>;
    if (!parsed.studioModelId || !parsed.operation) return false;
    return (
      JSON.stringify(comparableGenerationOptions(parsed)) ===
      JSON.stringify(comparableGenerationOptions(requestedOptions))
    );
  } catch {
    return false;
  }
}
