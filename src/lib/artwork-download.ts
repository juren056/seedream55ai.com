import { ApiError, apiPost } from '@/lib/api-client';
import { notifyDownloadLimit } from '@/lib/download-events';

/** Used after an editor/archive file is ready. Preview reads do not consume exports. */
export async function claimLocalArtworkExport() {
  try {
    await apiPost('/api/downloads/claim');
  } catch (error) {
    if (error instanceof ApiError && error.code === 40201)
      notifyDownloadLimit();
    throw error;
  }
}
export function saveArtworkBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob),
    link = document.createElement('a');
  link.href = url;
  const extension = (
    {
      'image/png': 'png',
      'image/jpeg': 'jpg',
      'image/webp': 'webp',
      'image/svg+xml': 'svg',
      'image/avif': 'avif',
      'video/mp4': 'mp4',
      'video/webm': 'webm',
      'video/quicktime': 'mov',
      'application/zip': 'zip',
    } as Record<string, string>
  )[blob.type.split(';')[0]];
  link.download =
    /\.[a-z0-9]{2,5}$/i.test(filename) || !extension
      ? filename
      : `${filename}.${extension}`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
export async function downloadArtworkBlob(blob: Blob, filename: string) {
  await claimLocalArtworkExport();
  saveArtworkBlob(blob, filename);
}
