import { createHmac, timingSafeEqual } from 'node:crypto';

import { acquisitionCookieSchema, type AcquisitionCookie } from './acquisition';

export const ACQUISITION_COOKIE = 'seedream_acquisition_v1';
export function signAcquisition(value: AcquisitionCookie, secret: string) {
  const payload = Buffer.from(JSON.stringify(value)).toString('base64url');
  return (
    payload +
    '.' +
    createHmac('sha256', secret)
      .update('acquisition:' + payload)
      .digest('base64url')
  );
}
export function readAcquisition(
  request: Request | undefined,
  secret: string,
  now = Date.now()
): AcquisitionCookie | null {
  try {
    const raw = request?.headers
      .get('cookie')
      ?.split(';')
      .map((x) => x.trim())
      .find((x) => x.startsWith(ACQUISITION_COOKIE + '='))
      ?.slice(ACQUISITION_COOKIE.length + 1);
    if (!raw || raw.length > 3800) return null;
    const [payload, signature, ...extra] = raw.split('.');
    if (extra.length || !signature) return null;
    const expected = createHmac('sha256', secret)
      .update('acquisition:' + payload)
      .digest();
    const actual = Buffer.from(signature, 'base64url');
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected))
      return null;
    const parsed = acquisitionCookieSchema.parse(
      JSON.parse(Buffer.from(payload, 'base64url').toString())
    );
    if (
      parsed.expiresAt <= now ||
      parsed.expiresAt > now + 31 * 86400000 ||
      Date.parse(parsed.first.at) > now + 60000 ||
      Date.parse(parsed.last.at) > now + 60000
    )
      return null;
    return parsed;
  } catch {
    return null;
  }
}
export function acquisitionCookieHeader(
  request: Request,
  value?: AcquisitionCookie,
  secret = ''
) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  const age = value
    ? Math.max(0, Math.floor((value.expiresAt - Date.now()) / 1000))
    : 0;
  return `${ACQUISITION_COOKIE}=${value ? signAcquisition(value, secret) : ''}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${secure}`;
}
