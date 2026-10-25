import retiredPaths from '@/config/retired-public-paths.json';

const retired = new Set(retiredPaths);

/** Retired content has no equivalent Seedream article: do not soft-404 it to home. */
export function isRetiredPublicPath(path: string): boolean {
  let decoded: string;
  try {
    decoded = decodeURIComponent(path);
  } catch {
    return false;
  }
  const normalized =
    decoded
      .toLowerCase()
      .replace(/\.html\/?$/, '')
      .replace(/\/+$/, '') || '/';
  const unlocalized =
    normalized.replace(
      /^\/(?:zh-tw|zh|en|de|fr|es|it|pt|ru|ja|ko|ar|hi|id|tr|vi|th|nl|pl|hu)(?=\/|$)/,
      ''
    ) || '/';
  return (
    retired.has(unlocalized) || /^\/nano-banana(?:[/-]|$)/.test(unlocalized)
  );
}

/** Neutral display copy; original attribution remains in the downloadable credits. */
export function neutralPromptCopy(text: string): string {
  return text.replace(
    /nano[\s_-]*banana(?:[\s_-]*(?:pro|lite|\d+(?:[.\s_-]\d+)*))?/gi,
    'image model'
  );
}
