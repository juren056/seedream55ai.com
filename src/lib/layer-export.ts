import { layerPlacement, type Seedream55Layer } from './seedream55-contract';

/** A bounded store-only ZIP; names are generated locally, never from OCR/model text. */
const crcTable = Uint32Array.from({ length: 256 }, (_, value) => {
  let entry = value;
  for (let bit = 0; bit < 8; bit++)
    entry = (entry >>> 1) ^ (entry & 1 ? 0xedb88320 : 0);
  return entry >>> 0;
});
export function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255];
  }
  return (crc ^ 0xffffffff) >>> 0;
}
export function boundedLayerZip(
  files: Array<{ name: string; bytes: Uint8Array }>
) {
  if (files.length > 20) throw new Error('Export exceeds the 20-file budget');
  if (
    files.reduce((sum, file) => sum + file.bytes.length, 0) >
    100 * 1024 * 1024
  )
    throw new Error('Export exceeds 100 MB');
  const names = new Set<string>(),
    parts: Uint8Array[] = [],
    directory: Uint8Array[] = [];
  let offset = 0;
  for (const file of files) {
    if (
      !/^(?:layers\/)?[a-z0-9_-]+\.(png|json)$/.test(file.name) ||
      names.has(file.name) ||
      file.bytes.length > 30 * 1024 * 1024
    )
      throw new Error('Invalid export entry');
    names.add(file.name);
    const name = new TextEncoder().encode(file.name),
      crc = crc32(file.bytes);
    const local = new Uint8Array(30 + name.length),
      lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, file.bytes.length, true);
    lv.setUint32(22, file.bytes.length, true);
    lv.setUint16(26, name.length, true);
    local.set(name, 30);
    const central = new Uint8Array(46 + name.length),
      cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, file.bytes.length, true);
    cv.setUint32(24, file.bytes.length, true);
    cv.setUint16(28, name.length, true);
    cv.setUint32(42, offset, true);
    central.set(name, 46);
    parts.push(local, file.bytes);
    directory.push(central);
    offset += local.length + file.bytes.length;
  }
  const dirSize = directory.reduce((sum, part) => sum + part.length, 0);
  const end = new Uint8Array(22),
    ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, dirSize, true);
  ev.setUint32(16, offset, true);
  return new Blob([...parts, ...directory, end] as BlobPart[], {
    type: 'application/zip',
  });
}
export function buildLayerManifest(layers: Seedream55Layer[]) {
  if (!layers.length || layers.length > 15 || layers[0].z_index !== 0)
    throw new Error('Unsupported public layer count');
  const base = layers[0].image;
  return {
    version: 1,
    modelId: 'bytedance/seedream/v5.5/layerize',
    coordinateSpace: 'output-base-pixels',
    width: base.width,
    height: base.height,
    layers: layers.map((layer, index) => ({
      file: `layers/layer-${index}.png`,
      zIndex: layer.z_index,
      name: layer.name,
      placement: layerPlacement(layer, base),
      original: layer,
    })),
  };
}
