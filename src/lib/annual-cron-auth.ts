const encoder = new TextEncoder();
async function key(secret: string) {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}
export async function annualCronSignature(secret: string, time: string) {
  const signed = await crypto.subtle.sign(
    'HMAC',
    await key(secret),
    encoder.encode(`annual-credit-tick:${time}`)
  );
  return Array.from(new Uint8Array(signed), (value) =>
    value.toString(16).padStart(2, '0')
  ).join('');
}
export async function verifyAnnualCronSignature(
  secret: string,
  time: string,
  signature: string,
  now = Date.now()
) {
  if (
    !secret ||
    !/^\d{13}$/.test(time) ||
    Math.abs(now - Number(time)) > 60_000 ||
    !/^[a-f0-9]{64}$/.test(signature)
  )
    return false;
  const bytes = Uint8Array.from(signature.match(/../g)!, (value) =>
    parseInt(value, 16)
  );
  return crypto.subtle.verify(
    'HMAC',
    await key(secret),
    bytes,
    encoder.encode(`annual-credit-tick:${time}`)
  );
}
