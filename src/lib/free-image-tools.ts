/** Browser-only image processing. No network, accounts, credits or cloud storage. */
export const FREE_TOOL_IDS = [
  'image-combiner',
  'image-compressor',
  'compress-image-to-100kb',
  'image-converter',
  'photo-collage-maker',
  'image-overlay',
  'image-splitter',
  'add-outline-to-image',
  'image-color-picker',
  'color-palette-from-image',
  'sticker-maker',
  'webp-to-jpg',
  'circle-crop-image',
] as const;
export type FreeToolId = (typeof FREE_TOOL_IDS)[number];
export type ImageSettings = {
  format: 'png' | 'jpeg' | 'webp';
  quality: number;
  width: number;
  targetKB: number;
  columns: number;
  rows: number;
  gap: number;
  color: string;
  direction: 'vertical' | 'horizontal';
  opacity: number;
  scale: number;
  x: number;
  y: number;
  outline: number;
};
export type LocalResult = {
  blob: Blob;
  name: string;
  width: number;
  height: number;
  colors?: { hex: string; rgb: string; alpha: number }[];
};
export const DEFAULT_IMAGE_SETTINGS: ImageSettings = {
  format: 'png',
  quality: 0.8,
  width: 1200,
  targetKB: 100,
  columns: 2,
  rows: 2,
  gap: 16,
  color: '#ffffff',
  direction: 'vertical',
  opacity: 1,
  scale: 0.5,
  x: 0.5,
  y: 0.5,
  outline: 10,
};
const MAX_PIXELS = 16_000_000;
export function validateLocalFiles(files: File[]) {
  if (!files.length || files.length > 12) throw new Error('files');
  if (
    files.some(
      (f) =>
        !['image/png', 'image/jpeg', 'image/webp'].includes(f.type) ||
        f.size > 20 * 1024 ** 2
    ) ||
    files.reduce((n, f) => n + f.size, 0) > 80 * 1024 ** 2
  )
    throw new Error('files');
}
function canvas(width: number, height: number) {
  width = Math.round(width);
  height = Math.round(height);
  if (
    width < 1 ||
    height < 1 ||
    width > 8192 ||
    height > 8192 ||
    width * height > MAX_PIXELS
  )
    throw new Error('dimensions');
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  return c;
}
async function decode(file: File) {
  const head = new Uint8Array(await file.slice(0, 32).arrayBuffer());
  const png =
    head[0] === 137 && head[1] === 80 && head[2] === 78 && head[3] === 71;
  const jpeg = head[0] === 255 && head[1] === 216 && head[2] === 255;
  const webp =
    new TextDecoder().decode(head.slice(0, 4)) === 'RIFF' &&
    new TextDecoder().decode(head.slice(8, 12)) === 'WEBP';
  if (!(png || jpeg || webp)) throw new Error('files');
  if (png && head.length >= 24) {
    const v = new DataView(head.buffer);
    if (v.getUint32(16) * v.getUint32(20) > 32_000_000)
      throw new Error('dimensions');
  }
  const image = await createImageBitmap(file);
  if (image.width * image.height > 32_000_000) {
    image.close();
    throw new Error('dimensions');
  }
  return image;
}
function encode(
  c: HTMLCanvasElement,
  format: ImageSettings['format'],
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) =>
    c.toBlob(
      (b) =>
        b && b.type === `image/${format}`
          ? resolve(b)
          : reject(new Error('encoding')),
      `image/${format}`,
      quality
    )
  );
}
function background(c: HTMLCanvasElement, color: string) {
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, c.width, c.height);
  return ctx;
}
const pause = () => new Promise<void>((r) => setTimeout(r, 0));
function check(signal?: AbortSignal) {
  if (signal?.aborted) throw new DOMException('Canceled', 'AbortError');
}
export async function processLocalImages(
  id: FreeToolId,
  files: File[],
  settings: ImageSettings,
  onProgress: (n: number) => void = () => {},
  signal?: AbortSignal
): Promise<LocalResult[]> {
  validateLocalFiles(files);
  if (id === 'webp-to-jpg' && files.some((f) => f.type !== 'image/webp'))
    throw new Error('files');
  const s = settings;
  if (
    !FREE_TOOL_IDS.includes(id) ||
    !['png', 'jpeg', 'webp'].includes(s.format) ||
    !/^#[\da-f]{6}$/i.test(s.color)
  )
    throw new Error('settings');
  for (const [value, min, max] of [
    [s.width, 64, 4096],
    [s.quality, 0.1, 1],
    [s.targetKB, 10, 10000],
    [s.columns, 1, 6],
    [s.rows, 1, 6],
    [s.gap, 0, 100],
    [s.opacity, 0, 1],
    [s.scale, 0.05, 1],
    [s.x, 0, 1],
    [s.y, 0, 1],
    [s.outline, 1, 32],
  ])
    if (!Number.isFinite(value) || value < min || value > max)
      throw new Error('settings');
  if (!Number.isInteger(s.columns) || !Number.isInteger(s.rows))
    throw new Error('settings');
  const results: LocalResult[] = [];
  const output = async (
    c: HTMLCanvasElement,
    name: string,
    format = s.format
  ) => {
    check(signal);
    const blob = await encode(c, format, s.quality);
    results.push({
      blob,
      name: `${name}.${format === 'jpeg' ? 'jpg' : format}`,
      width: c.width,
      height: c.height,
    });
    c.width = 1;
    c.height = 1;
  };
  if (['image-combiner', 'photo-collage-maker', 'image-overlay'].includes(id)) {
    if (files.length < 2 || (id === 'image-overlay' && files.length !== 2))
      throw new Error('count');
    const images: ImageBitmap[] = [];
    try {
      let pixels = 0;
      for (const file of files) {
        check(signal);
        const im = await decode(file);
        images.push(im);
        pixels += im.width * im.height;
        if (pixels > 48_000_000) throw new Error('dimensions');
        await pause();
      }
      if (id === 'image-overlay') {
        const first = images[0],
          over = images[1],
          w = Math.min(s.width, first.width),
          h = Math.round((w * first.height) / first.width),
          c = canvas(w, h),
          ctx = c.getContext('2d')!;
        if (s.format === 'jpeg') background(c, s.color);
        ctx.drawImage(first, 0, 0, w, h);
        const scale = Math.min(w / over.width, h / over.height) * s.scale,
          ow = over.width * scale,
          oh = over.height * scale;
        ctx.globalAlpha = s.opacity;
        ctx.drawImage(over, (w - ow) * s.x, (h - oh) * s.y, ow, oh);
        await output(c, id);
      } else if (id === 'photo-collage-maker') {
        const columns = Math.min(s.columns, images.length),
          rows = Math.ceil(images.length / columns),
          cell = Math.floor((s.width - s.gap * (columns - 1)) / columns);
        if (cell < 1) throw new Error('dimensions');
        const c = canvas(s.width, rows * cell + (rows - 1) * s.gap),
          ctx = background(c, s.color);
        images.forEach((im, i) => {
          const scale = Math.min(cell / im.width, cell / im.height),
            w = im.width * scale,
            h = im.height * scale;
          ctx.drawImage(
            im,
            (i % columns) * (cell + s.gap) + (cell - w) / 2,
            Math.floor(i / columns) * (cell + s.gap) + (cell - h) / 2,
            w,
            h
          );
        });
        await output(c, id);
      } else {
        const vertical = s.direction === 'vertical',
          dims = images.map((im) =>
            vertical
              ? { w: s.width, h: Math.round((s.width * im.height) / im.width) }
              : { w: Math.round((s.width * im.width) / im.height), h: s.width }
          );
        const total =
            dims.reduce((n, d) => n + (vertical ? d.h : d.w), 0) +
            s.gap * (images.length - 1),
          c = canvas(vertical ? s.width : total, vertical ? total : s.width),
          ctx = background(c, s.color);
        let cursor = 0;
        images.forEach((im, i) => {
          ctx.drawImage(
            im,
            vertical ? 0 : cursor,
            vertical ? cursor : 0,
            dims[i].w,
            dims[i].h
          );
          cursor += (vertical ? dims[i].h : dims[i].w) + s.gap;
        });
        await output(c, id);
      }
    } finally {
      images.forEach((im) => im.close());
    }
  } else {
    if (id === 'image-splitter' && files.length * s.rows * s.columns > 48)
      throw new Error('count');
    for (let i = 0; i < files.length; i++) {
      check(signal);
      await pause();
      const im = await decode(files[i]);
      try {
        const name = `${i + 1}-${id}`;
        if (id === 'image-color-picker' || id === 'color-palette-from-image') {
          const sample = canvas(
            Math.min(im.width, 512),
            Math.max(
              1,
              Math.round((Math.min(im.width, 512) * im.height) / im.width)
            )
          );
          const sc = sample.getContext('2d', { willReadFrequently: true })!;
          sc.drawImage(im, 0, 0, sample.width, sample.height);
          let values: number[][];
          if (id === 'image-color-picker') {
            sc.clearRect(0, 0, 1, 1);
            sc.drawImage(
              im,
              Math.min(im.width - 1, Math.floor(s.x * im.width)),
              Math.min(im.height - 1, Math.floor(s.y * im.height)),
              1,
              1,
              0,
              0,
              1,
              1
            );
            values = [Array.from(sc.getImageData(0, 0, 1, 1).data)];
          } else {
            const pixels = sc.getImageData(
              0,
              0,
              sample.width,
              sample.height
            ).data;
            const buckets = new Map<number, number[]>();
            for (let j = 0; j < pixels.length; j += 4) {
              if (pixels[j + 3] < 128) continue;
              const key =
                (pixels[j] >> 4) * 256 +
                (pixels[j + 1] >> 4) * 16 +
                (pixels[j + 2] >> 4);
              const b = buckets.get(key) || [0, 0, 0, 0];
              b[0] += pixels[j];
              b[1] += pixels[j + 1];
              b[2] += pixels[j + 2];
              b[3]++;
              buckets.set(key, b);
            }
            values = [...buckets.values()]
              .sort((a, b) => b[3] - a[3])
              .slice(0, s.columns)
              .map((b) => [
                Math.round(b[0] / b[3]),
                Math.round(b[1] / b[3]),
                Math.round(b[2] / b[3]),
                255,
              ]);
            if (!values.length) throw new Error('transparent');
          }
          const colors = values.map((v) => ({
            hex:
              '#' +
              v
                .slice(0, 3)
                .map((n) => n.toString(16).padStart(2, '0'))
                .join(''),
            rgb: `rgb(${v[0]}, ${v[1]}, ${v[2]})`,
            alpha: Math.round((v[3] / 255) * 100),
          }));
          const c = canvas(colors.length * 120, 120),
            ctx = c.getContext('2d')!;
          colors.forEach((v, j) => {
            ctx.fillStyle = v.hex;
            ctx.globalAlpha = v.alpha / 100;
            ctx.fillRect(j * 120, 0, 120, 120);
          });
          await output(c, name, 'png');
          results[results.length - 1].colors = colors;
          sample.width = 1;
          sample.height = 1;
        } else if (id === 'circle-crop-image') {
          const side = Math.min(im.width, im.height) * s.scale;
          const size = Math.min(s.width, Math.round(side));
          const c = canvas(size, size),
            ctx = c.getContext('2d')!;
          ctx.beginPath();
          ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
          ctx.clip();
          ctx.drawImage(
            im,
            (im.width - side) * s.x,
            (im.height - side) * s.y,
            side,
            side,
            0,
            0,
            size,
            size
          );
          await output(c, name, 'png');
        } else if (id === 'image-splitter') {
          if (im.width < s.columns || im.height < s.rows)
            throw new Error('dimensions');
          for (let row = 0; row < s.rows; row++)
            for (let col = 0; col < s.columns; col++) {
              const x = Math.floor((col * im.width) / s.columns),
                y = Math.floor((row * im.height) / s.rows),
                w = Math.floor(((col + 1) * im.width) / s.columns) - x,
                h = Math.floor(((row + 1) * im.height) / s.rows) - y,
                c = canvas(w, h),
                ctx = c.getContext('2d')!;
              if (s.format === 'jpeg') background(c, s.color);
              ctx.drawImage(im, x, y, w, h, 0, 0, w, h);
              await output(c, `${name}-${row + 1}-${col + 1}`);
              await pause();
            }
        } else {
          const w = Math.min(s.width, im.width),
            h = Math.round((w * im.height) / im.width),
            pad = ['add-outline-to-image', 'sticker-maker'].includes(id)
              ? Math.round(s.outline)
              : 0,
            c = canvas(w + pad * 2, h + pad * 2),
            ctx = c.getContext('2d')!;
          if (
            (s.format === 'jpeg' && id !== 'sticker-maker') ||
            id === 'compress-image-to-100kb' ||
            id === 'webp-to-jpg'
          )
            background(c, s.color);
          if (pad) {
            const mask = canvas(c.width, c.height),
              mc = mask.getContext('2d')!;
            for (let a = 0; a < 48; a++) {
              if (a % 8 === 0) await pause();
              check(signal);
              mc.drawImage(
                im,
                pad + Math.cos((a * Math.PI) / 24) * pad,
                pad + Math.sin((a * Math.PI) / 24) * pad,
                w,
                h
              );
            }
            mc.globalCompositeOperation = 'source-in';
            mc.fillStyle = s.color;
            mc.fillRect(0, 0, mask.width, mask.height);
            ctx.drawImage(mask, 0, 0);
            mask.width = 1;
            mask.height = 1;
          }
          ctx.drawImage(im, pad, pad, w, h);
          if (id === 'compress-image-to-100kb') {
            let working = c,
              blob: Blob | undefined;
            for (let sizeStep = 0; sizeStep < 14; sizeStep++) {
              check(signal);
              let low = 0.1,
                high = 0.95,
                best: Blob | undefined;
              for (let j = 0; j < 8; j++) {
                const q = (low + high) / 2,
                  b = await encode(working, 'jpeg', q);
                if (b.size <= s.targetKB * 1000) {
                  best = b;
                  low = q;
                } else high = q;
              }
              if (best) {
                blob = best;
                break;
              }
              const next = canvas(
                Math.max(1, Math.floor(working.width * 0.8)),
                Math.max(1, Math.floor(working.height * 0.8))
              );
              next
                .getContext('2d')!
                .drawImage(working, 0, 0, next.width, next.height);
              working.width = 1;
              working.height = 1;
              working = next;
              await pause();
            }
            if (!blob) throw new Error('target');
            results.push({
              blob,
              name: `${name}.jpg`,
              width: working.width,
              height: working.height,
            });
            working.width = 1;
            working.height = 1;
          } else
            await output(
              c,
              name,
              id === 'webp-to-jpg'
                ? 'jpeg'
                : id === 'sticker-maker'
                  ? 'png'
                  : s.format
            );
        }
      } finally {
        im.close();
      }
      onProgress((i + 1) / files.length);
    }
  }
  onProgress(1);
  return results;
}
/** ZIP STORE: outputs are already encoded; no network dependency for batch export. */
export async function localImagesZip(results: LocalResult[]) {
  const parts: Uint8Array[] = [],
    central: Uint8Array[] = [];
  let offset = 0;
  const header = (size: number) => {
    const bytes = new Uint8Array(size);
    return { bytes, view: new DataView(bytes.buffer) };
  };
  for (const result of results) {
    const name = new TextEncoder().encode(result.name),
      data = new Uint8Array(await result.blob.arrayBuffer());
    let crc = 0xffffffff;
    for (const byte of data) {
      crc ^= byte;
      for (let bit = 0; bit < 8; bit++)
        crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    crc = (crc ^ 0xffffffff) >>> 0;
    const h = header(30);
    h.view.setUint32(0, 0x04034b50, true);
    h.view.setUint16(4, 20, true);
    h.view.setUint32(14, crc, true);
    h.view.setUint32(18, data.length, true);
    h.view.setUint32(22, data.length, true);
    h.view.setUint16(26, name.length, true);
    parts.push(h.bytes, name, data);
    const c = header(46);
    c.view.setUint32(0, 0x02014b50, true);
    c.view.setUint16(4, 20, true);
    c.view.setUint16(6, 20, true);
    c.view.setUint32(16, crc, true);
    c.view.setUint32(20, data.length, true);
    c.view.setUint32(24, data.length, true);
    c.view.setUint16(28, name.length, true);
    c.view.setUint32(42, offset, true);
    central.push(c.bytes, name);
    offset += 30 + name.length + data.length;
  }
  const end = header(22),
    size = central.reduce((n, v) => n + v.length, 0);
  end.view.setUint32(0, 0x06054b50, true);
  end.view.setUint16(8, results.length, true);
  end.view.setUint16(10, results.length, true);
  end.view.setUint32(12, size, true);
  end.view.setUint32(16, offset, true);
  return new Blob([...parts, ...central, end.bytes] as BlobPart[], {
    type: 'application/zip',
  });
}
