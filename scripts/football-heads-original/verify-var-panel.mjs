import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync('scripts/football-heads-original/extras.as.inc', 'utf8');
function bodyOf(name) {
  const signature = source.indexOf(`function ${name}(`);
  assert.ok(signature >= 0, `Expected ${name}`);
  const start = source.indexOf('{', signature);
  let depth = 1, end = start + 1;
  for (; depth; end++) {
    if (source[end] === '{') depth++;
    if (source[end] === '}') depth--;
  }
  return source.slice(start + 1, end - 1)
    .replace(/\bvar (\w+)\s*:\s*(?:Object|Sprite|TextField|TextFormat|String|Number|int|uint|Boolean)/g, 'var $1')
    .replace(/\bint\(/g, 'Math.trunc(');
}

class Graphics {
  commands = [];
  lineStyle(...args) { this.commands.push(['lineStyle', ...args]); }
  beginFill(...args) { this.commands.push(['beginFill', ...args]); }
  drawRect(...args) { this.commands.push(['drawRect', ...args]); }
  drawRoundRect(...args) { this.commands.push(['drawRoundRect', ...args]); }
  endFill() { this.commands.push(['endFill']); }
}
class Sprite {
  graphics = new Graphics();
  children = [];
  parent = null;
  addChild(child) { this.children.push(child); child.parent = this; return child; }
  removeChild(child) { this.children.splice(this.children.indexOf(child), 1); child.parent = null; }
}
class TextField {
  scaleX = 1;
  embedFonts = false;
}
class TextFormat {
  constructor(font, size, color, bold) { Object.assign(this, { font, size, color, bold }); }
}
class Vec2 { constructor(x, y) { Object.assign(this, { x, y }); } }

function setup({ mirror = false, valid = true, rightSide = 'home', side = 'home' } = {}) {
  const events = [], actions = [], sounds = [];
  const context = {
    Sprite, TextField, TextFormat, b2Vec2: Vec2,
    raiConfig: { rules: 'extended', mirror }, raiDisposed: false,
    raiExtraVarFrames: 12, raiExtraClock: 100, raiExtraFoulAt: { home: valid ? 0 : 90, away: valid ? 0 : 90 },
    raiExtraReview: null, raiExtraReviewPanel: null, raiExtraReviewTitle: null, raiExtraReviewText: null,
    raiExtraShot: {}, raiExtrasLayer: new Sprite(), raiRightSide: rightSide,
    raiAnnouncement: '', raiAnnouncementFrames: 0, pauseGame: false, inGoal: false,
    scoreLeft: 2, scoreRight: 3, lastWonPoint: '', faceNum: 4, nextOpponent: 7,
    ball: { SetLinearVelocity(value) { actions.push(['velocity', value.x, value.y]); } },
    raiEmit(kind, payload) { events.push([kind, { ...payload }]); },
    Utils: { playSound(id) { sounds.push(id); } },
    pointComp(id) { actions.push(['pointComp', id]); },
    resetPUVars() { actions.push(['resetPUVars']); },
    clearGameAssets() { actions.push(['clearGameAssets']); },
    initLevel() { actions.push(['initLevel']); },
    raiExtrasRemovePickup() { actions.push(['removePickup']); },
    raiExtrasGhostEnd() { actions.push(['ghostEnd']); },
  };
  vm.createContext(context);
  vm.runInContext(`
    function raiExtrasText(parent, value, width, size, y, color) { ${bodyOf('raiExtrasText')} }
    function raiExtrasBeforeGoal(side) { ${bodyOf('raiExtrasBeforeGoal')} }
    function raiExtrasReviewFrame() { ${bodyOf('raiExtrasReviewFrame')} }
    function raiExtrasDispose() { ${bodyOf('raiExtrasDispose')} }
  `, context);
  return { context, events, actions, sounds, side };
}

for (const mirror of [false, true]) for (const valid of [false, true]) for (const rightSide of ['home', 'away']) for (const side of ['home', 'away']) {
  const { context: c, events, actions, side: scorer } = setup({ mirror, valid, rightSide, side });
  assert.equal(c.raiExtrasBeforeGoal(scorer), false, 'An armed VAR must intercept the pending goal');
  const panel = c.raiExtraReviewPanel;
  assert.equal(panel.x, 400);
  assert.equal(panel.y, 195);
  assert.ok(panel.graphics.commands.some((entry) => entry[0] === 'beginFill' && entry[1] === 0x191919), 'The panel follows the near-black broadcast reference');
  assert.ok(panel.graphics.commands.some((entry) => entry[0] === 'drawRect' && entry[1] === -175 && entry[2] === -80 && entry[3] === 350 && entry[4] === 180), 'The panel is a flat rectangle');
  assert.ok(!panel.graphics.commands.some((entry) => entry[0] === 'drawRoundRect'), 'The reference has no rounded yellow frame');
  assert.ok(panel.graphics.commands.some((entry) => entry[0] === 'lineStyle' && entry[2] === 0xffffff), 'The VAR badge has a white outline');
  assert.deepEqual(panel.children.map((child) => child.text), ['VAR', 'REVISIÓN', 'COMPROBANDO EL GOL']);
  assert.equal(c.raiExtraReviewText.defaultTextFormat.color, 0xffd32b);
  assert.equal(c.raiExtraReviewTitle.defaultTextFormat.color, 0xffffff);
  for (const field of panel.children) {
    assert.equal(field.defaultTextFormat.font, '_sans', 'Accented Spanish labels use a device font');
    assert.equal(field.embedFonts, false);
    assert.equal(field.scaleX * (mirror ? -1 : 1), 1, 'Text remains upright after whole-pitch reflection');
    assert.equal(field.x + field.scaleX * field.width / 2, 0, 'Each label is centered on the badge/panel');
    assert.ok(field.width <= 330);
  }
  assert.equal(c.pauseGame, true);
  assert.equal(c.inGoal, true);
  assert.equal(c.raiExtraVarFrames, 0);
  assert.deepEqual(actions, [['velocity', 0, 0]]);
  assert.equal(c.raiExtrasBeforeGoal(scorer), false, 'A duplicate goal callback cannot replace an active review');
  assert.equal(c.raiExtraReviewPanel, panel);
  for (let frame = 1; frame < 78; frame++) c.raiExtrasReviewFrame();
  assert.equal(events.length, 0);
  assert.equal(c.raiExtraReviewTitle.text, 'REVISIÓN');
  assert.deepEqual([c.scoreLeft, c.scoreRight], [2, 3]);
  c.raiExtrasReviewFrame();
  assert.equal(events.length, 1, 'The decision event is emitted at the existing frame78');
  assert.deepEqual(events[0], ['event', { type: 'var', side: scorer, valid }]);
  assert.equal(c.raiExtraReviewTitle.text, 'DECISIÓN');
  assert.equal(c.raiExtraReviewText.text, valid ? 'GOL VÁLIDO' : 'GOL ANULADO');
  for (let frame = 79; frame < 126; frame++) c.raiExtrasReviewFrame();
  assert.equal(events.length, 1, 'The result must not be emitted again while displayed');
  assert.equal(c.raiExtraReviewPanel, panel, 'The decision remains visible until frame126');
  assert.deepEqual([c.scoreLeft, c.scoreRight], [2, 3]);
  c.raiExtrasReviewFrame();
  assert.equal(c.raiExtraReview, null);
  assert.equal(c.raiExtraReviewPanel, null);
  assert.equal(c.raiExtraReviewTitle, null);
  assert.equal(c.raiExtraReviewText, null);
  assert.equal(panel.parent, null);
  assert.equal(c.inGoal, false);
  assert.equal(events.length, 1);
  if (valid) {
    assert.deepEqual([c.scoreLeft, c.scoreRight], scorer === rightSide ? [2, 4] : [3, 3]);
    assert.deepEqual(actions, [['velocity', 0, 0], ['pointComp', scorer === rightSide ? 4 : 7]], 'A confirmed goal is credited and celebrated exactly once');
    assert.equal(c.pauseGame, false);
  } else {
    assert.deepEqual([c.scoreLeft, c.scoreRight], [2, 3], 'An annulled goal is never credited');
    assert.deepEqual(actions, [['velocity', 0, 0], ['resetPUVars'], ['clearGameAssets'], ['initLevel']], 'An annulled goal resumes the same native reset path');
  }
}

const classic = setup().context;
classic.raiConfig.rules = 'classic';
assert.equal(classic.raiExtrasBeforeGoal('home'), true, 'Classic rules never start a VAR overlay');
assert.equal(classic.raiExtraReview, null);

const disposed = setup().context;
disposed.raiExtrasBeforeGoal('home');
const removedPanel = disposed.raiExtraReviewPanel;
disposed.raiExtrasDispose();
assert.equal(disposed.raiExtrasLayer, null);
assert.equal(disposed.raiExtraReview, null);
assert.equal(disposed.raiExtraReviewPanel, null);
assert.equal(disposed.raiExtraReviewTitle, null);
assert.equal(disposed.raiExtraReviewText, null);
assert.equal(removedPanel.parent, null, 'Disposal releases the review panel and its labels');

console.log('Native VAR panel verified: Spanish broadcast layout, mirrored text, frame78/126 decisions, single-goal accounting and cleanup.');
