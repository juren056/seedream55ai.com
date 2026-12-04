import { getLocale, type Locale } from '@/paraglide/runtime.js';

import { noticeMessages } from './notice-messages';
import sourceMessages from './notice-source-map.json';

const normalize = (value: string) =>
  value
    .trim()
    .replace(/[.!]+$/, '')
    .toLowerCase();
const sourceIds = new Map(
  Object.entries(sourceMessages).map(([text, id]) => [normalize(text), id])
);
const renderedValues = new Map<Locale, Set<string>>();

function render(
  id: string,
  locale: Locale,
  inputs: Record<string, string> = {}
) {
  const text = noticeMessages.tDynamic(`notice.${id}`, inputs, { locale });
  let values = renderedValues.get(locale);
  if (!values) renderedValues.set(locale, (values = new Set()));
  values.add(text);
  if (values.size > 512) values.delete(values.values().next().value!);
  return text;
}

/** Display only: never replace stored errors or messages used by business logic. */
export function localizeNotice(
  value: unknown,
  locale: Locale = getLocale(),
  fallback: 'preserve' | 'error' = 'preserve'
): string {
  const text =
    typeof value === 'string'
      ? value
      : value instanceof Error
        ? value.message
        : '';
  if (!text.trim())
    return fallback === 'error' ? render('generic', locale) : '';
  if (renderedValues.get(locale)?.has(text)) return text;

  if (
    /^(Missing config: apineed_api_key|APINeed API key is required)$/.test(text)
  )
    return render('apineed_key_required', locale);
  const apineedStatus = text.match(/^APINeed connection rejected \((\d{3})\)$/);
  if (apineedStatus) {
    const status = apineedStatus[1];
    if (status === '401') return render('apineed_key_invalid', locale);
    if (status === '403') return render('apineed_access_denied', locale);
    if (status === '429') return render('rate_limit', locale);
    return render('apineed_http', locale, { value: status });
  }
  if (text === 'APINeed connection failed. Check network access and try again.')
    return render('apineed_network', locale);
  if (text === 'APINeed returned an invalid model catalog')
    return render('apineed_response', locale);
  if (/^APINeed\b/.test(text)) return render('generic', locale);

  const referenceLimit = text.match(
    /(?:accepts at most|At most) (\d+) reference/i
  );
  if (referenceLimit)
    return render('reference_limit', locale, { value: referenceLimit[1] });
  const restriction = text.match(
    /^Generation is temporarily restricted(?: until (\d{4}-\d{2}-\d{2}T[\d:.]+Z))?\b/i
  );
  if (restriction) {
    const date = restriction[1] && new Date(restriction[1]);
    if (date && Number.isFinite(date.getTime())) {
      const formatted = new Intl.DateTimeFormat(
        { en: 'en-US', zh: 'zh-CN', ja: 'ja-JP', es: 'es-ES' }[locale],
        {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          timeZoneName: 'short',
        }
      ).format(date);
      return render(
        /after repeated content policy violations/i.test(text)
          ? 'limit_repeated'
          : 'limit_until',
        locale,
        { value: formatted }
      );
    }
    return render('limit', locale);
  }
  const feedback = text.match(
    /^feedback_quality_(required|short|long|repeated)$/
  );
  if (feedback) return render(`feedback_${feedback[1]}`, locale);
  const exact = sourceIds.get(normalize(text));
  if (exact) return render(exact, locale);

  const promptLength = text.match(/^Prompt must contain 1[–-](\d+) characters/);
  if (promptLength)
    return render('prompt_length', locale, { value: promptLength[1] });
  const outputCount = text.match(
    /^Output count must be an integer between 1 and (\d+)/
  );
  if (outputCount)
    return render('output_count', locale, { value: outputCount[1] });
  const fileLimit = text.match(/^(".+?") exceeds the (\d+)MB limit$/);
  if (fileLimit)
    return render('file_limit', locale, {
      value: `${fileLimit[1]} (${fileLimit[2]} MB)`,
    });
  const notImage = text.match(/^(".+?") is not an image$/);
  if (notImage) return render('file_not_image', locale, { value: notImage[1] });
  const added = text.match(/^Only the first (\d+) image\(s\) will be added$/);
  if (added) return render('upload_limit', locale, { value: added[1] });
  if (
    /^(Invalid email|Invalid email address|Invalid email format)$/i.test(text)
  )
    return render('validation_email', locale);
  const minimum = text.match(
    /(?:Too small: expected string to have >=|String must contain at least |at least )(\d+)(?: characters| character|$)/i
  );
  if (minimum) return render('validation_min', locale, { value: minimum[1] });
  const maximum = text.match(
    /(?:Too big: expected string to have <=|String must contain at most |at most )(\d+)(?: characters| character|$)/i
  );
  if (maximum) return render('validation_max', locale, { value: maximum[1] });
  if (
    /^Invalid input: expected string, received (?:undefined|null)$/.test(text)
  )
    return render('validation_required', locale);
  if (
    /^Invalid input: expected number|^Too (?:small|big): expected number/.test(
      text
    )
  )
    return render('validation_number', locale);
  if (/^Upload failed:/i.test(text)) {
    const detail = localizeNotice(
      text.replace(/^Upload failed:\s*/i, ''),
      locale,
      'error'
    );
    return `${render('upload_failed', locale)} ${detail}`;
  }
  if (
    /^(?:Generation|Image|Video) request failed|^generate (?:image|video|music) failed|^Fal .+ failed:/i.test(
      text
    )
  )
    return render('provider_unavailable', locale);
  if (/^The result was withheld by the content safety system/.test(text))
    return render('output_blocked', locale);
  if (
    /safety (?:check|review).*(?:temporarily unavailable|could not)|^Generation with reference images is temporarily unavailable/.test(
      text
    )
  )
    return render('moderation_unavailable', locale);
  if (
    /blocked.*content safety|blocked.*content policy|^This request (?:was blocked|may violate)/i.test(
      text
    )
  )
    return render('content_blocked', locale);
  if (/^The AI provider rejected an input/.test(text))
    return render('input_invalid', locale);
  if (/^The AI generation service is temporarily unavailable/.test(text))
    return render('provider_unavailable', locale);
  if (
    /^This reference-image request needs an additional safety review/.test(text)
  )
    return render('content_blocked', locale);
  if (
    /\b(?:coming soon|awaiting paid acceptance|disabled for new generations|does not support|has no .+ endpoint|uses its default output|uses its provider-default output)\b|^Unsupported (?:resolution|image size|quality) for/.test(
      text
    )
  )
    return render('model_unavailable', locale);
  if (
    /^\w+ requires a reference image$|accepts at most \d+ reference images|^At most \d+ references/.test(
      text
    )
  )
    return render('reference', locale);
  if (
    /^HTTP \d+|^request failed with status|^seeapi_|^moderation_http_/.test(
      text
    )
  )
    return render('generic', locale);

  // Already localized copy and user-provided text must remain intact. Unknown
  // English technical errors get a localized fallback rather than leaking logs.
  if (
    fallback === 'error' &&
    !/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(
      text
    ) &&
    /\b(?:failed|failure|unable|could not|must|required|not found|not allowed|invalid|request|unexpected|insufficient|timeout|timed out|network|unavailable|exception|error occurred)\b|^(?:The |Your |You |This |Invalid |Unsupported |[A-Z_]{4,}$)/i.test(
      text
    )
  )
    return render('generic', locale);
  return text;
}

export function localizedStatus(value: string, locale: Locale = getLocale()) {
  const id =
    (
      {
        processing: 'processing_status',
        success: 'success',
        failed: 'failed_status',
      } as Record<string, string>
    )[value] || value;
  return noticeMessages.hasDynamicMessage(`notice.${id}`)
    ? render(id, locale)
    : value;
}
