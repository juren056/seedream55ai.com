// Typed client for the app's REST endpoints (src/routes/api/**).
// Unwraps the resp.ts envelope: { code: 0 | -1, message, data? }.
import { notifyDownloadLimit } from '@/lib/download-events';
import { seedreamWorkflowsV2Enabled } from '@/lib/seedream-workflow-flags';

export class ApiError extends Error {
  constructor(
    public code: number,
    message: string,
    public data?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface PageResult<T> {
  items: T[];
  total: number;
}

export interface PageParams {
  page: number;
  pageSize: number;
  search?: string;
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      ...(init?.body && !(init.body instanceof FormData)
        ? { 'Content-Type': 'application/json' }
        : {}),
      ...init?.headers,
    },
  });
  const json = await res
    .json()
    .catch(() => ({ code: -1, message: res.statusText || 'Request failed' }));
  if (!res.ok || json.code !== 0) {
    throw new ApiError(
      json.code ?? -1,
      json.message || 'Request failed',
      json.data
    );
  }
  // respOk() omits data entirely — callers expecting void get undefined.
  return json.data as T;
}

export const apiGet = <T>(url: string, init?: RequestInit) =>
  request<T>(url, init);

const studioIntents = new Map<
  string,
  { id: string; pending?: Promise<unknown> }
>();

export const apiPost = async <T = void>(
  url: string,
  body?: unknown,
  signal?: AbortSignal
): Promise<T> => {
  if (url !== '/api/studio/run' || !seedreamWorkflowsV2Enabled)
    return postRequest<T>(url, body, signal);
  const input = (body ?? {}) as Record<string, unknown>;
  const requestKey = JSON.stringify(input);
  let intent = studioIntents.get(requestKey);
  if (intent?.pending) return intent.pending as Promise<T>;
  if (!intent) {
    if (studioIntents.size >= 100)
      throw new ApiError(
        -1,
        'Too many unresolved requests. Review your task history before retrying.'
      );
    intent = {
      id:
        typeof input.clientIntentId === 'string'
          ? input.clientIntentId
          : crypto.randomUUID(),
    };
    studioIntents.set(requestKey, intent);
  }
  const current = intent;
  const pending = postRequest<T>(
    url,
    { ...input, clientIntentId: current.id },
    signal
  );
  current.pending = pending;
  try {
    const result = await pending;
    studioIntents.delete(requestKey);
    return result;
  } finally {
    // Keep the same intent after an ambiguous network failure. A retry must
    // recover the existing task, not buy another generation.
    current.pending = undefined;
  }
};

const postRequest = async <T = void>(
  url: string,
  body?: unknown,
  signal?: AbortSignal
): Promise<T> => {
  if (
    ['/api/studio/run', '/api/images/generate', '/api/images/edit'].includes(
      url
    )
  ) {
    const { pricingInput } = await import('@/lib/generation-quote');
    const input = (body ?? {}) as Record<string, unknown>;
    const quote = await request<
      import('@/lib/generation-quote').GenerationQuote
    >('/api/studio/quote', {
      method: 'POST',
      body: JSON.stringify(pricingInput(url, input)),
      signal: AbortSignal.timeout(15_000),
    });
    if (
      typeof input.confirmedCredits === 'number' &&
      (input.confirmedCredits !== quote.credits ||
        (input.pricingVersion !== undefined &&
          input.pricingVersion !== quote.version))
    )
      throw new ApiError(
        -1,
        'The quote changed. Review the new price before generating.'
      );
    // The Generate click authorizes this request. Keep the current server
    // quote/version so it can reject changed pricing without a second dialog.
    body = {
      ...input,
      ...(quote.quoteToken ? { quoteToken: quote.quoteToken } : {}),
      confirmedCredits: quote.credits,
      pricingVersion: quote.version,
    };
  }
  return request<T>(url, {
    method: 'POST',
    body: body == null ? undefined : JSON.stringify(body),
    signal,
    keepalive:
      url === '/api/conversion' || url === '/api/notifications/task-watch',
  });
};

/** Let the browser set the multipart boundary. Uses the same error envelope as JSON requests. */
export const apiPostForm = <T>(url: string, body: FormData) =>
  request<T>(url, { method: 'POST', body });

export const apiPut = <T = void>(url: string, body?: unknown) =>
  request<T>(url, { method: 'PUT', body: JSON.stringify(body) });

export const apiPatch = <T = void>(url: string, body?: unknown) =>
  request<T>(url, { method: 'PATCH', body: JSON.stringify(body) });

export const apiDelete = <T = void>(url: string) =>
  request<T>(url, { method: 'DELETE' });

/** Tool pipelines require an image; official downloads may also contain video or an archive. */
async function readBlob(url: string, download: boolean): Promise<Blob> {
  const response = await fetch(url);
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    if (error?.code === 40201) notifyDownloadLimit();
    throw new ApiError(
      error?.code ?? -1,
      error?.message || 'Download failed',
      error?.data
    );
  }
  const contentType = (response.headers.get('content-type') || '')
    .split(';')[0]
    .trim()
    .toLowerCase();
  if (
    !contentType.startsWith('image/') &&
    !(
      download &&
      (contentType.startsWith('video/') || contentType === 'application/zip')
    )
  ) {
    throw new ApiError(
      -1,
      download
        ? 'The result was not a downloadable artwork'
        : 'The result was not an image'
    );
  }
  return response.blob();
}
export const apiGetBlob = (url: string): Promise<Blob> => readBlob(url, false);
export const apiDownloadBlob = (url: string): Promise<Blob> =>
  readBlob(url, true);

// Query-string builder for paginated list endpoints.
export function pageQuery(base: string, p: PageParams) {
  const params = new URLSearchParams({
    page: String(p.page),
    pageSize: String(p.pageSize),
  });
  if (p.search) params.set('search', p.search);
  return `${base}?${params}`;
}
