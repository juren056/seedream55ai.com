export const transparentInstruction =
  'Transparent background. Isolate the subject with clean edges and preserve translucent details.';

export function requestsTransparentImage(prompt?: string) {
  return /\btransparent background\b/i.test(prompt ?? '');
}

export async function hasPngTransparency(blob: Blob): Promise<boolean> {
  if (blob.type !== 'image/png') return false;
  const image = await createImageBitmap(blob);
  try {
    const canvas = document.createElement('canvas');
    const tileSize = 512;
    canvas.width = tileSize;
    canvas.height = tileSize;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('Could not inspect PNG pixels');
    for (let y = 0; y < image.height; y += tileSize) {
      for (let x = 0; x < image.width; x += tileSize) {
        const width = Math.min(tileSize, image.width - x);
        const height = Math.min(tileSize, image.height - y);
        context.clearRect(0, 0, width, height);
        context.drawImage(image, x, y, width, height, 0, 0, width, height);
        const rgba = context.getImageData(0, 0, width, height).data;
        for (let i = 3; i < rgba.length; i += 4) {
          if (rgba[i] < 255) return true;
        }
      }
    }
    return false;
  } finally {
    image.close();
  }
}
