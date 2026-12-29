// A33, B67: what a device serves goes with the pens. A lane typed shorter and longer again, the other lanes changed too, another kind of pen, a group moved in its lane, another main door.
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('tA33', async (U) => {
  const cams = (kind) => U.peek((kind) => { const f = window.__flow, r = f.flRoom(), D = f.Dv().room[r.id], on = new Set(D.pens.map((p) => p.code)); return D.devices.filter((x) => x.kind === (kind || 'camera')).map((x) => f.E.penRanges(x.pens.filter((c) => on.has(c)))); }, kind);
  const undone = async (n) => { for (let i = 0; i < n; i++) await U.tap('[data-fl="undo"]', 700).catch(() => U.key('Meta+z', 700)); };
  await U.farm(); await U.edit(); await U.tag('Gestation 1', 'room'); const was = await cams(); U.say('before', was);
  const n = async (v) => { await U.tap('[data-fl-in="rn:0"]'); await U.key('Meta+a', 100); await U.type(String(v), 200); await U.key('Enter', 1100); };
  await U.tag('A', 'lane', 1500); await n(10); U.say('A = 10', await cams()); await n(50); const back = await cams(); U.ok(JSON.stringify(back) === JSON.stringify(was), 'typed 10 and then 50 again: the cameras have what they had: ' + back.join(' / '));
  await n(10); await U.tap('[data-fl="selback"]', 1200); await U.shot('ask'); await U.press('Change them', 1500); const c = await cams(); U.say('all 10', c); U.ok(/B1–B5/.test(c[0] + c[1]) && /B6–B10/.test(c[0] + c[1]), 'the lanes changed too are still shared by the two cameras'); U.ok(!/A1\d|A2|A3|A4/.test(c.join().replace(/A10/g, '')), 'no pens that are gone');
  await U.shot('all10'); await U.key('Meta+z', 900); await U.key('Meta+z', 900); U.ok(JSON.stringify(await cams()) === JSON.stringify(was), 'Undo twice: as before');
  await U.key('Escape'); await U.key('Escape', 1500);
  // another kind of pen on the same floor
  await U.tag('Farrowing Room 4', 'room').catch(() => U.tag('Room 4', 'room')); const w4 = await cams(); U.say('Room 4', w4);
  for (const l of ['A', 'B']) { await U.tag(l, 'lane'); await U.tap('[data-fl="swap:0"]', 900); await U.press('Nursery pen', 1500); await U.key('Escape'); }
  const c4 = await cams(), all = await U.peek(() => { const f = window.__flow, D = f.Dv().room[f.flRoom().id], s = new Set([].concat(...D.devices.filter((x) => x.kind === 'camera').map((x) => x.pens))); return D.pens.filter((p) => !s.has(p.code)).map((p) => p.code); });
  U.say('nursery', c4); U.ok(!all.length, 'every nursery pen is watched' + (all.length ? ', not ' + all.join() : '')); await U.shot('nursery');
  const q = await U.peek(() => { const f = window.__flow; return [...f.labels.values()].filter((L) => L.kind === 'device' && L.devKind === 'camera' && L.vis).length; }); U.ok(q === 2, 'both cameras have a mark');
  for (let i = 0; i < 2; i++) await U.key('Meta+z', 900); U.ok(JSON.stringify(await cams()) === JSON.stringify(w4), 'Undo: as before');
  for (const l of ['A', 'B']) { await U.tag(l, 'lane'); await U.tap('[data-fl="swap:0"]', 900); await U.press('Twin crate (China)', 1500); await U.key('Escape'); }
  const t4 = await cams(); U.say('twin', t4); U.ok(t4.length === 2 && t4.every(Boolean), 'both cameras still have pens'); await U.shot('twin');
  await U.press('Done', 2500); await U.press('Devices', 1500); const p = await U.peek(() => document.body.innerText); U.ok(/Camera\s1/.test(p) && /Camera\s2/.test(p), 'Farm view lists both cameras'); await U.shot('farm');
});
