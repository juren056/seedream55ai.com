import { createFileRoute } from '@tanstack/react-router';

import { getAuth } from '@/core/auth';
import {
  deleteCreativeAsset,
  readCreativeAsset,
} from '@/core/storage/creative-assets';
import { assertSameOriginWrite } from '@/lib/request-origin';
import { respData, respErr } from '@/lib/resp';

async function read({
  request,
  params,
}: {
  request: Request;
  params: { id: string };
}) {
  try {
    return (
      (await readCreativeAsset(params.id, undefined, request.method)) ||
      respErr('Asset not found', { status: 404 })
    );
  } catch {
    return respErr('Asset unavailable', { status: 503 });
  }
}
async function DELETE({
  request,
  params,
}: {
  request: Request;
  params: { id: string };
}) {
  try {
    assertSameOriginWrite(request);
    const user = (await getAuth().api.getSession({ headers: request.headers }))
      ?.user;
    if (!user) return respErr('Unauthorized', { status: 401 });
    return respData({ deleted: await deleteCreativeAsset(params.id, user.id) });
  } catch {
    return respErr('Unable to delete asset', { status: 503 });
  }
}
export const Route = createFileRoute('/api/studio/assets/$id')({
  server: { handlers: { GET: read, HEAD: read, DELETE } },
});
