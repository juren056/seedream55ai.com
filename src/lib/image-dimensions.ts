/** Header-only PNG/JPEG/WebP inspection. No decompression of untrusted images. */
export function imageDimensions(
  bytes: Uint8Array
): { width: number; height: number } | null {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const valid = (width: number, height: number) =>
    width > 0 && height > 0 && width <= 65535 && height <= 65535
      ? { width, height }
      : null;
  if (
    bytes.length >= 24 &&
    v.getUint32(0) === 0x89504e47 &&
    v.getUint32(4) === 0x0d0a1a0a
  )
    return valid(v.getUint32(16), v.getUint32(20));
  if (
    bytes.length >= 30 &&
    v.getUint32(0) === 0x52494646 &&
    v.getUint32(8) === 0x57454250
  ) {
    const type = v.getUint32(12);
    if (type === 0x56503858)
      return valid(
        1 + bytes[24] + (bytes[25] << 8) + (bytes[26] << 16),
        1 + bytes[27] + (bytes[28] << 8) + (bytes[29] << 16)
      );
    if (
      type === 0x56503820 &&
      bytes[23] === 0x9d &&
      bytes[24] === 1 &&
      bytes[25] === 0x2a
    )
      return valid(
        v.getUint16(26, true) & 0x3fff,
        v.getUint16(28, true) & 0x3fff
      );
    if (type === 0x5650384c && bytes[20] === 0x2f)
      return valid(
        1 + bytes[21] + ((bytes[22] & 0x3f) << 8),
        1 + (bytes[22] >> 6) + (bytes[23] << 2) + ((bytes[24] & 0x0f) << 10)
      );
  }
  if (bytes.length > 4 && v.getUint16(0) === 0xffd8) {
    let offset = 2;
    while (offset + 4 <= bytes.length) {
      if (bytes[offset++] !== 0xff) return null;
      while (offset < bytes.length && bytes[offset] === 0xff) offset++;
      if (offset + 3 > bytes.length) return null;
      const marker = bytes[offset++];
      if (marker === 0xda || marker === 0xd9) return null;
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
      const length = v.getUint16(offset);
      if (length < 2) return null;
      if (
        [
          0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd,
          0xce, 0xcf,
        ].includes(marker) &&
        offset + 7 <= bytes.length
      )
        return valid(v.getUint16(offset + 5), v.getUint16(offset + 3));
      offset += length;
    }
  }
  return null;
}

export async function readImageDimensions(stream: ReadableStream<Uint8Array>) {
  const reader = stream.getReader();
  const limit = 256 * 1024;
  let bytes = new Uint8Array(0);
  try {
    while (bytes.length < limit) {
      const { value, done } = await reader.read();
      if (done) break;
      const part = value.subarray(0, limit - bytes.length);
      const next = new Uint8Array(bytes.length + part.length);
      next.set(bytes);
      next.set(part, bytes.length);
      bytes = next;
      const size = imageDimensions(bytes);
      if (size) return size;
    }
    throw new Error(
      'Cannot read reference dimensions. Upload the image again as JPG, PNG or WebP.'
    );
  } finally {
    await reader.cancel().catch(() => undefined);
  }
}
