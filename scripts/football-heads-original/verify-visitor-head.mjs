import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const bridge = fs.readFileSync('scripts/football-heads-original/bridge.as.inc', 'utf8');
function bodyOf(name) {
  const signature = bridge.indexOf(`function ${name}(`);
  assert.ok(signature >= 0, `Expected ${name}`);
  const start = bridge.indexOf('{', signature);
  let depth = 1, end = start + 1;
  for (; depth; end++) {
    if (bridge[end] === '{') depth++;
    if (bridge[end] === '}') depth--;
  }
  return bridge.slice(start + 1, end - 1)
    .replace(/\bvar (\w+)\s*:\s*(?:Sprite|Rectangle|int)/g, 'var $1')
    .replace(/\s+as Sprite\b/g, '');
}
const syncBody = bodyOf('raiSyncVisitorHead');
const installBody = bodyOf('raiInstallVisitorHead');

// Run the actual AS3 transform against timeline placements with and without the
// native reflected-matrix decomposition. Its body and motion remain untouched.
for (const alive of [false, true]) for (const signX of [-1, 1]) for (const signY of [-1, 1]) {
  const native = { x: 410, y: 304, scaleX: signX, scaleY: signY, rotation: 180, visible: true, parent: null };
  const sprite = { visible: false, parent: null };
  const context = { StreakerHead: native, raiVisitorHead: sprite, streakerAlive: alive, raiDisposed: false };
  vm.runInNewContext(`(function(){${syncBody}})()`, context);
  assert.equal(native.visible, false, 'Loaded art replaces the native drawing');
  assert.equal(sprite.visible, alive, 'Art exists only while the original streaker is alive');
  assert.equal(sprite.x, 410);
  assert.equal(sprite.y, 304);
  assert.equal(sprite.scaleX, 1);
  assert.equal(sprite.scaleY, 1);
  assert.equal(sprite.rotation, 0, 'The neutral head stays upright');
  assert.deepEqual({ x: native.x, y: native.y, scaleX: native.scaleX, scaleY: native.scaleY, rotation: native.rotation }, { x: 410, y: 304, scaleX: signX, scaleY: signY, rotation: 180 }, 'Visual replacement never edits the native physical reference');
}

// Missing or failed art retains the original drawing; late loader completion
// cannot reattach a sprite after disposal or before the game frame exists.
const fallback = { StreakerHead: { visible: true }, raiVisitorHead: null, streakerAlive: true, raiDisposed: false };
vm.runInNewContext(`(function(){${syncBody}})()`, fallback);
assert.equal(fallback.StreakerHead.visible, true);
for (const initialOrder of [['sprite', 'native', 'effect'], ['native', 'effect', 'sprite'], ['effect', 'native', 'sprite']]) {
  const native = { x: 400, y: 300, scaleX: 1, scaleY: 1 };
  const sprite = {};
  const effect = {};
  const objects = { native, sprite, effect };
  const children = initialOrder.map((name) => objects[name]);
  const context = {
    StreakerHead: native, raiVisitorHead: sprite, streakerAlive: true, raiDisposed: false,
    numChildren: children.length, getChildIndex(object) { return children.indexOf(object); },
    setChildIndex(object, index) { children.splice(children.indexOf(object), 1); children.splice(index, 0, object); },
  };
  vm.runInNewContext(`raiVisitorHead.parent = this; StreakerHead.parent = this; (function(){${syncBody}})()`, context);
  assert.equal(children.indexOf(sprite), children.indexOf(native) + 1, 'The new drawing stays alongside the original neutral-head layer');
  assert.equal(children.indexOf(effect) > children.indexOf(native), initialOrder.indexOf('effect') > initialOrder.indexOf('native'), 'Existing effect layers keep their ordering relative to the native head');
}
for (const [disposed, ready] of [[true, true], [false, false]]) {
  const context = { raiDisposed: disposed, raiGameReady: ready, raiVisitorHead: null, sprite: {}, addChild() { throw new Error('Unexpected late attach'); }, raiSyncVisitorHead() { throw new Error('Unexpected late sync'); } };
  vm.runInNewContext(`(function(sprite){${installBody}})(sprite)`, context);
  assert.equal(context.raiVisitorHead, null);
}
const events = [];
const old = { parent: { removeChild() { events.push('remove'); } } };
const fresh = {};
const ready = { raiDisposed: false, raiGameReady: true, raiVisitorHead: old, sprite: fresh, addChild(sprite) { assert.equal(sprite, fresh); events.push('attach'); }, raiSyncVisitorHead() { events.push('sync'); } };
vm.runInNewContext(`(function(sprite){${installBody}})(sprite)`, ready);
assert.equal(ready.raiVisitorHead, fresh);
assert.deepEqual(events, ['remove', 'attach', 'sync']);

assert.match(bodyOf('raiSyncHeads'), /raiSyncVisitorHead\(\)/, 'Every native frame must update the neutral head');
const fitBody = bodyOf('raiFitVisitorBitmap');
// Original DefineSprite138 wraps DefineShape137: bounds in twips are
// x=-500..520, y=-540..420. Its visual51x48 differs from its physical r20.
for (const bounds of [{ x: -25, y: -27, width: 51, height: 48 }, { x: -30, y: -31, width: 60, height: 62 }]) {
  const bitmap = { width: 1, height: 1, x: 0, y: 0 };
  const native = { getBounds(target) { assert.equal(target, this); return bounds; } };
  vm.runInNewContext(`(function(bitmap){${fitBody}})(bitmap)`, { bitmap, StreakerHead: native });
  assert.deepEqual(bitmap, bounds, 'Custom art uses the actual native visual bounds, not the collision radius');
}
assert.match(bodyOf('raiLoadVisitorHead'), /raiFitVisitorBitmap\(bitmap\)/, 'Loaded art must use the measured native silhouette');
assert.match(bodyOf('raiLoadVisitorHead'), /raiHeadLoaders\.push\(loader\)/, 'The common dispose path closes the extra loader');
assert.match(bodyOf('raiDispose'), /raiVisitorHead\.visible = false/, 'Disposal immediately hides the loaded drawing');
console.log('Native visitor head verified: native coordinates/size, alive lifecycle, fallback and late-load disposal guards.');
