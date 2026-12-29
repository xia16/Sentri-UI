// D27 touch: while one finger drags something a second finger counts for nothing. A room, a lane, a wall, a door, a device, the end of the pens, a path
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('uD27', async (U) => {
  await U.farm(); await U.edit(); const T = await require('../touch_hand.cjs')(U), H = require('../rooms_hand.cjs')(U); await U.press('Plan', 1500);
  // (while it is in the hand a room already says the section and the zone it would come into, and where it stood)
  const doc = () => U.peek(() => { const f = window.__flow; return JSON.stringify([f.M().rooms.map((r) => { const q = Object.assign({}, r); delete q.base; delete q.section; delete q.zone; return q; }), f.M().zones, f.pathDoc().map((p) => p.pts)]) + JSON.stringify(f.pathDrag && f.pathDrag.pts || '') + JSON.stringify(f.pdrag || ''); });
  const past = () => U.peek(() => window.__flow.hist.past.length); T.look = doc;
  const diff = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return a === b ? '' : ' [' + a.slice(Math.max(0, i - 90), i + 40) + ' | ' + b.slice(Math.max(0, i - 20), i + 40) + ']'; };
  // a drag with one finger only and the same with a second finger that stirs: both must end the same
  const both = async (name, a, b, far, noUndo) => {
    const n0 = await past(), d0 = await doc(); await T.hold(a, b); const h1 = await doc(); await T.up(); const e1 = await doc(); U.ok(e1 !== d0, name + ': one finger drags it'); if (e1 === d0) return; await U.key('Control+z', 1300); if (!noUndo) U.ok(await doc() === d0, name + ': one Undo puts it back');
    await T.hold(a, b); const h2 = await doc(), s = await T.stir(b, far); await U.shot(name.replace(/\W+/g, '_') + '_second'); U.ok(h2 === h1 && s === h2, name + ': a second finger does not move it' + diff(h1, h2) + diff(h2, s)); U.ok(await doc() === h2, name + ': nor when it is lifted' + diff(h2, await doc())); await T.up(); U.ok(await doc() === e1, name + ': it ends where the first finger was' + diff(e1, await doc())); await U.key('Control+z', 1300);
  };
  const t = (await U.tags('room')).find((q) => q.text === 'Gestation 3'); await both('room', t, { x: t.x - 40, y: t.y - 320 }, { x: 1100, y: 250 });
  const p = (await H.paths()).filter((q) => !q.auto).sort((a, b) => b.pts.length - a.pts.length)[0] || (await H.paths())[0]; U.say('paths', (await H.paths()).length);
  await U.tag('Gestation 2', 'room', 2500);
  const L = (await U.tags('lane')).find((q) => q.text === 'D'); await both('lane', L, { x: L.x + 30, y: L.y }, { x: 300, y: 300 });
  await U.key('Escape', 900); const D = (await U.tags('door'))[0]; await U.shot('room'); if (D) await both('door', D, { x: D.x + 90, y: D.y }, { x: 300, y: 300 });
  await U.key('Escape', 900); const V = (await U.tags('device')); U.say('devices', V.map((v) => v.text + '@' + v.x + ',' + v.y).join(' ')); const cam = V.find((v) => /cam/i.test(v.text)) || V[V.length - 1]; if (cam) await both('device', cam, { x: cam.x, y: cam.y + 130 }, { x: 300, y: 300 });
  await U.key('Escape', 900); const L2 = (await U.tags('lane')).find((q) => q.text === 'B'); await U.at(L2.x, L2.y, 1500); const dot = async (s) => { const b = await U.locBox(U.A.locator(s).first()); return b && { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
  const pd = await dot('[data-pull="pens"]'); await U.shot('laneB'); if (U.ok(!!pd, 'the end of the pens has a dot')) await both('pens', pd, { x: pd.x, y: pd.y + 60 }, { x: 300, y: 300 });
  await U.key('Escape', 900); await U.key('Escape', 900);
});
