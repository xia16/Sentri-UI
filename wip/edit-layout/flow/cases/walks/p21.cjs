// dev point 21: the card of a device that serves pens is open: a click on a lane it does not serve adds it, one on a pen it serves or on the floor keeps the card; the second click of a double click does nothing; the lane's card comes by its letter or after Esc
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('p21', async (U) => {
  const pt = async (c) => { const q = await U.peek((c) => { const f = window.__flow, p = f.Dv().room[f.flRoom().id].pens.find((x) => x.code === c); return [p.u, p.v]; }, c); return U.pt(q[0], q[1]); };
  const now = () => U.peek(() => { const f = window.__flow, F = f.FL, r = f.flRoom(), l = r.devices || [], d = F.pk && F.pk.k === 'dev' ? f.dvOf(F.pk.id) : null; return { card: d ? d.kind : F.sel ? 'lane' : F.pk ? F.pk.k : '', pens: d && d.pens.length ? f.penRanges(d.pens) : '', n: l.length, last: d ? d.id === l[l.length - 1].id : false }; });
  const click = async (p, hold, ms) => { U.clicks++; await U.page.mouse.move(p.x, p.y); await U.page.mouse.down(); await U.page.waitForTimeout(hold || 60); await U.page.mouse.up(); await U.wait(ms == null ? 800 : ms); };
  const twice = async (p, gap) => { await click(p, 50, 0); await U.page.waitForTimeout(gap); await click(p, 50, 900); }, s = (q) => q.card + ' ' + q.pens;
  const free = async () => { for (let i = 0; i < 4 && await U.peek(() => { const F = window.__flow.FL; return F.add || F.sel || F.pk ? 1 : 0; }); i++) await U.key('Escape', 400); };
  const add = async (kind) => { await free(); await U.press('Add device', 700); await U.tap('[data-fl="devk:' + kind + '"]', 700); };
  await U.farm(); await U.edit(); await U.tag('Nursery 2', 'room', 2400); let q;
  await add('camera'); await U.drag(await pt('A8'), await pt('A14')); q = await now(); U.ok(s(q) === 'camera A8–A14', 'dragged over seven pens: ' + s(q)); await U.shot('dragged');
  await click(await pt('A9')); q = await now(); U.ok(s(q) === 'camera A8–A14', 'a click on a pen it has: the card stays: ' + s(q)); await U.shot('again');
  await click(await pt('A11'), 200); q = await now(); U.ok(s(q) === 'camera A8–A14', 'held 0.2 s: ' + s(q));
  { const a = await pt('A3'), b = await pt('B3'); await click({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }); q = await now(); U.ok(s(q) === 'camera A8–A14', 'on the floor between the lanes: ' + s(q)); }
  await click(await pt('A18')); q = await now(); U.ok(s(q) === 'camera A8–A14, A18', 'on another pen of the same lane: it comes to it: ' + s(q)); await U.key('ControlOrMeta+z', 700); q = await now(); U.ok(s(q) === 'camera A8–A14', 'Undo takes it off: ' + s(q)); await U.key('ControlOrMeta+Shift+z', 700); q = await now(); U.ok(s(q) === 'camera A8–A14, A18', 'Redo: ' + s(q));
  await click(await pt('B10'), 200); q = await now(); U.ok(s(q) === 'camera A8–A14, A18, B1–B26', 'on the other lane: it comes to it, as with its +: ' + s(q)); await U.shot('lane');
  await click(await pt('B10')); q = await now(); U.ok(s(q) === 'camera A8–A14, A18, B1–B26', 'once more: it stays: ' + s(q));
  await U.drag(await pt('A21'), await pt('A23')); q = await now(); U.ok(s(q) === 'camera A8–A14, A18, A21–A23, B1–B26', 'dragged along more pens: those come too, the lane stands where it stood: ' + s(q));
  await U.tag('B', 'lane', 900); q = await now(); U.ok(q.card === 'lane', 'the letter opens the lane'); await free(); await click(await pt('A20')); q = await now(); U.ok(q.card === 'lane', 'after Esc a click on a pen opens the lane'); await free();
  // two quick clicks, for every kind that goes on pens, on a free lane, where the marks of other devices come back under the pointer
  for (const [kind, c, gap] of [['camera', 'B13', 120], ['water', 'B13', 250], ['feeder', 'A13', 400], ['heat', 'B17', 250], ['scale', 'A6', 550]]) { const n = (await now()).n; await add(kind); await twice(await pt(c), gap); q = await now(); U.ok(q.card === kind && q.last && q.n === n + 1 && q.pens === c[0] + '1–' + c[0] + '26', kind + ', two clicks ' + gap + ' ms apart: ' + s(q)); }
  // the second click where the first one put a + away: the tick that is there now is not pressed
  { const b = await U.locBox(U.A.locator('[data-lanemark][aria-label="Add lane B"]')); await twice({ x: b.x + b.width / 2, y: b.y + b.height / 2 }, 200); q = await now(); U.ok(s(q) === 'scale A1–A26, B1–B26', 'two clicks on a +: ' + s(q)); }
  // what hangs at one spot
  for (const kind of ['temp', 'nh3']) { const n = (await now()).n; await add(kind); await twice(await pt('A10'), 200); q = await now(); U.ok(q.card === kind && q.last && q.n === n + 1, kind + ', two clicks: ' + s(q)); }
  // Plan, and a room with three and more lanes (a little beside the middle of the pen: with 17 devices in the room a mark stands in the walkway beside it, and its edge is there)
  const side = async (c, d) => { const p = await pt(c); return { x: p.x + d, y: p.y }; };
  await U.press('Plan', 1300); await add('water'); await U.drag(await pt('A3'), await pt('A6')); await click(await side('A4', -8)); q = await now(); U.ok(s(q) === 'water A3–A6', 'Plan: ' + s(q)); await click(await side('B4', 8)); q = await now(); U.ok(s(q) === 'water A3–A6, B1–B26', 'Plan, the other lane: ' + s(q)); await U.press('3D', 1300); await free();
  await U.tap('[data-fl="back"]', 1500); await U.tag('Gestation 3', 'room', 2300); await add('camera'); await U.drag(await pt('A1'), await pt('A3')); await click(await pt('A2')); q = await now(); U.ok(s(q) === 'camera A1–A3', 'Gestation 3: ' + s(q)); await U.shot('g3');
});
