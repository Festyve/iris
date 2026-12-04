// Optional, local pixel measurements. These are not content/layout recognition.
const MAX_BYTES = 8 * 1024 * 1024;
const MAX_PIXELS = 8_000_000;
const MAX_SIDE = 8192;
const HEADER_BYTES = 96 * 1024;
const SAMPLES = 40;
const BYTE_MIME = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/bmp']);
export const MAX_TRAIT_IMAGES = 24;
export const MAX_TRAIT_IMAGES_PER_REFERENCE = 4;

export function supportsRasterTraits(blob) {
  return !!blob && BYTE_MIME.has(blob.type) && blob.size > 0 && blob.size <= MAX_BYTES;
}

// Check both the bytes and declared raster type before ever passing a blob to
// the browser decoder. Larger/unknown formats are still kept in the vault.
export function rasterDimensions(bytes, type) {
  const n = bytes.length;
  const view = new DataView(bytes.buffer, bytes.byteOffset, n);
  const has = (at, sequence) => at + sequence.length <= n && sequence.every((v, i) => bytes[at + i] === v);
  const word = (at, s) => has(at, Array.from(s, c => c.charCodeAt(0)));
  const result = (width, height) => Number.isInteger(width) && Number.isInteger(height) &&
    width > 0 && height > 0 && width <= MAX_SIDE && height <= MAX_SIDE &&
    width * height <= MAX_PIXELS ? { width, height } : null;
  if (type === 'image/png' && n >= 24 && has(0, [137, 80, 78, 71, 13, 10, 26, 10]) && view.getUint32(8) === 13 && word(12, 'IHDR')) {
    return result(view.getUint32(16), view.getUint32(20));
  }
  if (type === 'image/gif' && n >= 10 && (word(0, 'GIF87a') || word(0, 'GIF89a'))) {
    return result(view.getUint16(6, true), view.getUint16(8, true));
  }
  if (type === 'image/bmp' && n >= 26 && word(0, 'BM')) {
    const header = view.getUint32(14, true);
    if (header === 12) return result(view.getUint16(18, true), view.getUint16(20, true));
    if ([40, 52, 56, 108, 124].includes(header)) return result(view.getInt32(18, true), Math.abs(view.getInt32(22, true)));
  }
  if (type === 'image/webp' && n >= 25 && word(0, 'RIFF') && word(8, 'WEBP')) {
    if (n >= 30 && word(12, 'VP8X') && !(bytes[20] & 0x02)) {
      const dim = i => 1 + bytes[i] + 256 * bytes[i + 1] + 65536 * bytes[i + 2];
      return result(dim(24), dim(27));
    }
    if (word(12, 'VP8L') && bytes[20] === 0x2f) {
      const packed = view.getUint32(21, true);
      return result((packed & 0x3fff) + 1, ((packed >>> 14) & 0x3fff) + 1);
    }
    if (n >= 30 && word(12, 'VP8 ') && has(23, [0x9d, 0x01, 0x2a])) {
      return result(view.getUint16(26, true) & 0x3fff, view.getUint16(28, true) & 0x3fff);
    }
  }
  if (type === 'image/jpeg' && has(0, [0xff, 0xd8])) {
    for (let i = 2; i + 3 < n;) {
      if (bytes[i++] !== 0xff) break;
      while (i < n && bytes[i] === 0xff) i++;
      const marker = bytes[i++];
      if (marker === 0xd9 || marker === 0xda || i + 1 >= n) break;
      const length = view.getUint16(i);
      if (length < 2 || i + length > n) break;
      if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker) && length >= 8) {
        return result(view.getUint16(i + 5), view.getUint16(i + 3));
      }
      i += length;
    }
  }
  return null;
}

