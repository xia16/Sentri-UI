// with a finger: what was typed is saved on the thing it was typed for, whatever is tapped next (another lane, Duplicate lane, Back, Done, the ground).
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('h_keys3_typed', async (U) => {
  const K = require('../hold_hand.cjs')(U); await U.farm(); await U.edit(); const id = await U.peek(() => window.__flow.M().rooms.find((r) => r.name === 'Sick room').id);
  const see = () => U.peek((id) => { const f = window.__flow, r = f.M().rooms.find((x) => x.id === id), g = f.E.roomGeom(r, f.tmap()), t = (q) => f.M().types.find((x) => x.id === q.type), l = {}; g.lanes.concat(g.ends).forEach((q) => { const y = t(q.runs[0]); l[q.name] = [q.runs[0].n, y && y.perPen ? y.perPen[y.uses[0]] : 0]; }); return { name: r.name, lanes: l, past: f.hist.past.length, vm: f.ui().vm, field: (document.querySelector('[data-fl-in="name"]') || {}).value }; }, id);
  const name = () => U.peek((id) => window.__flow.M().rooms.find((r) => r.id === id).name, id), room = async () => U.tag(await name(), 'room', 1500);
  const home = async () => { if ((await see()).vm !== 'edit') await U.press('Edit layout', 1700); for (let i = 0; i < 6 && (await see()).past; i++) await U.key('Meta+z', 450); await K.home(); };
  const back = async () => { const b = await U.A.locator('button[aria-label^="Back"], button[aria-label^="Up one"]').first().boundingBox(); await U.at(b.x + b.width / 2, b.y + b.height / 2, 1200); };
  const next = { 'the letter A': () => U.tag('A', 'lane', 1000), 'Duplicate lane': () => U.press('Duplicate lane', 1300), Back: back, Done: () => U.press('Done', 1700), 'the ground': () => U.at(150, 700, 1200) };
  const put = async (k, v) => { await U.tap('[data-fl-in="' + k + '"]', 200); await U.key('Meta+a', 40); await U.type(v, 120); };
  const run = async (what, k, v, ok, xs) => { for (const x of xs) { await room(); if (k !== 'rmname') await U.tag('B', 'lane', 800); else await U.tap('[data-fl="rsz:open"]', 700); await put(k, v); await next[x](); const s = await see(); U.ok(ok(s), what + ', then ' + x + ': ' + JSON.stringify(s)); if (x === 'Duplicate lane') await U.shot(k.replace(/\W/g, '') + '_dup'); await home(); } };
  await K.fingers();
  await run('5 pens in lane B', 'rn:0', '5', (s) => s.lanes.B[0] === 5 && s.lanes.A[0] === 2 && (!s.lanes.D || s.lanes.D[0] === 5), ['the letter A', 'Duplicate lane', 'Back', 'Done', 'the ground']);
  await run('lane B is Q now', 'name', 'Q', (s) => !!s.lanes.Q && !!s.lanes.A && s.past === (Object.keys(s.lanes).length > 3 ? 2 : 1), ['the letter A', 'Duplicate lane', 'Back', 'Done']);
  await run('7 pigs in each pen of lane B', 'pp:0', '7', (s) => s.lanes.B[1] === 7, ['Back', 'Done']);
  await run('the room is Q9', 'rmname', 'Q9', (s) => s.name === 'Q9', ['Back']);
});
