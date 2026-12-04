const encoder = new TextEncoder();
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object')
    return `{${Object.entries(value)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`)
      .join(',')}}`;
  return JSON.stringify(value) ?? 'null';
}
export function generationQuoteInput(body: Record<string, unknown>) {
  return Object.fromEntries(
    [
      'model',
      'operation',
      'prompt',
      'imageUrls',
      'size',
      'quality',
      'resolution',
      'outputFormat',
      'outputCount',
      'maskUrl',
      'editParentId',
      'editBranchId',
      'conversationParts',
      'maxImages',
      'recognizeText',
      'duration',
      'aspectRatio',
      'generateAudio',
    ].map((key) => [key, body[key]])
  );
}
async function digest(value: unknown) {
  return Array.from(
    new Uint8Array(
      await crypto.subtle.digest('SHA-256', encoder.encode(canonical(value)))
    )
  )
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
async function key(secret: string) {
  if (secret.length < 32) throw new Error('Quote signing is not configured');
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}
export async function issueGenerationQuote(params: {
  userId: string;
  intent: string;
  input: Record<string, unknown>;
  credits: number;
  version: string;
  secret: string;
  now?: number;
}) {
  if (!/^[a-zA-Z0-9_-]{16,100}$/.test(params.intent))
    throw new Error('Invalid client intent');
  const payload = {
    userId: params.userId,
    intent: params.intent,
    hash: await digest(generationQuoteInput(params.input)),
    credits: params.credits,
    version: params.version,
    expires: (params.now ?? Date.now()) + 5 * 60_000,
  };
  const encoded = btoa(JSON.stringify(payload));
  const signature = new Uint8Array(
    await crypto.subtle.sign(
      'HMAC',
      await key(params.secret),
      encoder.encode(encoded)
    )
  );
  return `${encoded}.${btoa(String.fromCharCode(...signature))}`;
}
export async function verifyGenerationQuote(params: {
  token: string;
  userId: string;
  intent: string;
  input: Record<string, unknown>;
  secret: string;
  now?: number;
}) {
  if (params.token.length > 4096) throw new Error('Invalid quote');
  const [encoded, signature, extra] = params.token.split('.');
  if (!encoded || !signature || extra) throw new Error('Invalid quote');
  const valid = await crypto.subtle.verify(
    'HMAC',
    await key(params.secret),
    Uint8Array.from(atob(signature), (c) => c.charCodeAt(0)),
    encoder.encode(encoded)
  );
  if (!valid) throw new Error('Invalid quote signature');
  const payload = JSON.parse(atob(encoded));
  if (
    payload.userId !== params.userId ||
    payload.intent !== params.intent ||
    payload.expires <= (params.now ?? Date.now()) ||
    payload.hash !== (await digest(generationQuoteInput(params.input)))
  )
    throw new Error('Quote expired or request changed');
  return {
    credits: payload.credits as number,
    version: payload.version as string,
    // Existing ai_task primary key provides an atomic uniqueness boundary.
    taskId: `intent_${await digest([params.userId, params.intent])}`,
    requestHash: payload.hash as string,
  };
}