export function traitsFromPixels(data, width, height, aspect = width / height) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 ||
      width > SAMPLES || height > SAMPLES || data.length !== width * height * 4 ||
      !Number.isFinite(aspect) || aspect <= 0) return undefined;
  const values = [];
  const hues = Array.from({ length: 18 }, () => ({ w: 0, r: 0, g: 0, b: 0 }));
  let transitions = 0, pairs = 0;
  const lum = (r, g, b) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const o = 4 * (x + y * width);
      const [r, g, b, a] = [data[o], data[o+1], data[o+2], data[o+3]];
      if (a < 192) continue;
      const l = lum(r, g, b);
      values.push(l);
      const hi = Math.max(r,g,b), lo = Math.min(r,g,b), span = hi-lo;
      if (span >= 44 && span / hi >= 0.35 && l > 0.15 && l < 0.87) {
        let h = hi === r ? (g-b)/span : hi === g ? 2+(b-r)/span : 4+(r-g)/span;
        if (h < 0) h += 6;
        const bin = hues[Math.round(h*3) % 18];
        const w = (span / 255) ** 2 * (a / 255);
        bin.w += w; bin.r += r*w; bin.g += g*w; bin.b += b*w;
      }
      const compare = j => {
        if (data[j+3] < 192) return;
        pairs++;
        const change = Math.max(Math.abs(r-data[j]), Math.abs(g-data[j+1]), Math.abs(b-data[j+2]));
        if (change >= 35) transitions++;
      };
      if (x > 0) compare(o - 4);
      if (y > 0) compare(o - 4 * width);
    }
  }
  if (values.length < Math.max(1, Math.ceil(width * height / 8))) return undefined;
  values.sort((a,b) => a-b);
  const quantile = q => values[Math.floor(q * (values.length - 1))];
  const dark = values.filter(x => x <= 0.31).length / values.length;
  const light = values.filter(x => x >= 0.68).length / values.length;
  const edge = transitions / Math.max(1,pairs);
  const accent = hues.reduce((best, item) => item.w > best.w ? item : best);
  const hex = value => Math.round(value/accent.w).toString(16).padStart(2,'0');
  return {
    scheme: dark >= 0.62 ? 'dark' : light >= 0.62 ? 'light' : 'mixed',
    contrast: quantile(0.95) - quantile(0.05) >= 0.46 ? 'strong' : 'soft',
    density: edge >= 0.28 ? 'dense' : edge >= 0.10 ? 'balanced' : 'quiet',
    aspect: aspect >= 1.24 ? 'wide' : aspect <= 0.81 ? 'tall' : 'square',
    accent: accent.w >= Math.max(0.7, values.length * 0.004)
      ? '#' + hex(accent.r) + hex(accent.g) + hex(accent.b) : null,
  };
}

// One decode at a time, also across overlapping imports. Always release the
// bitmap; corrupt/unsupported files must not fail the enclosing import.
let queued = Promise.resolve();
async function measure(blob) {
  let bitmap;
  try {
    const header = new Uint8Array(await blob.slice(0, HEADER_BYTES).arrayBuffer());
    if (!rasterDimensions(header, blob.type)) return undefined;
    bitmap = await globalThis.createImageBitmap(blob);
    if (!bitmap.width || !bitmap.height || bitmap.width > MAX_SIDE || bitmap.height > MAX_SIDE || bitmap.width * bitmap.height > MAX_PIXELS) return undefined;
    const scale = SAMPLES / Math.max(bitmap.width, bitmap.height);
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = typeof globalThis.OffscreenCanvas === 'function'
      ? new globalThis.OffscreenCanvas(width, height) : globalThis.document?.createElement('canvas');
    if (!canvas) return undefined;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return undefined;
    ctx.drawImage(bitmap, 0, 0, width, height);
    return traitsFromPixels(ctx.getImageData(0, 0, width, height).data, width, height, bitmap.width / bitmap.height);
  } catch {
    return undefined;
  } finally {
    bitmap?.close?.();
  }
}

export function sampleImageTraits(blob) {
  if (!supportsRasterTraits(blob) || typeof globalThis.createImageBitmap !== 'function') return Promise.resolve(undefined);
  const task = queued.then(() => measure(blob));
  queued = task.catch(() => {});
  return task;
}
