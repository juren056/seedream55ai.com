import { createFileRoute } from '@tanstack/react-router';

import { getAuth } from '@/core/auth';
import { envConfigs } from '@/config';
import {
  acquisitionInputSchema,
  isAcquisitionPage,
  nextAcquisition,
} from '@/lib/acquisition';
import {
  acquisitionCookieHeader,
  readAcquisition,
} from '@/lib/acquisition-cookie';
import { respData, respErr } from '@/lib/resp';

async function POST({ request }: { request: Request }) {
  const headers = new Headers({ 'Cache-Control': 'private, no-store' });
  if (request.headers.get('origin') !== new URL(request.url).origin)
    return respErr('Forbidden', { status: 403, headers });
  try {
    if (Number(request.headers.get('content-length')) > 8192)
      return respErr('Payload too large', { status: 413, headers });
    const raw = await request.text();
    if (raw.length > 8192)
      return respErr('Payload too large', { status: 413, headers });
    const parsed = acquisitionInputSchema.safeParse(JSON.parse(raw));
    if (!parsed.success)
      return respErr('Invalid attribution input', { status: 400, headers });
    const session = await getAuth().api.getSession({
      headers: request.headers,
    });
    if (session?.user) {
      headers.append('Set-Cookie', acquisitionCookieHeader(request));
      return respData({ captured: false }, { headers });
    }
    if (!isAcquisitionPage(parsed.data.path))
      return respData({ captured: false }, { headers });
    const state = nextAcquisition(
      readAcquisition(request, envConfigs.auth_secret),
      parsed.data,
      new URL(request.url).hostname
    );
    const cookie = acquisitionCookieHeader(
      request,
      state,
      envConfigs.auth_secret
    );
    if (cookie.length > 3800)
      return respErr('Attribution too large', { status: 400, headers });
    headers.append('Set-Cookie', cookie);
    return respData({ captured: true }, { headers });
  } catch (error) {
    return respErr('Unable to capture attribution', {
      status: error instanceof SyntaxError ? 400 : 503,
      headers,
    });
  }
}
export const Route = createFileRoute('/api/acquisition')({
  server: { handlers: { POST } },
});
