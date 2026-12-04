import { RETENTION_OFFER_MS } from './retention-offer';

const encoder = new TextEncoder();
async function key(secret: string) {
  if (secret.length < 32) throw new Error('Offer signing unavailable');
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(`retention-30-v1:${secret}`),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}
export async function signRetentionOffer(
  userId: string,
  secret: string,
  now = Date.now()
) {
  const data = {
    campaign: 'retention-30-v1',
    userId,
    startsAt: now,
    expiresAt: now + RETENTION_OFFER_MS,
  };
  const encoded = btoa(JSON.stringify(data));
  const signature = await crypto.subtle.sign(
    'HMAC',
    await key(secret),
    encoder.encode(encoded)
  );
  return `${encoded}.${btoa(String.fromCharCode(...new Uint8Array(signature)))}`;
}
export async function verifyRetentionOffer(
  token: string,
  userId: string,
  secret: string,
  now = Date.now(),
  allowExpired = false
) {
  if (typeof token !== 'string' || token.length > 4096)
    throw new Error('Invalid offer');
  const [encoded, signature, extra] = token.split('.');
  if (!encoded || !signature || extra) throw new Error('Invalid offer');
  if (
    !(await crypto.subtle.verify(
      'HMAC',
      await key(secret),
      Uint8Array.from(atob(signature), (c) => c.charCodeAt(0)),
      encoder.encode(encoded)
    ))
  )
    throw new Error('Invalid offer');
  const value = JSON.parse(atob(encoded));
  if (
    value.campaign !== 'retention-30-v1' ||
    value.userId !== userId ||
    !Number.isSafeInteger(value.startsAt) ||
    !Number.isSafeInteger(value.expiresAt) ||
    value.startsAt > now ||
    value.expiresAt - value.startsAt !== RETENTION_OFFER_MS ||
    (!allowExpired && value.expiresAt <= now)
  )
    throw new Error('Offer unavailable');
  return {
    state: value.expiresAt > now ? ('active' as const) : ('expired' as const),
    startsAt: value.startsAt as number,
    expiresAt: value.expiresAt as number,
    serverNow: now,
    percentOff: 30 as const,
  };
}
