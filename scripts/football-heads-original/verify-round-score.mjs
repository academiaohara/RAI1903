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
  return bridge.slice(start + 1, end - 1).replace(/\bvar (\w+)\s*:\s*(?:int|String|Boolean)/g, 'var $1');
}

const sync = bodyOf('raiSyncRoundScore');
// Native scoreLeft/Right belong to physical bodies before the CSS reflection.
// Restoring upright text must also put the digits back in rendered pitch order.
for (const mirror of [false, true]) {
  for (const [scoreLeft, scoreRight] of [[0, 1], [1, 0], [2, 7], [11, 3], [0, 0]]) {
    const context = {
      raiConfig: { mirror }, scoreLeft, scoreRight,
      scoreMC: { score_txt: { text: `${scoreLeft} - ${scoreRight}` }, timer: 0, alpha: 1 },
    };
    vm.runInNewContext(`(function(){${sync}})()`, context);
    const expected = mirror ? `${scoreRight} - ${scoreLeft}` : `${scoreLeft} - ${scoreRight}`;
    assert.equal(context.scoreMC.score_txt.text, expected);
    assert.equal(context.scoreLeft, scoreLeft, 'The real score is not swapped');
    assert.equal(context.scoreRight, scoreRight, 'The result and score event mapping stay native');
    assert.equal(context.scoreMC.timer, 0);
    assert.equal(context.scoreMC.alpha, 1);
  }
}

for (const scoreMC of [null, { score_txt: null }]) {
  vm.runInNewContext(`(function(){${sync}})()`, { raiConfig: { mirror: true }, scoreMC });
}
assert.match(bodyOf('raiApplyRound'), /raiSyncRoundScore\(\)/, 'The fresh native countdown must use rendered score order');
assert.doesNotMatch(bodyOf('raiHideHud'), /raiSyncRoundScore/, 'Per-frame HUD maintenance must not overwrite native pickup messages');
assert.doesNotMatch(bodyOf('raiUpdate'), /raiSyncRoundScore/, 'Pickup writeText feedback survives after the round starts');
console.log('Native round score verified: reflected/non-reflected pitch order, real goals intact and pickup feedback preserved.');
