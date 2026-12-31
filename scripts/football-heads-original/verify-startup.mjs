import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const bridge = fs.readFileSync('scripts/football-heads-original/bridge.as.inc', 'utf8');
function bodyOf(name) {
  const start = bridge.indexOf('{', bridge.indexOf(`function ${name}(`));
  assert.ok(start >= 0, `Expected ${name}`);
  let depth = 1, end = start + 1;
  for (; depth; end++) {
    if (bridge[end] === '{') depth++;
    if (bridge[end] === '}') depth--;
  }
  return bridge.slice(start + 1, end - 1).replace(/\b(var\s+\w+|catch\s*\(\s*\w+)\s*:\s*(?:int|uint|Object|String|Number|Boolean|Error)\b/g, '$1').replace(/\bint\(/g, 'Math.trunc(');
}

const events = [];
const clips = [{}, null];
let spawns = 0;
const pitch = {
  raiPropsPending: true, frameName: 'game',
  blueprints: { numChildren: clips.length, getChildAt: i => clips[i], spawnProps() { spawns++; } },
};
const flushProps = () => vm.runInNewContext(`(function() { ${bodyOf('raiFlushPendingProps')} })()`, pitch);
flushProps();
assert.equal(pitch.raiPropsPending, true, 'An unfinished pitch must be retried on the next frame');
assert.equal(spawns, 0, 'No obstacles may spawn before all clips exist');
clips[1] = {};
flushProps();
flushProps();
assert.equal(spawns, 1, 'A complete pitch must spawn obstacles only once');

const context = {
  config: { home: { shortName: 'AVI', levels: {} }, away: { shortName: 'LUG', levels: {} }, duration: 60, controlledSide: 'home', arenaLevel: 7 },
  raiConfig: null, raiDisposed: false, raiFinished: false, raiPeriod: '', raiDuration: 0, raiExtraDuration: 0,
  TwoPlayers: false, raiRightSide: '', raiLeftSide: '', round: 0, faceNum: 0, nextOpponent: 0, tpskin1: 0, tpskin2: 0,
  homeADV: true, tpGameType: 0, tpSpecials: 0, upgradeLOCK: false, upgradeList: [[]], raiItems: {}, teamList: [['', 0], ['', 0]], tpPitch: 0,
  raiPendingStart: false, raiPendingLevel: 0, raiGameReady: false,
  raiLevel: () => 0, raiHasStatus: () => false, raiExtrasStart() {}, raiAudio() {}, raiLoadHead() { events.push('head'); },
  startLevel() { events.push('navigate'); }, raiEmit(kind) { events.push(kind); },
};
vm.runInNewContext(`(function(config) { ${bodyOf('raiStart')} })(config)`, context);
assert.ok(!events.includes('navigate'), 'ExternalInterface configuration must not change the SWF frame before the next ENTER_FRAME');
assert.ok(!events.includes('head'), 'Heads must not be positioned against the instruction screen before the pitch exists');
assert.equal(context.raiPendingStart, true, 'Configuration must queue exactly one native match start');
assert.equal(context.raiPendingLevel, 7);
context.stop = () => {};
vm.runInNewContext(`(function() { ${bodyOf('raiBeginPendingMatch')} })()`, context);
assert.equal(context.raiPendingStart, false);
assert.equal(events.filter((event) => event === 'navigate').length, 1, 'The next native frame must perform the queued transition once');
assert.equal(context.raiGameReady, false, 'Requesting a frame must not acknowledge unconstructed game assets');

const gameEvents = [];
Object.assign(context, {
  currentFrame: 23, briefer: { y: 0 }, timeMode: false, timeLeft: 0, timeLeftBitch: 0,
  ball: {}, hero: {}, opp: {},
  initLevel() { gameEvents.push('physics'); }, raiLoadHead() { gameEvents.push('head'); }, raiLoadVisitorHead() { gameEvents.push('visitorHead'); },
  raiUpdate() { gameEvents.push('update'); }, raiEmit(kind) { gameEvents.push(kind); },
});
vm.runInNewContext(`(function() { ${bodyOf('raiGameFrameReady')} })()`, context);
assert.equal(context.timeLeft, 60, 'The native match clock must be initialized before readiness');
assert.equal(context.raiGameReady, true);
assert.ok(gameEvents.indexOf('started') > gameEvents.indexOf('physics'), 'The started acknowledgement must follow actual native physics initialization');
assert.ok(gameEvents.includes('started'));
assert.ok(gameEvents.indexOf('visitorHead') > gameEvents.indexOf('physics'), 'The extra head loads only after the native field is built');
console.log('Original SWF startup verified: queued frame transition, initialized pitch acknowledgement and nonzero match clock.');
