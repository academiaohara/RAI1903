import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync('scripts/football-heads-original/bridge.as.inc', 'utf8');
const start = source.indexOf('{', source.indexOf('function raiSyncHead('));
let depth = 1, end = start + 1;
for (; depth; end++) {
  if (source[end] === '{') depth++;
  if (source[end] === '}') depth--;
}
const body = source.slice(start + 1, end - 1)
  .replace(/\bvar (\w+)\s*:\s*(?:Sprite|int)/g, 'var $1')
  .replace(/\s+as Sprite\b/g, '');

let cases = 0;
for (const rightSide of ['home', 'away']) for (const side of ['home', 'away']) {
  for (const mirror of [false, true]) for (const size of [0.5, 1, 1.5]) {
    for (const [xSign, ySign, rotation] of [[1, 1, 0], [-1, 1, 180], [1, 1, 180], [1, -1, 180], [-1, -1, -180]]) {
      const sprite = { parent: null };
      const nativeHead = { x: 600, y: 440, scaleX: size * xSign, scaleY: size * ySign, rotation, parent: null, visible: true };
      const context = { side, nativeHead, raiHeadSprites: { [side]: sprite }, raiRightSide: rightSide, raiDisposed: false };
      vm.runInNewContext(`(function(){${body}})()`, context);
      const angle = sprite.rotation * Math.PI / 180;
      const up = { x: Math.sin(angle) * sprite.scaleY, y: -Math.cos(angle) * sprite.scaleY };
      assert.ok(up.y < 0 && Math.abs(up.x) < 1e-9, `Head must stay upright: right=${rightSide}, side=${side}, size=${size}, native=${xSign}/${ySign}/${rotation}`);
      const displayFaceX = Math.cos(angle) * sprite.scaleX * (mirror ? -1 : 1);
      const attackDirection = (side === rightSide ? -1 : 1) * (mirror ? -1 : 1);
      assert.equal(Math.sign(displayFaceX), attackDirection, 'Portrait must face the rival goal after optional whole-scene reflection');
      assert.equal(Math.abs(sprite.scaleX), size, 'Grow and shrink must preserve their native size');
      assert.equal(Math.abs(sprite.scaleY), size);
      assert.equal(sprite.x, nativeHead.x);
      assert.equal(sprite.y, nativeHead.y);
      assert.equal(nativeHead.rotation, rotation, 'Artwork fixes must not change the native head or its physical reference');
      cases++;
    }
  }
}
console.log(`Original portrait transforms verified: ${cases} side/reflection/size/decomposition cases stay upright.`);
