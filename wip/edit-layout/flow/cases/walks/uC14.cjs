// C14: two rooms change places and one of them has no way to a path any more: both are said, with the Undo of the first
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('uC14', async (U) => {
  const H = require(process.env.FLOW + '/tools/u_rooms.cjs')(U); await U.farm(); await U.edit(); await U.press('Plan', 1500);
  const swap = async () => { const a = await H.mid('Gestation 2'), b = await H.mid('Gestation 3'); await U.drag({ x: a.x, y: a.y + 60 }, { x: b.x, y: b.y }, { hold: 200, steps: 30, rest: 900, ms: 1500 }); return H.said(); };
  const s0 = await swap(); U.ok(/^Gestation 2 and 3 have changed places/.test(s0.toast) && s0.undo, 'without a path: ' + s0.toast); await U.key('Meta+z', 1500);
  const f1 = await H.fp('Gestation 1'), f2 = await H.fp('Gestation 2'), y = Math.max(f1.z1, f2.z1), door = (n) => U.peek((n) => { const f = window.__flow, r = f.M().rooms.find((x) => x.name === n), s = f.E.doorSites(f.M(), [r.id]).filter((q) => q.room === r.id)[0]; return { x: s.x / 100, z: s.z / 100 }; }, n), d1 = await door('Gestation 1'), d2 = await door('Gestation 2');
  await U.press('Add path', 900); for (const p of [[d1.x, d1.z + 0.4], [d1.x, y + 3], [d2.x, y + 3], [d2.x, d2.z + 0.4]]) await H.click(await H.farm(p[0], p[1]), 500); await U.key('Enter', 1000); await U.key('Escape', 800); await U.shot('1path');
  const s1 = await swap(); await U.shot('2both'); U.ok(/^Gestation 2 and 3 have changed places/.test(s1.toast) && s1.undo, 'with a path: ' + s1.toast + (s1.undo ? ' [Undo]' : ' (no Undo)')); U.ok(/No path to Gestation 2/.test(s1.toast), 'and that there is no path');
  const x0 = (await H.fp('Gestation 3')).x0; await U.press('Undo', 1500).catch(() => {}); U.ok((await H.fp('Gestation 3')).x0 > x0 + 5, 'its Undo takes the change of places back');
  // a room that is only moved, with its path lost: the same words as before, no Undo in the message of a step that is told of by the bar
  const s2 = await H.said(); U.ok(!s2.toast, 'the message is gone after Undo: ' + s2.toast);
}, { vw: +process.env.VW || 1280, vh: +process.env.VH || 720 });
