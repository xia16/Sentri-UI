// Duplicate room with the number typed: the copies stand side by side as with +; and after Undo of rooms that lay far off the view frames what is left (round 38)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('tA43', async (U) => {
  const at = () => U.peek(() => { const f = window.__flow, M = f.M(), F = M.rooms.filter((r) => r.at).map((r) => f.fp(r)); return { n: M.rooms.length, x: M.rooms.filter((r) => /^Farrowing/.test(r.name)).map((r) => Math.round(r.at.x / 100)), w: Math.round(Math.max(...F.map((q) => q.x1)) - Math.min(...F.map((q) => q.x0))), k: f.flZoomK ? f.flZoomK() : f.cam.dist / f.presetFor(f.ui()).dist, dist: f.cam.dist }; });
  const card = async (n) => { await U.tag(n, 'room', 2300); await U.tap('[data-fl="rsz:open"]', 800); await U.tap('[data-fl="dup:open"]', 1000); }, gaps = (x) => { const s = x.slice().sort((a, b) => a - b); return Math.max(...s.slice(1).map((v, i) => v - s[i])); };
  await U.farm(); await U.edit(); const a0 = await at();
  await card('Room 1'); await U.type('5', 1400); await U.shot('1typed'); await U.press('Add 5 rooms', 3300); let a = await at(); await U.shot('2added');
  U.ok(a.n === a0.n + 5, 'five rooms more'); U.ok(gaps(a.x) < 20, 'they stand side by side: x ' + a.x.join(', ')); U.ok(a.w < a0.w + 80, 'the farm is ' + a.w + ' m wide, it was ' + a0.w);
  await U.press('Undo', 1500); U.ok((await at()).n === a0.n, 'Undo takes them away');
  // one digit after the other: 1, then 12
  await U.key('Escape', 900); if (!(await U.tags('room')).some((t) => t.text === 'Room 1')) await U.key('Escape', 900); await card('Room 1'); await U.type('1', 700); await U.type('2', 1200); await U.press('Add 12 rooms', 3300); a = await at(); U.ok(a.n === a0.n + 12 && gaps(a.x) < 20, '12 typed: side by side, x ' + a.x.join(', ')); await U.press('Undo', 1500);
  // the same ground on purpose: 60 m between them, typed under Exact sizes. That stays with + as well, and Undo frames the farm again
  await U.key('Escape', 900); if (!(await U.tags('room')).some((t) => t.text === 'Room 1')) await U.key('Escape', 900); const d0 = (await at()).dist; await card('Room 1'); await U.press('Exact sizes', 700); await U.tap('[data-fl-in="dupg"]', 300); await U.key('ControlOrMeta+a', 100); await U.type('60', 500); await U.tap('[data-fl="dup:more"]', 700); await U.tap('[data-fl="dup:more"]', 700); await U.tap('[data-fl="dup:more"]', 900); await U.shot('3sixty');
  await U.press('Add 4 rooms', 3300); a = await at(); U.ok(gaps(a.x) > 60, '60 m typed: they keep it, x ' + a.x.join(', ')); await U.shot('4far');
  await U.press('Undo', 2200); a = await at(); await U.shot('5undone'); U.ok(a.n === a0.n && a.k < 1.3, 'after Undo the view frames what is left (' + a.k.toFixed(2) + ' of its own frame)');
  await U.key('ControlOrMeta+Shift+z', 2200); a = await at(); await U.shot('6redone'); U.ok(a.n === a0.n + 4 && a.k < 1.3 && a.k > 0.8, 'after Redo the view shows them all (' + a.k.toFixed(2) + ')');
  // from the whole farm the same
  for (let i = 0; i < 3 && !(await U.find('Add zone')); i++) await U.key('Escape', 1200); await U.key('ControlOrMeta+z', 2200); a = await at(); await U.shot('7farm'); U.ok(a.k < 1.3, 'on the whole farm too (' + a.k.toFixed(2) + ')');
  // whoever had zoomed out himself is left alone
  for (let i = 0; i < 3; i++) await U.press('Zoom out', 500); await U.shot('8out'); const z0 = await at(), t = (await U.tags('room')).find((q) => /Quarantine/.test(q.text)) || (await U.tags('room'))[0]; await U.drag({ x: t.x, y: t.y }, { x: t.x + 6, y: t.y - 14 }, { hold: 150, ms: 1200 }); await U.key('ControlOrMeta+z', 1500); const z1 = await at(); U.ok(Math.abs(z1.dist - z0.dist) < 1, 'zoomed out by hand: a small Undo leaves the view (' + z0.dist.toFixed(0) + ', ' + z1.dist.toFixed(0) + ')'); void d0;
});
