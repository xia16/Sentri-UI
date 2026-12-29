// C31: every walkway of the room has a dot that makes it wider and narrower, those before and behind a lane across too, in 3D and in Plan
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), K = require(process.env.FLOW + '/tools/lanes3_lib.cjs');
walk('uC31', async (U) => {
  const at = async (n) => { const w = await U.peek((n) => { const f = window.__flow, w = f.flWalkList(f.flGeom()).find((w) => w.name === n); return w && { q: w.q, cm: w.cm }; }, n); return w && Object.assign(w, { p: await U.pt(w.q[0] + (w.q[1] - w.q[0]) * 0.4, (w.q[2] + w.q[3]) / 2) }); };
  const cm = async (n) => { const w = await at(n); return w ? w.cm : null; };
  const way = () => U.peek(() => { const f = window.__flow, s = f.flScale(f.flRm(), 300, 600); return { x: s.vx, y: s.vy }; });
  await U.farm(); await U.edit(); await U.tag('Sick room', 'room');
  for (const m of ['Plan', '3D']) {
    await U.press(m, 1500);
    // (15 cm between two rows of pens is too thin to click in 3D: it is made a metre first)
    if (m === '3D') { await U.press('Plan', 1500); await K.held(U, (await at('Between lane C and the lanes')).p, 150, 1200); await K.set(U, 'ww', '1'); await U.key('Escape', 500); await U.press('3D', 1500); }
    for (const n of ['Between lane C and the back wall', 'Between lane C and the lanes']) {
      const w = await at(n); await K.held(U, w.p, 150, 1200); U.say(m, n, w.cm, '|', await U.panel(), '|', await K.line(U));
      const d = (await K.dots(U, '[data-pull="walk"]'))[0]; U.ok(!!d, m + ': ' + n + ' has a dot'); await U.shot(m + '_' + n.replace(/ /g, '_')); if (!d) { await U.key('Escape', 500); continue; }
      const v = await way(); await U.drag(d, { x: d.x + v.x, y: d.y + v.y }, { ms: 1300 }); const c = await cm(n); U.ok(c >= w.cm + 60 && c <= w.cm + 140, m + ': pulled a metre away it is about a metre wider: ' + w.cm + ' > ' + c); await U.shot(m + '_pulled_' + n.replace(/ /g, '_'));
      const e = (await K.dots(U, '[data-pull="walk"]'))[0], v2 = await way(); if (e) await U.drag(e, { x: e.x - v2.x * 0.5, y: e.y - v2.y * 0.5 }, { ms: 1300 }); const c2 = await cm(n); U.ok(e && c2 < c - 25, m + ': pulled back it is narrower: ' + c2);
      await U.key('Meta+z', 1000); await U.key('Meta+z', 1200); U.ok((await cm(n)) === w.cm, m + ': two times Undo, it is as it was: ' + (await cm(n))); await U.key('Escape', 700);
    }
  }
});
