/** Credential check only. No generation, balance charge, or model switching. */
export async function checkApineedConnection(apiKey: string) {
  if (!apiKey.trim()) throw new Error('APINeed API key is required');
  let response: Response;
  try {
    response = await fetch('https://apineed.com/v1/models', {
      headers: {
        Authorization: `Bearer ${apiKey.trim()}`,
        Accept: 'application/json',
      },
      // Manual is supported by the deployed Workers compatibility date.
      // Reject non-2xx below without forwarding credentials to a redirect target.
      redirect: 'manual',
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new Error(
      'APINeed connection failed. Check network access and try again.'
    );
  }
  // Never reflect provider error bodies or credentials into the administrator UI.
  if (!response.ok)
    throw new Error(`APINeed connection rejected (${response.status})`);
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error('APINeed returned an invalid model catalog');
  }
  if (
    !payload ||
    typeof payload !== 'object' ||
    !('data' in payload) ||
    !Array.isArray(payload.data) ||
    payload.data.some(
      (item: unknown) =>
        !item ||
        typeof item !== 'object' ||
        !('id' in item) ||
        typeof item.id !== 'string' ||
        !item.id.trim()
    )
  )
    throw new Error('APINeed returned an invalid model catalog');
  return { modelCount: payload.data.length };
}
