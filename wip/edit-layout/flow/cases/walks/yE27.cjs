// E27: a pen that is a group of its own can be made a space from its card (behind Change), as one picked out of a group can
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const st = () => { const f = window.__flow, r = f.flRoom(), D = f.Dv().room[r.id], g = f.flGeom(); return { sp: (D.spaces || []).map((s) => [s.name, Math.round(s.u), Math.round(s.v), Math.round(s.su), Math.round(s.sv)]), pens: D.pens.filter((p) => p.shape == null).length, runs: g.lanes.map((l) => l.runs.map((q) => (q.space ? 'space' : q.n)).join('+')).join(' ; '), size: Math.round(f.flSize().W) + 'x' + Math.round(f.flSize().L) }; };
walk('yE27', async (U) => {
  await U.farm(); await U.edit(); await U.tag('Gestation 3', 'room', 2000); const a = await U.peek(st); U.say(a);
  const q = await U.peek(() => { const f = window.__flow, D = f.Dv().room[f.flRoom().id], g = f.flGeom(); for (const l of g.lanes) for (let k = 0; k < l.runs.length; k++) if (l.runs[k].n === 1 && !l.runs[k].space) { const p = D.pens.find((x) => x.lane === l.i && x.run === k); return [p.u, p.v, p.su, p.sv, p.code]; } return null; });
  const p = await U.pt(q[0] - q[2] * 0.3, q[1] - q[3] * 0.25); await U.at(p.x, p.y, 1200); await U.tap('[data-fl^="swap"]', 1000); await U.shot('card'); const b = U.A.locator('[data-fl^="onestore"]');
  U.ok(await b.count() === 1, 'the card of pen ' + q[4] + ' offers a space behind Change'); if (!(await b.count())) return;
  await U.tap('[data-fl^="onestore"]', 1200); let o = await U.peek(st); U.say(o, q); U.ok(o.sp.length === a.sp.length + 1 && o.pens === a.pens - 1 && o.sp.some((s) => Math.abs(s[1] - q[0]) < 3 && Math.abs(s[2] - q[1]) < 3 && Math.abs(s[3] - q[2]) < 20), 'the space stands where the pen stood, as large as it was'); U.ok(o.size === a.size, 'the room is as before'); await U.shot('space');
  await U.type('Feed'); await U.key('Enter', 700); o = await U.peek(st); U.ok(o.sp.some((s) => s[0] === 'Feed'), 'its name can be typed at once'); await U.tap('[data-fl="undo"]', 800); await U.tap('[data-fl="undo"]', 800); o = await U.peek(st); U.ok(JSON.stringify(o) === JSON.stringify(a), 'Undo: as before');
  // a group of several has no such button, one pen out of it has
  for (let i = 0; i < 4 && (await U.peek(() => window.__flow.ui().view)) === 'room'; i++) await U.key('Escape', 700);
  await U.tag('Gestation 1', 'room', 2200);
  const m = await U.peek(() => { const f = window.__flow, D = f.Dv().room[f.flRoom().id], g = f.flGeom(); for (const l of g.lanes) for (let k = 0; k < l.runs.length; k++) if (l.runs[k].n > 3 && f.flStep(l.runs[k].type) === 1) { const p = D.pens.filter((x) => x.lane === l.i && x.run === k)[2]; return [p.u, p.v]; } return null; });
  U.ok(!!m, 'a group of several to try'); if (m) { const w = await U.pt(m[0], m[1]); await U.at(w.x, w.y, 1000); await U.tap('[data-fl^="swap"]', 1000); U.ok(await b.count() === 0, 'a group of several: no'); await U.key('Escape', 800); await U.at(w.x, w.y, 1000); await U.tap('[data-fl^="swap"]', 1000); U.ok(await b.count() === 1, 'one pen out of it: yes'); await U.shot('one'); }
});
