import { createFileRoute } from '@tanstack/react-router';

import { getAuth } from '@/core/auth';
import {
  claimArtworkDownload,
  DOWNLOAD_LIMIT_CODE,
  downloadAllowance,
  DownloadLimitError,
  releaseFailedArtworkDownload,
} from '@/modules/downloads/service';
import { getMagi2Download } from '@/modules/images/model-launch';
import { respErr, respJson } from '@/lib/resp';

async function GET({ request }: { request: Request }) {
  try {
    const user = (await getAuth().api.getSession({ headers: request.headers }))
      ?.user;
    if (!user) return respErr('Unauthorized', { status: 401 });
    if (request.headers.get('sec-fetch-site') === 'cross-site')
      return respErr('Invalid origin', { status: 403 });
    const id = new URL(request.url).searchParams.get('id') || '';
    const url = await getMagi2Download(id, user.id);
    if (!url) return respErr('Video not found', { status: 404 });
    const allowance = await downloadAllowance(user.id);
    if (!allowance.paid && allowance.remaining === 0)
      throw new DownloadLimitError();
    const response = await fetch(url, {
      redirect: 'error',
      signal: AbortSignal.timeout(30_000),
    });
    if (
      !response.ok ||
      !response.body ||
      !response.headers.get('content-type')?.startsWith('video/')
    )
      return respErr('Video unavailable', { status: 502 });
    const receipt = await claimArtworkDownload(user.id),
      reader = response.body.getReader();
    const body = new ReadableStream<Uint8Array>({
      async pull(controller) {
        try {
          const next = await reader.read();
          if (next.done) controller.close();
          else controller.enqueue(next.value);
        } catch (error) {
          if (receipt?.usedAt)
            await releaseFailedArtworkDownload(user.id, receipt.usedAt).catch(
              () => undefined
            );
          controller.error(error);
        }
      },
      cancel(reason) {
        return reader.cancel(reason);
      },
    });
    return new Response(body, {
      headers: {
        'Content-Type': 'video/mp4',
        'Content-Disposition': 'attachment; filename="magi-2-video.mp4"',
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    if (error instanceof DownloadLimitError)
      return respJson(DOWNLOAD_LIMIT_CODE, error.message, undefined, {
        status: 402,
      });
    return respErr(error instanceof Error ? error.message : 'Download failed');
  }
}
export const Route = createFileRoute('/api/media-tools/magi-2-download')({
  server: { handlers: { GET } },
});
