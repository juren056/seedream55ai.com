/** Country is an IP-derived registration location, not nationality or current location. */
export function countryLabel(
  code: string | null | undefined,
  locale: string,
  unknown: string
) {
  if (!code || !/^[A-Z]{2}$/.test(code) || code === 'XX') return unknown;
  try {
    return new Intl.DisplayNames([locale], { type: 'region' }).of(code) || code;
  } catch {
    return code;
  }
}
