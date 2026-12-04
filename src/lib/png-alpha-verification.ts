/** Server/Worker-safe decoder for non-interlaced 8-bit RGB/RGBA PNGs.
 * Unsupported encodings fail closed; a PNG MIME type alone never earns a badge.
 * Accept bytes only: authenticated storage lookup is responsible for fetching.
 */
import { crc32 } from './layer-export';

export async function verifyPngAlpha(bytes: Uint8Array) {
  if (bytes.length > 30 * 1024 * 1024 || bytes.length < 33)
    throw new Error('Invalid PNG size');
  const signature = [137, 80, 78, 71, 13, 10, 26, 10];
  if (signature.some((byte, i) => bytes[i] !== byte))
    throw new Error('Invalid PNG signature');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let width = 0,
    height = 0,
    channels = 0,
    ended = false;
  const chunks: Uint8Array[] = [];
  for (let pos = 8; pos + 12 <= bytes.length; ) {
    const length = view.getUint32(pos);
    if (length > bytes.length - pos - 12) throw new Error('Truncated PNG');
    const name = String.fromCharCode(...bytes.subarray(pos + 4, pos + 8));
    if (
      crc32(bytes.subarray(pos + 4, pos + 8 + length)) !==
      view.getUint32(pos + 8 + length)
    )
      throw new Error('PNG checksum mismatch');
    if (name === 'IHDR') {
      if (pos !== 8 || length !== 13) throw new Error('Invalid PNG header');
      width = view.getUint32(pos + 8);
      height = view.getUint32(pos + 12);
      const depth = bytes[pos + 16],
        color = bytes[pos + 17];
      if (
        depth !== 8 ||
        ![2, 6].includes(color) ||
        bytes[pos + 18] ||
        bytes[pos + 19] ||
        bytes[pos + 20]
      )
        throw new Error('Unsupported PNG encoding');
      if (
        !width ||
        !height ||
        width > 6000 ||
        height > 6000 ||
        width * height > 5_000_000
      )
        throw new Error('PNG pixel budget exceeded');
      channels = color === 6 ? 4 : 3;
    } else if (name === 'IDAT')
      chunks.push(bytes.slice(pos + 8, pos + 8 + length));
    else if (name === 'IEND') {
      ended = true;
      break;
    } else if (name === 'tRNS' || name === 'acTL')
      throw new Error('Unsupported PNG transparency encoding');
    pos += length + 12;
  }
  if (!ended || !channels || !chunks.length) throw new Error('Incomplete PNG');
  const stride = width * channels,
    expected = (stride + 1) * height;
  const stream = new Blob(chunks as BlobPart[])
    .stream()
    .pipeThrough(new DecompressionStream('deflate'));
  const reader = stream.getReader();
  const decoded = new Uint8Array(expected);
  let offset = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (offset + value.length > expected)
        throw new Error('PNG decompression budget exceeded');
      decoded.set(value, offset);
      offset += value.length;
    }
  } finally {
    await reader.cancel().catch(() => undefined);
  }
  if (offset !== expected) throw new Error('Truncated PNG pixels');
  let previous = new Uint8Array(stride),
    current = new Uint8Array(stride);
  let transparentPixels = 0,
    semiTransparentPixels = 0;
  for (let row = 0; row < height; row++) {
    const start = row * (stride + 1),
      filter = decoded[start];
    if (filter > 4) throw new Error('Invalid PNG filter');
    for (let x = 0; x < stride; x++) {
      const left = x >= channels ? current[x - channels] : 0;
      const above = previous[x],
        upperLeft = x >= channels ? previous[x - channels] : 0;
      const p = left + above - upperLeft;
      const pa = Math.abs(p - left),
        pb = Math.abs(p - above),
        pc = Math.abs(p - upperLeft);
      const predictor =
        filter === 0
          ? 0
          : filter === 1
            ? left
            : filter === 2
              ? above
              : filter === 3
                ? Math.floor((left + above) / 2)
                : pa <= pb && pa <= pc
                  ? left
                  : pb <= pc
                    ? above
                    : upperLeft;
      current[x] = (decoded[start + 1 + x] + predictor) & 255;
      if (channels === 4 && x % 4 === 3) {
        if (current[x] === 0) transparentPixels++;
        else if (current[x] < 255) semiTransparentPixels++;
      }
    }
    [previous, current] = [current, previous];
  }
  const totalPixels = width * height;
  return {
    width,
    height,
    totalPixels,
    transparentPixels,
    semiTransparentPixels,
    nonOpaquePixels: transparentPixels + semiTransparentPixels,
    nonOpaqueRatio: (transparentPixels + semiTransparentPixels) / totalPixels,
    verified: transparentPixels + semiTransparentPixels > 0,
    decoder: 'png-rgb-rgba8-v1' as const,
  };
}

export async function readPngResponse(response: Response) {
  const reader = response.body?.getReader();
  if (!reader) throw new Error('Image body unavailable');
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
  return bytes;
}
