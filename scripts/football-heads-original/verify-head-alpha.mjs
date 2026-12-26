import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync('scripts/football-heads-original/bridge.as.inc', 'utf8');
function bodyOf(name) {
  const signature = source.indexOf(`function ${name}(`);
  assert.ok(signature >= 0, `Expected ${name}`);
  const start = source.indexOf('{', signature);
  let depth = 1, end = start + 1;
  for (; depth; end++) {
    if (source[end] === '{') depth++;
    if (source[end] === '}') depth--;
  }
  return source.slice(start + 1, end - 1);
}

class BitmapData {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.pixels = new Uint32Array(width * height);
  }
  alpha(x, y, alpha) {
    this.pixels[y * this.width + x] = ((alpha << 24) | 0x765432) >>> 0;
    return this;
  }
  rectangle(x, y, width, height, alpha) {
    for (let yy = y; yy < y + height; yy++) {
      for (let xx = x; xx < x + width; xx++) this.alpha(xx, yy, alpha);
    }
    return this;
  }
  getColorBoundsRect(mask, color, findColor = true) {
    let left = this.width, top = this.height, right = -1, bottom = -1;
    for (let y = 0; y < this.height; y++) for (let x = 0; x < this.width; x++) {
      const matches = ((this.pixels[y * this.width + x] & mask) >>> 0) === ((color & mask) >>> 0);
      if (matches !== findColor) continue;
      left = Math.min(left, x); top = Math.min(top, y);
      right = Math.max(right, x); bottom = Math.max(bottom, y);
    }
    return right < left ? { x: 0, y: 0, width: 0, height: 0 } : { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
  }
}

// Evaluate the actual bounds expression from each load callback. Before the
// fix, its nonzero-alpha expression incorrectly included invisible edge noise.
function loaderBounds(name, bitmapData) {
  const expression = bodyOf(name).match(/var bounds:Rectangle = ([^;]+);/)?.[1];
  assert.ok(expression, `Expected ${name}'s crop bounds expression`);
  const context = { bitmap: { bitmapData } };
  if (source.includes('function raiHeadContentBounds(')) {
    const helper = bodyOf('raiHeadContentBounds').replace(/\bvar (\w+)\s*:\s*Rectangle/g, 'var $1');
    vm.runInNewContext(`function raiHeadContentBounds(data) { ${helper} }`, context);
  }
  return vm.runInNewContext(`(${expression})`, context);
}

const visible = { x: 3, y: 2, width: 6, height: 6 };
for (const loader of ['raiLoadHead', 'raiLoadVisitorHead']) {
  const noisy = new BitmapData(12, 10).rectangle(3, 2, 6, 6, 255)
    .alpha(0, 0, 1).alpha(11, 9, 1).alpha(0, 5, 127).alpha(3, 2, 128);
  const before = noisy.pixels.slice();
  assert.deepEqual(loaderBounds(loader, noisy), visible, `${loader}: barely visible edge noise must not shrink the real head`);
  assert.deepEqual(noisy.pixels, before, 'Finding visible bounds never edits the PNG pixels');

  const threshold = new BitmapData(12, 10).rectangle(3, 2, 6, 6, 128).alpha(0, 0, 1);
  assert.deepEqual(loaderBounds(loader, threshold), visible, 'Alpha128 belongs to the visible core rather than triggering the noisy fallback');

  const clean = new BitmapData(12, 10).rectangle(3, 2, 6, 6, 255);
  assert.deepEqual(loaderBounds(loader, clean), clean.getColorBoundsRect(0xff000000, 0, false), 'Existing 0/255 pixel sprites retain their bounds');

  const translucent = new BitmapData(12, 10).rectangle(3, 2, 6, 6, 64);
  assert.deepEqual(loaderBounds(loader, translucent), visible, 'A wholly translucent sprite falls back to its nonzero alpha bounds');

  const empty = new BitmapData(12, 10);
  assert.deepEqual(loaderBounds(loader, empty), { x: 0, y: 0, width: 0, height: 0 }, 'An empty image remains empty');
}

console.log('Native head alpha bounds verified: faint-edge noise ignored, opaque pixel art preserved, translucent fallback and source pixels unchanged.');
