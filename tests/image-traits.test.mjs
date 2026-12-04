import assert from 'node:assert/strict';
import test from 'node:test';
import { rasterDimensions, sampleImageTraits, supportsRasterTraits, traitsFromPixels } from '../studio/image-traits.mjs';
import { importFiles, resolveReferenceVisual } from '../studio/vault.mjs';

const make = (width, height, pixel) => Uint8ClampedArray.from(
  Array.from({ length: width * height }, (_, i) => pixel(i % width, Math.floor(i / width))).flat(),
);
const solid = (r, g, b, a = 255) => () => [r, g, b, a];
function pngHeader(width, height) {
  const bytes = Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 0, 0, 0, 0, 0]);
  const view = new DataView(bytes.buffer);
  view.setUint32(16, width);
  view.setUint32(20, height);
  return bytes;
}

test('uniform backgrounds and visual aspect are described without inventing accents', () => {
  assert.deepEqual(traitsFromPixels(make(12, 6, solid(240, 238, 244)), 12, 6), {
    scheme: 'light', contrast: 'soft', density: 'quiet', aspect: 'wide', accent: null,
  });
  assert.deepEqual(traitsFromPixels(make(8, 16, solid(20, 26, 33)), 8, 16), {
    scheme: 'dark', contrast: 'soft', density: 'quiet', aspect: 'tall', accent: null,
  });
});

test('contrast, spatial variation and hue summarize measured pixels', () => {
  const sample = make(16, 16, (x, y) =>
    x >= 14 ? [218, 94, 43, 255] : (x + y) % 2 ? [12, 12, 12, 255] : [249, 249, 249, 255]);
  assert.deepEqual(traitsFromPixels(sample, 16, 16), {
    scheme: 'mixed', contrast: 'strong', density: 'dense', aspect: 'square', accent: '#da5e2b',
  });
  const sparseEdges = make(20, 20, x => [x % 5 === 0 ? 40 : 245, 40, 40, 255]);
  assert.equal(traitsFromPixels(sparseEdges, 20, 20).density, 'balanced');
});

test('alpha and invalid samples are not confused with dark or detailed content', () => {
  assert.equal(traitsFromPixels(make(12, 12, solid(220, 80, 50, 20)), 12, 12), undefined);
  assert.equal(traitsFromPixels(new Uint8ClampedArray(12), 3, 3), undefined);
  assert.equal(traitsFromPixels(make(41, 2, solid(220, 80, 50)), 41, 2), undefined);
  const sample = make(16, 16, (x, y) => x < 8 && y < 8 ? [240, 240, 250, 255] : [0, 0, 0, 0]);
  assert.equal(traitsFromPixels(sample, 16, 16).scheme, 'light');
});

test('raster header preflight enforces type match and size limits', () => {
  assert.deepEqual(rasterDimensions(pngHeader(1920, 1080), 'image/png'), { width: 1920, height: 1080 });
  assert.equal(rasterDimensions(pngHeader(8192, 8192), 'image/png'), null);
  assert.equal(rasterDimensions(pngHeader(1, 9000), 'image/png'), null);
  assert.equal(rasterDimensions(pngHeader(300, 200), 'image/jpeg'), null);
  assert.equal(rasterDimensions(new TextEncoder().encode('<svg>'), 'image/png'), null);
  assert.equal(supportsRasterTraits(new Blob(['<svg />'], { type: 'image/svg+xml' })), false);
  assert.equal(supportsRasterTraits(new Blob([new Uint8Array(8 * 1024 * 1024 + 1)], { type: 'image/png' })), false);
});

test('browser raster sampling is serialized and image-only and linked references retain trait data', async () => {
  let active = 0, peak = 0, decodes = 0, closes = 0;
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'createImageBitmap');
  const previousCanvas = Object.getOwnPropertyDescriptor(globalThis, 'OffscreenCanvas');
  globalThis.createImageBitmap = async () => {
    decodes++;
    peak = Math.max(peak, ++active);
    await new Promise(resolve => setImmediate(resolve));
    active--;
    return { width: 640, height: 480, close: () => closes++ };
  };
  globalThis.OffscreenCanvas = class {
    getContext() { return { drawImage() {}, getImageData: (x, y, w, h) => ({ data: make(w, h, solid(245, 244, 242)) }) }; }
  };
  try {
    const png = new Blob([pngHeader(640, 480)], { type: 'image/png' });
    const [a, b] = await Promise.all([sampleImageTraits(png), sampleImageTraits(png)]);
    assert.equal(a.scheme, 'light');
    assert.deepEqual(a, b);
    assert.equal(peak, 1);
    const entry = (path, data) => ({ path, file: new File([data], path.split('/').pop()) });
    const result = await importFiles([
      entry('Vault/note.md', '![[malformed.png]]\n![[foo.svg]]\n![[good.png]]'),
      entry('Vault/note2.md', '![[good.png]]'),
      entry('Vault/malformed.png', '<svg><script>alert(1)</script></svg>'),
      entry('Vault/foo.svg', '<svg><script>alert(1)</script></svg>'),
      entry('Vault/good.png', pngHeader(640, 480)),
      entry('Vault/standalone.png', pngHeader(640, 480)),
      entry('Vault/bad-alone.png', 'unreadable'),
    ]);
    assert.deepEqual(result.errors, []);
    assert.equal(result.refs.length, 4);
    assert.equal(decodes, 4); // 2 direct, plus one shared linked image, plus standalone
    assert.equal(closes, 4);
    assert.equal(result.refs.find(ref => ref.title === 'note').images.length, 3);
    assert.deepEqual(result.refs.filter(ref => ref.visual).map(ref => ref.title), ['note', 'note2', 'standalone.png']);
    assert.equal(result.refs.find(ref => ref.title === 'bad-alone.png').visual, undefined);
    const heavilyLinked = [
      entry('Vault/many.md', ['a', 'b', 'c', 'd', 'e'].map(name => '![[big-' + name + '.png]]').join('\n')),
      ...['a', 'b', 'c', 'd'].map(name => entry('Vault/big-' + name + '.png', 'malformed')),
      entry('Vault/big-e.png', pngHeader(640, 480)),
      ...Array.from({ length: 28 }, (_, i) => entry('Vault/cap-' + i + '.png', pngHeader(640, 480))),
    ];
    const caps = await importFiles(heavilyLinked, 'caps');
    assert.equal(caps.refs.length, 29);
    assert.equal(caps.refs[0].visual, undefined); // Fifth link is kept but never decoded.
    assert.equal(caps.refs.filter(ref => ref.visual).length, 20); // 24 unique preflights include four malformed.
    const skipped = caps.refs.at(-1);
    assert.equal(skipped.visual, undefined);
    const beforeLazy = decodes;
    const lazy = await resolveReferenceVisual(skipped);
    assert.equal(lazy.scheme, 'light');
    assert.deepEqual(await resolveReferenceVisual(skipped), lazy);
    assert.equal(decodes, beforeLazy + 1);
    assert.equal(skipped.visual, undefined); // Resolution never changes a stored snapshot.
    assert.equal(await resolveReferenceVisual({ visual: lazy }), lazy);
  } finally {
    if (previous) Object.defineProperty(globalThis, 'createImageBitmap', previous);
    else delete globalThis.createImageBitmap;
    if (previousCanvas) Object.defineProperty(globalThis, 'OffscreenCanvas', previousCanvas);
    else delete globalThis.OffscreenCanvas;
  }
});
