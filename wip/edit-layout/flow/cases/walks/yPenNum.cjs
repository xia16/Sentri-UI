// round 41, the pen editor reckons with what it draws: both sows of a twin crate, walls typed higher, and the numbers on the card
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const P = require(process.env.FLOW + '/tools/pened.cjs');
walk('yPenNum', async (U) => {
  await U.farm(); await U.edit(); await U.tag('Nursery 2', 'room', 2200); await U.tag('A', 'lane', 1200); await U.press('Add pens', 900); await U.press('Custom pen', 1500);
  const out = async () => { for (let i = 0; i < 5 && (await P.ed(U)); i++) { if (await U.has('[data-fl="ed:lose"]')) await U.tap('[data-fl="ed:lose"]', 900); else if (await U.has('[data-fl="ed:drop"]')) await U.tap('[data-fl="ed:drop"]', 900); else await U.tap('[data-fl="ed:cancel"]', 900); } await U.press('Custom pen', 1500); };
  const set = async (parts, w, l) => { await U.peek((a) => { const f = window.__flow, e = f.FL.ed; e.parts = a.map((p, i) => Object.assign({ uid: 70 + i }, p)); e.sel = null; f.flEdAfter(true); }, parts); await U.wait(900); };
  const pick = async (i) => { await U.peek((k) => { const f = window.__flow, e = f.FL.ed; e.sel = k; f.flEdCardFor(null); f.flEdAfter(false); }, i); await U.wait(700); if (await U.has('[data-fl="ed:exact"]') && !(await U.has('[data-fl-in^="edp-"]'))) await U.tap('[data-fl="ed:exact"]', 700); };
  const rows = () => U.peek(() => { const o = {}; document.querySelectorAll('[data-fl-in^="edp-"]').forEach((e) => { o[e.getAttribute('data-fl-in').slice(4)] = +e.value; }); return o; });
  await P.start(U, 'custom'); const near = (a, b, t) => Math.abs(a - b) <= t;
  // a drinker that steps aside for a trough
  await set([{ kind: 'drinker', at: 'left', pos: 45, opt: { type: 'bowl', n: 1 } }, { kind: 'feeder', at: 'left', pos: 50, opt: { type: 'trough', n: 1 } }]); await pick(0); let r = await rows(), d = (await P.drawn(U))[0].box, e = await P.ed(U); U.say(r, d, (await P.drawn(U))[1].box);
  U.ok(near(r.pz, ((d[1] + d[3]) / 2 + e.l / 2) / 100, 0.03), 'beside the trough: ' + r.pz + ' m on the card, ' + ((d[1] + d[3]) / 2 + e.l / 2) / 100 + ' drawn'); await U.shot('aside');
  // three drop feeders
  await set([{ kind: 'feeder', at: 'left', pos: 80, opt: { type: 'drop', n: 3 } }]); await pick(0); r = await rows(); U.say(r); U.ok(r.pz == null, 'three drop feeders over the whole wall: no one place'); await U.shot('drop');
  // a two-sided liquid trough
  await set([{ kind: 'feeder', at: 'left', pos: 50, opt: { type: 'liquid', shared: true } }]); await pick(0); r = await rows(); d = (await P.drawn(U))[0].box; U.say(r, d); U.ok(near(r.w, d[2] - d[0], 1), 'two-sided trough: ' + r.w + ' cm on the card, ' + (d[2] - d[0]) + ' drawn'); await U.shot('two');
  await P.set(U, 'edp-w', 81); r = await rows(); d = (await P.drawn(U))[0].box; U.ok(r.w === 81 && near(d[2] - d[0], 81, 1), 'typed 81: ' + r.w + ', drawn ' + (d[2] - d[0])); await U.shot('two81');
  // a trough with nine places
  await set([{ kind: 'feeder', at: 'left', pos: 50, opt: { type: 'spaces', n: 3 } }]); await pick(0); r = await rows(); d = (await P.drawn(U))[0].box; U.ok(near(r.l, d[3] - d[1], 4), 'three places: ' + r.l + ' cm on the card, ' + (d[3] - d[1]) + ' drawn'); await U.shot('places');
  // the walls typed higher stop under a drinker over an inner wall
  await set([{ kind: 'drinker', at: 'left', pos: 50, opt: { type: 'bowl', h: 75 } }, { kind: 'wall', at: 'floor', opt: { w: 200, l: 5, x: -50, z: 0 } }]); await U.peek(() => { const f = window.__flow; f.FL.ed.wallH = 40; f.flEdAfter(true); }); await U.wait(600); if (!(await U.has('[data-fl-in="edwh"]'))) await U.tap('[data-fl="ed:exact"]', 700).catch(() => 0);
  U.ok(await U.has('[data-fl-in="edwh"]'), 'the height of the walls can be typed'); await U.shot('low'); await P.set(U, 'edwh', 120); const h = await U.peek(() => window.__flow.FL.ed.wallH); e = await P.ed(U); U.say(h, e.msg); U.ok(h === 40 && /room for 0\.\d+ m/.test(e.msg), 'walls typed 120 high are refused, and how high they can be is said: ' + e.msg); await U.shot('high'); await P.set(U, 'edwh', 60); U.ok(await U.peek(() => window.__flow.FL.ed.wallH) === 60, 'typed 60: 60');
  await U.tap('[data-fl="ed:undo"]', 700); U.ok(await U.peek(() => window.__flow.FL.ed.wallH) === 40, 'Undo: 40 again'); await U.tap('[data-fl="ed:redo"]', 700); U.ok(await U.peek(() => window.__flow.FL.ed.wallH) === 60, 'Redo: 60 again');
  // both sows of the twin crate
  await out(); await P.start(U, 'twin'); const n = await U.peek(() => { const f = window.__flow, e = f.FL.ed; return f.flEdLines({ base: e.base, w: e.w, l: e.l, parts: e.parts }).slice(0, 2).map((l) => l.filter((u) => u.q[0][0] > 60).length); }); U.say(n); U.ok(n[0] > 0 && n[1] > 0, 'the second sow\'s trough and nipple are reckoned with'); await U.shot('twin');
  const on = async (x) => { await U.peek(() => { const f = window.__flow; f.FL.ed.sel = null; f.flEdAfter(false); }); await U.wait(400); const t = await P.pt(U, x, 88, 0.45); await U.at(t.x, t.y, 900); return U.peek(() => { const q = window.__flow.FL.ed; return q.sel == null ? null : q.parts[q.sel].kind; }); }, k0 = await on(-105), k1 = await on(105); U.say(k0, k1); U.ok(k0 === 'feeder' && k1 === 'feeder', 'a click on either trough picks the feeder'); await U.shot('twin2');
});
