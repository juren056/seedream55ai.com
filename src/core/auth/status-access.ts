import { AsyncLocalStorage } from 'node:async_hooks';

import { envConfigs } from '@/config';

const attempts = new AsyncLocalStorage<{ blockedUserId?: string }>();
export function withStatusAuthAttempt<T>(action: () => Promise<T>) {
  return attempts.run({}, async () => ({
    result: await action(),
    blockedUserId: attempts.getStore()?.blockedUserId,
  }));
}
/** Called exclusively by the verified session-creation hook, never by request JSON. */
export function rememberBlockedStatusIdentity(userId: string) {
  const current = attempts.getStore();
  if (current) current.blockedUserId = userId;
}
const cookieName = 'seedream_status_access',
  ttl = 15 * 60,
  encoder = new TextEncoder();
const encode = (s: string) => Buffer.from(s).toString('base64url');
async function sign(value: string) {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(envConfigs.auth_secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  return Buffer.from(
    await crypto.subtle.sign(
      'HMAC',
      key,
      encoder.encode('account-status-only:' + value)
    )
  ).toString('base64url');
}
export async function statusAccessCookie(userId: string, request: Request) {
  const value = encode(
    JSON.stringify({
      sub: userId,
      exp: Date.now() + ttl * 1000,
      aud: 'status-only',
    })
  );
  return `${cookieName}=${value}.${await sign(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${ttl}${new URL(request.url).protocol === 'https:' ? '; Secure' : ''}`;
}
export function clearStatusAccessCookie(request: Request) {
  return `${cookieName}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${new URL(request.url).protocol === 'https:' ? '; Secure' : ''}`;
}
export async function readStatusAccess(request: Request) {
  const raw = request.headers
    .get('cookie')
    ?.split(';')
    .map((v) => v.trim())
    .find((v) => v.startsWith(cookieName + '='))
    ?.slice(cookieName.length + 1);
  if (!raw || raw.length > 2048) return null;
  try {
    const [value, signature, ...extra] = raw.split('.');
    if (extra.length || !signature) return null;
    const expected = await sign(value);
    if (signature.length !== expected.length) return null;
    let diff = 0;
    for (let i = 0; i < expected.length; i++)
      diff |= signature.charCodeAt(i) ^ expected.charCodeAt(i);
    if (diff) return null;
    const data = JSON.parse(Buffer.from(value, 'base64url').toString());
    return data.aud === 'status-only' &&
      typeof data.sub === 'string' &&
      data.sub.length <= 191 &&
      Number.isFinite(data.exp) &&
      data.exp > Date.now() &&
      data.exp <= Date.now() + ttl * 1000
      ? data.sub
      : null;
  } catch {
    return null;
  }
}
