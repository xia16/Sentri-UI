// A path between two rooms is dragged wide and back, typed wide and back, held and left with Esc: the rooms that made way are said, and come back (round 44)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('wwide', async (U) => {
  const H = require(process.env.FLOW + '/tools/farmat.cjs')(U);
  const at = () => U.peek(() => window.__flow.M().rooms.map((r) => { const q = window.__flow.fp(r); return r.name.replace('Farrowing Room', 'F') + ' ' + q.x0.toFixed(1); }).join(' | '));
  const over = async () => { let n = 0; for (const q of await H.paths()) n += +(await H.inside(q)); return n; };
  const wd = async () => { const q = await U.locBox(U.A.locator('[data-pw]').first()); return { x: q.x + q.width / 2, y: q.y + q.height / 2 }; };
  const pull = async (m, o) => { const d = await wd(), s = await H.scr(73.6, -20), e = await H.scr(73.6 + m, -20); await U.drag(d, { x: d.x + e.x - s.x, y: d.y + e.y - s.y }, Object.assign({ hold: 250, steps: 24, ms: 1500 }, o)); };
  await U.farm(); await U.edit(); await H.draw([[73.6, -49], [73.6, 4]]); const a0 = await at();
  for (const m of [3, 7]) {
    await pull(m); const a1 = await at(), t = await H.text(); await U.shot('out' + m); U.ok(a1 !== a0 && /Farrowing Room 2 to 4 moved over to make room/.test(t), m + ' m out: the rooms make way, and it is said: ' + t.slice(0, 200)); U.ok((await over()) < 0.1, 'the path lies over no room');
    await pull(-m); await U.shot('back' + m); const a2 = await at(); U.ok(a2 === a0, m + ' m back: every room is where it was: ' + a2);
  }
  await pull(7); await pull(4); await U.shot('wider'); U.ok((await over()) < 0.1, 'wider than 6 m and wider still: over no room'); await U.key('ControlOrMeta+z', 1300); await U.key('ControlOrMeta+z', 1300); U.ok((await at()) === a0, 'Undo twice: as it was');
  await H.click(await H.scr(73.6, -30), 1200); await U.press('Exact sizes', 900);
  const type = async (v) => { await U.A.locator('[data-pa-in="w"]').click(); await U.key('ControlOrMeta+a'); await U.type(String(v)); await U.key('Enter', 1400); };
  await type(5); const t = await H.text(); await U.shot('typed'); U.ok(/moved over to make room/.test(t), 'typed 5: said'); await type(2); await U.shot('typedback'); U.ok((await at()) === a0, 'typed 2: every room is where it was');
}, { vw: 1280, vh: 720 });
