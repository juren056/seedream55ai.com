import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createFileRoute } from '@tanstack/react-router';

import { getAuth } from '@/core/auth';
import { persistCreativeAsset } from '@/core/storage/creative-assets';
import { envConfigs } from '@/config';
import { getStorage } from '@/modules/storage/service';
import { md5 } from '@/lib/hash';
import { enforceMinIntervalRateLimit } from '@/lib/rate-limit';
import { respData, respErr } from '@/lib/resp';
import { seedreamWorkflowsV2Enabled } from '@/lib/seedream-workflow-flags';

const extFromMime = (mimeType: string) => {
  const map: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif',
    'image/svg+xml': 'svg',
    'image/avif': 'avif',
    'image/heic': 'heic',
    'image/heif': 'heif',
  };
  return map[mimeType] || '';
};

// Cap for the no-storage local-disk fallback (dev). Configurable via INLINE_IMAGE_MAX_KB.
const INLINE_MAX_BYTES =
  (Number(envConfigs.inline_image_max_kb) || 10240) * 1024;
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

function hasExpectedImageSignature(bytes: Uint8Array, mimeType: string) {
  if (mimeType === 'image/jpeg') {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }
  if (mimeType === 'image/webp') {
    return (
      String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' &&
      String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP'
    );
  }
  return false;
}

async function POST({ request }: { request: Request }) {
  const limited = await enforceMinIntervalRateLimit(request, {
    intervalMs: 1000,
    keyPrefix: 'upload-image',
  });
  if (limited) return limited;

  try {
    const auth = getAuth();
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session?.user) return respErr('Unauthorized');

    const origin = request.headers.get('origin');
    if (origin && origin !== new URL(request.url).origin)
      return respErr('Invalid upload origin');

    if (Number(request.headers.get('content-length') || 0) > 31 * 1024 * 1024) {
      return respErr('Upload at most 30MB per request');
    }

    const formData = await request.formData();
    const privateWorkflow = formData.get('private_workflow') === '1';
    if (privateWorkflow && !seedreamWorkflowsV2Enabled)
      return respErr('Private workflow uploads are not enabled');
    const entries = formData.getAll('files');
    if (entries.some((entry) => typeof entry === 'string'))
      return respErr('Invalid file upload');
    const files = entries as File[];
    if (!files.length) return respErr('No files provided');
    if (
      files.length > 14 ||
      files.reduce((total, file) => total + file.size, 0) > 30 * 1024 * 1024
    ) {
      return respErr('Upload at most 14 images and 30MB per request');
    }

    const storage = privateWorkflow ? undefined : await getStorage();
    if (
      !privateWorkflow &&
      !storage &&
      (process.env.NODE_ENV !== 'development' ||
        envConfigs.database_provider === 'd1')
    ) {
      return respErr(
        'Image storage is not configured. Contact support or configure R2 in Admin > Settings > Storage.'
      );
    }
    const uploadResults: Array<{
      url: string;
      key: string;
      filename: string;
      deduped: boolean;
    }> = [];

    for (const file of files) {
      if (!ALLOWED_IMAGE_MIME.has(file.type)) {
        return respErr(`File ${file.name} must be JPG, PNG or WebP`);
      }
      if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
        return respErr(`File ${file.name} exceeds the 10MB upload limit`);
      }

      const arrayBuffer = await file.arrayBuffer();
      const body = new Uint8Array(arrayBuffer);
      if (!hasExpectedImageSignature(body, file.type)) {
        return respErr(
          `File ${file.name} does not match its declared image type`
        );
      }
      if (privateWorkflow) {
        const asset = await persistCreativeAsset({
          userId: session.user.id,
          taskId: `upload_${crypto.randomUUID()}`,
          index: 0,
          model: 'user-upload',
          load: async () => body,
        });
        uploadResults.push({
          url: asset.url,
          key: asset.id,
          filename: file.name,
          deduped: false,
        });
        continue;
      }

      // Native R2 uses random capability URLs. Avoid hashing megabytes in JS on
      // Workers Free; keep content-addressed deduplication for legacy storage.
      const digest = storage?.getProvider('r2-binding')
        ? crypto.randomUUID()
        : md5(body);
      const ext =
        (extFromMime(file.type) || file.name.split('.').pop() || 'bin').replace(
          /[^a-zA-Z0-9]/g,
          ''
        ) || 'bin';
      // R2Provider prepends its own uploadPath (default `uploads`), so the object
      // key is the bare filename. The local fallback uses `public/uploads/<file>`.
      const objectKey = `${digest}.${ext}`;

      // No storage configured → persist to public/uploads and return a short
      // local URL. Avoids inlining a giant base64 data URL into DB columns (some
      // are varchar(255)). Configure R2 (admin → Storage) for production.
      if (!storage) {
        if (body.length > INLINE_MAX_BYTES) {
          const limitKb = Math.round(INLINE_MAX_BYTES / 1024);
          return respErr(
            `Image too large (${(body.length / 1024).toFixed(0)}KB > ${limitKb}KB). Configure storage or use a smaller image.`
          );
        }
        const dir = path.join(process.cwd(), 'public', 'uploads');
        await mkdir(dir, { recursive: true });
        await writeFile(path.join(dir, objectKey), body);
        uploadResults.push({
          url: `/uploads/${objectKey}`,
          key: `uploads/${objectKey}`,
          filename: file.name,
          deduped: false,
        });
        continue;
      }

      const exists = await storage.exists({ key: objectKey });
      if (exists) {
        const publicUrl = storage.getPublicUrl({ key: objectKey });
        if (publicUrl) {
          uploadResults.push({
            url: publicUrl,
            key: objectKey,
            filename: file.name,
            deduped: true,
          });
          continue;
        }
      }

      const result = await storage.uploadFile({
        body,
        key: objectKey,
        contentType: file.type,
        disposition: 'inline',
      });

      if (!result.success || !result.url) {
        return respErr(result.error || 'Upload failed');
      }

      uploadResults.push({
        url: result.url,
        key: result.key || objectKey,
        filename: file.name,
        deduped: false,
      });
    }

    return respData({
      urls: uploadResults.map((r) => r.url),
      results: uploadResults,
    });
  } catch (e: unknown) {
    console.error('upload image failed:', e);
    return respErr(
      process.env.NODE_ENV === 'development' && e instanceof Error
        ? e.message
        : 'Image upload could not be completed. Please retry or contact support.'
    );
  }
}

export const Route = createFileRoute('/api/storage/upload-image')({
  server: {
    handlers: { POST },
  },
});
