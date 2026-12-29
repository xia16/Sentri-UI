// E13: Delete corner takes the notch (or the part that stands out) away, whichever of its corners is deleted; the main door keeps its wall
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('yE13', async (U) => {
  const H = require(process.env.FLOW + '/tools/farmat.cjs')(U);
  const S = () => U.peek(() => { const f = window.__flow, r = f.flRoom(), d = f.Dv().room[r.id].doors.find((x) => x.main); return { n: (r.outline || []).length, door: [d.side, Math.round(d.u), Math.round(d.v)].join(), out: f.Dv().room[r.id].outside || 0, area: Math.round(Math.abs(f.E.polyArea(r.outline || [[0, 0], [1, 0], [1, 1]])) / 10000), past: f.hist.past.length }; });
  const dots = async () => { const f = await H.fr(); return (await U.peek(() => [...document.querySelectorAll('[data-pull]')].map((e) => { const b = e.getBoundingClientRect(); return { k: e.getAttribute('data-pull'), x: b.x + b.width / 2, y: b.y + b.height / 2 }; }))).map((d) => ({ k: d.k, x: f.x + d.x * f.k, y: f.y + d.y * f.k })); };
  const steps = async () => (await dots()).filter((d) => /^step:/.test(d.k)).map((d) => d.k);
  const del = async (k) => { const d = (await dots()).find((q) => q.k === k); await U.at(d.x, d.y, 900); await U.press('Delete corner', 1400); };
  await U.farm(); await U.edit(); await U.tag('Gestation 3', 'room', 1800); await U.tap('[data-fl="rsz:open"]', 900); await U.tap('[data-fl="shape:open"]', 900);
  const s0 = await S();
  // a notch pulled into the long wall
  let m = (await dots()).find((d) => d.k.indexOf('mid:3') === 0); const a = await U.pt(0, 1000), b = await U.pt(300, 1000); await U.drag(m, { x: m.x + b.x - a.x, y: m.y + b.y - a.y }, { ms: 1200 }); await U.shot('1notch'); const s1 = await S(), k1 = await steps();
  U.ok(s1.n === 8 && k1.length === 4, 'a notch with four corners: ' + JSON.stringify([s1, k1]));
  for (const k of k1) { await del(k); const s = await S(); if (k === k1[0]) await U.shot('2deleted'); U.ok(s.n <= 4 && s.area >= s1.area && s.door === s0.door, k + ' deleted: the wall is straight, the door where it was: ' + JSON.stringify(s)); await U.key('Meta+z', 1100); U.ok((await S()).n === 8, 'Undo brings the notch back'); }
  // one step of Undo each, and Redo
  await U.key('Meta+Shift+z', 1100); U.ok((await S()).n <= 4, 'Redo'); await U.key('Meta+z', 900); await U.key('Meta+z', 900);
  // a notch of a plain click
  U.ok((await S()).n === s0.n, 'back to the start ' + JSON.stringify(await S())); m = (await dots()).find((d) => d.k.indexOf('mid:2') === 0); await U.at(m.x, m.y, 1200); const s2 = await S(), k2 = await steps(); await U.shot('3clicked');
  await del(k2[1]); const s3 = await S(); await U.shot('4deleted'); U.ok(s2.n === 8 && s3.n <= 4 && s3.door === s0.door, 'the notch of a click goes too: ' + JSON.stringify([s2, s3]));
  await U.key('Escape', 900); await U.shot('5rest');
});
