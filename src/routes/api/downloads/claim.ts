import { createFileRoute } from '@tanstack/react-router';

import { getAuth } from '@/core/auth';
import {
  claimArtworkDownload,
  DOWNLOAD_LIMIT_CODE,
  DownloadLimitError,
} from '@/modules/downloads/service';
import { assertSameOriginWrite } from '@/lib/request-origin';
import { respData, respErr, respJson } from '@/lib/resp';

async function POST({ request }: { request: Request }) {
  try {
    try {
      assertSameOriginWrite(request);
    } catch {
      return respErr('Invalid request origin', { status: 403 });
    }
    const user = (await getAuth().api.getSession({ headers: request.headers }))
      ?.user;
    if (!user) return respErr('Unauthorized', { status: 401 });
    return respData(await claimArtworkDownload(user.id), {
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch (error) {
    if (error instanceof DownloadLimitError)
      return respJson(DOWNLOAD_LIMIT_CODE, error.message, undefined, {
        status: 402,
        headers: { 'Cache-Control': 'private, no-store' },
      });
    return respErr('Unable to verify download access', { status: 503 });
  }
}
export const Route = createFileRoute('/api/downloads/claim')({
  server: { handlers: { POST } },
});
