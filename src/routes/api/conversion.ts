import { createFileRoute } from '@tanstack/react-router';

import { getAuth } from '@/core/auth';
import { recordConversion } from '@/core/conversion/events';
import { respData, respErr } from '@/lib/resp';

async function POST({ request }: { request: Request }) {
  const origin = request.headers.get('origin');
  if (origin !== new URL(request.url).origin)
    return respErr('Forbidden', { status: 403 });
  const session = await getAuth().api.getSession({ headers: request.headers });
  if (!session?.user) return respErr('Unauthorized', { status: 401 });
  if (Number(request.headers.get('content-length') || 0) > 1024)
    return respErr('Too large', { status: 413 });
  const text = await request.text();
  if (text.length > 1024) return respErr('Too large', { status: 413 });
  let body: { event?: string; product?: string };
  try {
    body = JSON.parse(text);
  } catch {
    return respErr('Invalid JSON', { status: 400 });
  }
  if (body?.event !== 'purchase_click')
    return respErr('Invalid event', { status: 400 });
  // Browser events cannot forge signup, paid or other authoritative server events.
  // Coalesce rapid/replayed clicks per user/product into a ten-second bucket.
  const product =
    typeof body.product === 'string' ? body.product.slice(0, 80) : '';
  await recordConversion({
    id: `click:${session.user.id}:${Math.floor(Date.now() / 10000)}`,
    userId: session.user.id,
    kind: 'purchase_click',
    detail: { product, source: 'browser' },
  });
  return respData({ accepted: true });
}
export const Route = createFileRoute('/api/conversion')({
  server: { handlers: { POST } },
});
