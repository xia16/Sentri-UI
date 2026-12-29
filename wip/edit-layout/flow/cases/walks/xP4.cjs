// xP4.cjs (P4): a feeding station whose way out is straight on has its feeder on the other side after Swap left and right; another way out after that is an ordinary one
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const P = require(process.env.FLOW + '/tools/pened.cjs');
walk('xP4', async (U) => {
  const box = async () => { const e = await P.ed(U), i = e.parts.findIndex((p) => p.k === 'feeder'); return { b: (await P.drawn(U))[i].box, o: e.parts[i].opt }; }, st = async () => JSON.stringify((await P.ed(U)).parts);
  await U.farm(); await U.edit(); await U.tag('Gestation 1', 'room', 2200); await U.tag('A', 'lane', 1200); await U.press('Add pens', 900); await U.press('Custom pen', 1500); await P.start(U, 'esf');
  const part = async () => { const e = await P.ed(U); await U.tap('[data-fl="ed:part:' + e.parts.findIndex((p) => p.k === 'feeder') + '"]', 900); }; await part(); await U.tap('[data-fl="ed:exit:ahead"]', 900); const a = await box(), s0 = await st(); await U.key('Escape', 600); await U.shot('before');
  await U.tap('[data-fl="ed:mirror"]', 900); const b = await box(); await U.shot('after'); U.ok(Math.abs(a.b[0] + b.b[2]) <= 2 && Math.abs(a.b[2] + b.b[0]) <= 2, 'straight on, swapped: ' + JSON.stringify(a.b) + ' > ' + JSON.stringify(b.b));
  const f = async () => U.peek(() => { const f = window.__flow, e = f.FL.ed, o = f.flEdObj(e.parts.findIndex((p) => p.kind === 'feeder')), g = f.flE.group.position; let c = null; o.traverse((m) => { if (m.isMesh && m.material === f.kit2.M.esf && !c) { c = new f.T.Vector3(); m.getWorldPosition(c); } }); const p = e.parts.find((q) => q.kind === 'feeder').opt; return Math.round((c.x - g.x) * 100 - p.x); });
  const fb = await f(); await U.tap('[data-fl="ed:mirror"]', 900); const fa = await f(); U.ok(Math.abs(fa) > 30 && Math.abs(fa + fb) <= 2, 'the feeder beside her: ' + fa + ' cm from the middle of the way, swapped ' + fb); U.ok((await st()) === s0, 'swapped twice it is as it was');
  await U.tap('[data-fl="ed:mirror"]', 900); await part(); await U.tap('[data-fl="ed:exit:left"]', 900); await U.shot('left'); U.ok(!(await box()).o.rev && !(await box()).o.exit, 'Left after that is the ordinary left: ' + JSON.stringify((await box()).o));
});
