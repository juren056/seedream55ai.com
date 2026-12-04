/** Initial screening only. A human determines usefulness, regardless of sentiment. */
export function feedbackQuality(
  text: string
): 'required' | 'long' | 'short' | 'repeated' | null {
  const value = text
    .normalize('NFKC')
    .replace(/[\p{Cf}]/gu, '')
    .trim();
  if (!value) return 'required';
  if (value.length > 2000) return 'long';
  const letters = value.match(/[\p{L}\p{N}]/gu) || [];
  const cjk =
    value.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu) ||
    [];
  const words = value.match(/[\p{L}\p{N}]+(?:['’-][\p{L}]+)*/gu) || [];
  if (cjk.length ? cjk.length < 15 : words.length < 8) return 'short';
  if (
    new Set(letters.map((c) => c.toLowerCase())).size < 5 ||
    /(.{1,12})\1{3,}/u.test(value) ||
    new Set(words.map((w) => w.toLowerCase())).size < (cjk.length ? 1 : 4)
  )
    return 'repeated';
  return null;
}
