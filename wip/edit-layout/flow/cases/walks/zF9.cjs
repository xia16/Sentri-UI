// round 42, F9: a dot of the pen never lies on what stands at its wall. Each drinker is clicked where it is drawn
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const P = require(process.env.FLOW + '/tools/pened.cjs');
walk('zF9', async (U) => {
  // the middle of every drinker, feeder and gate as it is drawn, and of every dot, on the screen
  const see = () => U.peek(() => { const f = window.__flow, ed = f.FL.ed, V = f.T.Vector3, r = f.renderer.domElement.getBoundingClientRect(), out = { parts: [], dots: [] }; ed.parts.forEach((p, i) => { if (!/drinker|feeder|gate/.test(p.kind)) return; const o = f.flEdObj(i); if (!o) return; (p.kind === 'drinker' ? o.children.filter((k) => !k.isMesh) : [o]).forEach((u) => { let b = new f.T.Box3().setFromObject(u); if (p.kind === 'drinker') { let y = 1e9; u.traverse((m) => { if (!m.isMesh) return; const v = new f.T.Box3().setFromObject(m); if (v.max.y < y) { y = v.max.y; b = v; } }); } /* (its lowest piece, which is what one clicks) */ const q = f.flS(b.getCenter(new V())); out.parts.push({ k: p.kind, i: i, x: q.x + r.left, y: q.y + r.top }); }); }); document.querySelectorAll('[data-edpull]').forEach((e) => { const b = e.getBoundingClientRect(); out.dots.push({ id: e.getAttribute('data-edpull'), x: b.left + b.width / 2, y: b.top + b.height / 2 }); }); return out; });
  const fr = async (p) => { const b = await (await U.A.frameElement()).boundingBox(), w = await U.peek(() => innerWidth), k = b.width / w; return { x: b.x + p.x * k, y: b.y + p.y * k }; };
  const pen = async (n) => {
    const s = await see(); await U.shot(n); const near = []; s.dots.forEach((d) => s.parts.forEach((p) => { const m = Math.hypot(d.x - p.x, d.y - p.y); if (m < 22) near.push(d.id + ' ' + p.k + ' ' + Math.round(m) + ' px'); }));
    U.say(n, s.dots.map((d) => d.id).join(' '), s.parts.length + ' parts'); U.ok(s.dots.length === 4 && !near.length, n + ': no dot on a part ' + near.join(', '));
    for (const p of s.parts.filter((q) => q.k === 'drinker')) { const q = await fr(p); await U.at(q.x, q.y, 900); const got = await U.peek(() => { const e = window.__flow.FL.ed; return e.sel == null ? '' : e.parts[e.sel].kind; }); U.ok(/drinker|feeder/.test(got), n + ': a click on a drinker opens it, or the feeder over it: ' + got); if (got) await U.tap('[data-fl="ed:keep"]', 700); }
  };
  await P.open(U, 'Nursery 1'); await pen('nursery'); await U.tap('[data-fl="ed:leave"]', 1200);
  await U.press('Add pens', 900); await U.press('Custom pen', 1500); await P.start(U, 'floorfed'); await pen('floorfed'); await U.tap('[data-fl="ed:cancel"]', 1200);
  for (const id of ['group', 'gilt', 'straw', 'ltrough']) { if (!(await U.has('[data-fl^="np:pick:"]'))) { if (!(await U.has('[data-fl="np:open"]'))) await U.press('Add pens', 900); await U.press('Custom pen', 1500); } await P.start(U, id); await pen(id); await U.tap('[data-fl="ed:cancel"]', 1200); }
  U.ok(!U.errs.length, 'no page error ' + U.errs[0]);
});
