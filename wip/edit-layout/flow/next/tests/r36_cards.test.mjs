// round 36, points 12 and 14: one bottom edge and one height for what stands at the bottom of the map; one rule for what scrolls in a card
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
class Component {}
const G = new Function('Component', src('flow.guide.js') + '\nreturn { guideBox, GD_LOW, GD_HIGH };')(Component);

test('a line stands on the edge of the buttons, or with a gap of 12 above them', () => {
  const g = G.guideBox;
  assert.equal(g(1360, 300, 312, 376, true).b, 12); assert.equal(g(950, 470, 312, 312, false).b, 12);
  assert.equal(g(950, 470, 312, 376, true).b, G.GD_LOW + G.GD_HIGH + 12, 'above: 12, the 56 of the buttons, and 12 again');
  assert.equal(g(950, 700, 12, 376, true, false, true).b, 12, 'the pen editor has no such buttons: there is nothing to stand above');
});
test('the message of the farm: the same place as a line, clear of a card and of the bar for what is picked', () => {
  // (the card is read from the page: cards are 352, 400 or 320 px wide, 12 px from the edge)
  const box = (l, r) => ({ getBoundingClientRect: () => ({ left: l, right: r, width: r - l }) }), at = (w, u, O) => { const asked = [], c = Object.assign(new Component(), { gdSpot: (html, l, r, card) => { asked.push([l, r, card]); return { box: { l: l, r: r, b: 12 } }; }, ovS: () => O || {}, labelsEl: { parentNode: Object.assign(box(73, 1433), { querySelectorAll: () => (w ? [box(1421 - w, 1421)] : []) }) } }); return [c.gdToast(Object.assign({ toast: { text: 'Nursery 2 deleted' } }, u)), asked[0]]; };
  assert.deepEqual(at(0, { vm: 'edit', view: 'farm' })[1], [312, 312, false]);
  assert.deepEqual(at(352, { vm: 'edit', view: 'farm' })[1], [312, 376, true], 'a zone or lane card at the right');
  assert.deepEqual(at(400, { vm: 'edit', view: 'farm' })[1], [312, 424, true], 'the card of several rooms is wider');
  assert.deepEqual(at(320, { vm: 'view', view: 'room' })[1], [312, 344, true], 'a card of Farm view');
  assert.equal(at(0, { vm: 'view', view: 'room' }, { selecting: true })[0].b, 84, 'the bar for the picked pens is as wide as the map: above it');
});
test('the message of the farm is as high as the bar beside it', () => {
  const box = (vm, toast) => new Component().gdToastBox({ vm: vm, toast: toast });
  assert.match(box('edit', {}), /min-height:56px;.*padding:6px 6px 6px 18px/); assert.match(box('view', { info: true, keep: true }), /min-height:56px;.*padding:6px 6px 6px 18px/); assert.match(box('view', { info: true }), /padding:6px 18px 6px 18px/);
});
test('what scrolls in a card of Edit layout has the one rule: its scrollbar lies in the margin, never one along the bottom', () => {
  const page = src('ActLayout3JS.dc.html'), css = page.slice(0, page.indexOf('</style>')), rule = /\.flsb\{([^}]*)\}/.exec(css)[1];
  ['overflow-x:hidden', 'overflow-y:auto', 'padding:0 0 12px 12px'].forEach((x) => assert.ok(rule.includes(x), x)); assert.ok(css.includes('.flsb>*{max-width:328px;'), 'the width does not hang on the bar, nor on a gutter that an iPad does not keep'); assert.match(css, /\.flsb::-webkit-scrollbar\{width:12px/);
  ['flow.ui.js', 'flow.ed.js', 'flow.paths.js'].forEach((f) => { const s = src(f); assert.ok(s.includes('class="flsb"'), f + ' uses it'); assert.ok(!/min-height:0; overflow:auto/.test(s), f + ': no body of a card with a rule of its own'); });
});
