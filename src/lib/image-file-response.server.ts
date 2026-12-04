import { getAuth } from '@/core/auth';
import {
  creativeAssetId,
  readCreativeAsset,
} from '@/core/storage/creative-assets';
import { UTILITY_MODELS } from '@/config/creative-studio';
import {
  claimArtworkDownload,
  DOWNLOAD_LIMIT_CODE,
  downloadAllowance,
  DownloadLimitError,
  releaseFailedArtworkDownload,
} from '@/modules/downloads/service';
import {
  fetchImageForDownload,
  getImageDownloadFilename,
  readBoundedVectorResponse,
  validateEditableVectorSvg,
} from '@/modules/images/download';
import { getImageDownload } from '@/modules/images/service';
import { verifyPngAlpha } from '@/lib/png-alpha-verification';
import { enforceMinIntervalRateLimit } from '@/lib/rate-limit';
import { respData, respErr, respJson } from '@/lib/resp';

export async function imageFileResponse(
  {
    request,
    params,
  }: {
    request: Request;
    params: { id: string };
  },
  preview = false
) {
  try {
    const user = (await getAuth().api.getSession({ headers: request.headers }))
      ?.user;
    if (!user) return respErr('Unauthorized', { status: 401 });
    if (
      !preview &&
      new URL(request.url).searchParams.get('verifyAlpha') !== '1'
    ) {
      const site = request.headers.get('sec-fetch-site');
      const origin = request.headers.get('origin');
      if (
        (site && !['same-origin', 'none'].includes(site)) ||
        (origin && origin !== new URL(request.url).origin)
      )
        return respErr('Cross-origin downloads are not allowed', {
          status: 403,
        });
    }

    const requestedIndex = new URL(request.url).searchParams.get('index');
    if (
      requestedIndex !== null &&
      (!/^(0|[1-9]\d*)$/.test(requestedIndex) ||
        !Number.isSafeInteger(Number(requestedIndex)))
    ) {
      return respErr('Invalid image index', { status: 400 });
    }
    const image = await getImageDownload(
      params.id,
      requestedIndex === null ? 0 : Number(requestedIndex),
      user.id
    );
    if (!image) {
      return respErr('Image not found', { status: 404 });
    }

    if (
      !preview &&
      new URL(request.url).searchParams.get('verifyAlpha') !== '1'
    ) {
      const allowance = await downloadAllowance(user.id);
      if (!allowance.paid && allowance.remaining === 0)
        throw new DownloadLimitError();
    }
    const limited = await enforceMinIntervalRateLimit(request, {
      intervalMs: 750,
      keyPrefix:
        new URL(request.url).searchParams.get('verifyAlpha') === '1'
          ? 'image-alpha-check'
          : 'image-download',
    });
    if (limited) return limited;

    const privateId = creativeAssetId(image.imageUrl);
    const upstream = privateId
      ? await readCreativeAsset(privateId)
      : await fetchImageForDownload(image.imageUrl);
    if (!upstream) return respErr('Image not found', { status: 404 });
    const contentType = upstream.headers.get('content-type') || 'image/png';
    if (new URL(request.url).searchParams.get('verifyAlpha') === '1') {
      if (!upstream.body)
        return respErr('Image body unavailable', { status: 502 });
      const reader = upstream.body.getReader();
      const parts: Uint8Array[] = [];
      let length = 0;
      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          length += value.length;
          if (length > 30 * 1024 * 1024)
            throw new Error('PNG exceeds validation budget');
          parts.push(value);
        }
      } finally {
        await reader.cancel().catch(() => undefined);
      }
      const bytes = new Uint8Array(length);
      let position = 0;
      for (const part of parts) {
        bytes.set(part, position);
        position += part.length;
      }
      return respData(await verifyPngAlpha(bytes), {
        headers: { 'Cache-Control': 'private, no-store' },
      });
    }
    if (image.model === UTILITY_MODELS.vectorize) {
      if (!contentType.toLowerCase().startsWith('image/svg+xml')) {
        return respErr('The vector service did not return SVG', {
          status: 502,
        });
      }
      const markup = validateEditableVectorSvg(
        await readBoundedVectorResponse(upstream)
      );
      const filename = getImageDownloadFilename(params.id, 'image/svg+xml');
      if (!preview) await claimArtworkDownload(user.id);
      return new Response(markup, {
        headers: {
          'Cache-Control': 'private, no-store',
          'Content-Disposition': `${preview ? 'inline' : 'attachment'}; filename="${filename}"`,
          'Content-Type': 'image/svg+xml; charset=utf-8',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }
    const filename = getImageDownloadFilename(params.id, contentType);
    const contentLength = upstream.headers.get('content-length');
    const headers = new Headers({
      'Cache-Control': 'private, no-store',
      'Content-Disposition': `${preview ? 'inline' : 'attachment'}; filename="${filename}"`,
      'Content-Type': contentType,
      'X-Content-Type-Options': 'nosniff',
    });
    if (contentLength) headers.set('Content-Length', contentLength);

    if (!upstream.body)
      return respErr('Image body unavailable', { status: 502 });
    const receipt = preview ? undefined : await claimArtworkDownload(user.id);
    const reader = upstream.body.getReader();
    const body = new ReadableStream<Uint8Array>({
      async pull(controller) {
        try {
          const item = await reader.read();
          if (item.done) controller.close();
          else controller.enqueue(item.value);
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
      status: 200,
      headers,
    });
  } catch (error: unknown) {
    if (error instanceof DownloadLimitError)
      return respJson(DOWNLOAD_LIMIT_CODE, error.message, undefined, {
        status: 402,
        headers: { 'Cache-Control': 'private, no-store' },
      });
    console.error('[image-download] failed', {
      error: error instanceof Error ? error.message : 'Unknown error',
      taskId: params.id,
    });
    return respErr('Unable to download this image right now', { status: 502 });
  }
}
