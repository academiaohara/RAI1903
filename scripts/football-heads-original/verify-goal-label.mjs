import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const patch = fs.readFileSync('scripts/football-heads-original/patch-main.py', 'utf8');
assert.ok(patch.includes('raiWriteGoalLabel("¡Goooooool!")'), 'The native goal path must celebrate with the exact requested Spanish label, without a team name');
assert.ok(!patch.includes('raiWriteGoalLabel(String("GOL DE "'), 'The goal celebration must not append the scoring club');

const source = fs.readFileSync('scripts/football-heads-original/bridge.as.inc', 'utf8');
assert.ok(source.includes('raiAnnouncement = "¡Goooooool!";'), 'The live goal announcement must match the native celebration');
const method = source.indexOf('function raiWriteGoalLabel(');
assert.ok(method >= 0, 'The goal label writer must be part of the compiled bridge');
const opening = source.indexOf('{', method);
let depth = 1, end = opening + 1;
for (; depth; end++) {
  if (source[end] === '{') depth++;
  if (source[end] === '}') depth--;
}
const body = source.slice(opening + 1, end - 1)
  .replace(/\bvar (\w+)\s*:\s*(?:TextField|TextFormat)/g, 'var $1')
  .replace(/\s+as TextField\b/g, '');

class TextField {
  embedFonts = true;
  defaultTextFormat = { font: 'InfoTextSemiboldTf Caps', size: 62, color: 0x005100, bold: true, align: 'center' };
  format = { ...this.defaultTextFormat };
  filters = [{ kind: 'native-shadow' }];
  width = 760;
  height = 90;
  text = '';
  getTextFormat() { return { ...this.format }; }
  setTextFormat(format) { this.format = { ...format }; }
  get renderedText() {
    // DefineEditText528 uses embedded font14, whose115glyphs omit all Spanish accents.
    return !this.embedFonts && this.format.font === '_sans'
      ? this.text
      : this.text.replace(/[\u00c0-\u017f]/g, '');
  }
}

const labels = ['¡Goooooool!', '¡PRÓRROGA!', 'ÁÉÍÓÚ ÜÑ áéíóúüñ'];
for (const label of labels) {
  const field = new TextField();
  const filters = field.filters;
  vm.runInNewContext(`(function(value) { ${body} })(value)`, { value: label, goalWords: { goalText: field }, TextField, TextFormatAlign: { CENTER: 'center' } });
  assert.equal(field.text, label, 'Spanish labels must retain their original Unicode spelling');
  assert.equal(field.renderedText, label, `Spanish punctuation and accented characters must remain visible in ${label}`);
  assert.equal(field.defaultTextFormat.font, '_sans');
  assert.equal(field.format.font, '_sans');
  assert.equal(field.format.align, 'center');
  assert.equal(field.format.size, 62, 'The native goal font size must remain');
  assert.equal(field.format.color, 0x005100, 'The native goal color must remain');
  assert.equal(field.filters, filters, 'Native shadow/outline effects must remain');
  assert.equal(field.width, 760);
  assert.equal(field.height, 90);
}
console.log(`Native goal labels verified: exact celebration without club names, ${labels.length} Unicode labels and native formatting preserved.`);
