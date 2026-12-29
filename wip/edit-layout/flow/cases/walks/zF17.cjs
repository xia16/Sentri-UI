// F17, F15 and the lamp mark: Farm view, a click on the mark of the open camera closes it as its cross does; the letters and the lamp mark keep clear of marks and signs
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const room = async (U, id) => { const t = (await U.tags('room')).find((q) => q.room === id); if (!t) throw new Error('no name for ' + id); await U.at(t.x, t.y, 2400); };
const st = (U) => U.peek(() => { const O = window.__l3.ovS(); return { icam: !!window.__l3.ui().icam, panel: O.panel || '', dev: O.dev || '', box: !!document.querySelector('[data-camslot]') }; });
const over = (U, a, b) => U.peek(([a, b]) => { const f = window.__l3, u = f.ui(), v = [...f.labels.values()].filter((L) => L.vis && L.roomId === u.roomId), r = (L) => L.el.getBoundingClientRect(), out = []; v.filter((L) => a.includes(L.kind)).forEach((L) => v.filter((M) => M !== L && b.includes(M.kind)).forEach((M) => { const p = r(L), q = r(M); if (Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1) out.push(L.kind + ' ' + L.text + ' on ' + M.kind); })); return out; }, [a, b]);
walk('zF17', async (U) => {
  await U.farm(); await U.tag('Farrowing', 'sec'); await room(U, 'fr2');
  await U.press('Devices', 1500); await U.press('Camera 2', 2500); let c = (await U.tags('cam'))[0]; U.ok(!!c && (await st(U)).box, 'the camera is open, with its mark'); await U.shot('open');
  await U.at(c.x, c.y, 1500); let s = await st(U); U.ok(!s.icam && !s.box && s.panel === 'devices', 'a click on its mark goes back to the list: ' + JSON.stringify(s)); await U.shot('mark');
  await U.press('Heat lamps', 1800); await U.shot('lamps'); let o = await over(U, ['device'], ['flag', 'lane']); U.ok(!o.length, 'the lamp mark is clear of signs and letters ' + o);
  const m = (await U.tags('device'))[0]; if (m) { await U.at(m.x, m.y, 900); U.ok(await U.peek(() => !window.__l3.ui().sel), 'a click on the lamp mark changes nothing'); U.ok((await st(U)).dev !== '', 'and its card stays'); }
  await U.press('Plan', 1800); await U.shot('lampsPlan'); o = await over(U, ['device'], ['flag', 'lane']); U.ok(!o.length, 'in Plan as well ' + o); await U.press('3D', 1500);
  await U.key('Escape', 900); await U.key('Escape', 900); await U.press('Up one level', 1500); await U.press('Up one level', 1800);
  await U.tag('Gestation', 'sec'); await room(U, 'g1');
  for (const way of ['lane', 'list']) {
    if (way === 'lane') { await U.tag('A', 'lane', 1500); await U.press('Camera 1', 2800); } else { await U.press('Devices', 1500); await U.press('Camera 1', 2800); }
    await U.shot('letters_' + way); const l = (await U.tags('lane')).map((t) => t.text).sort().join(' '); U.ok(l === 'A B C D E', 'with camera 1 open from the ' + way + ' the letters are ' + l); o = await over(U, ['lane'], ['cam', 'flag', 'door']); U.ok(!o.length, 'and none lies on a mark ' + o);
    c = (await U.tags('cam'))[0]; await U.page.mouse.move(c.x, c.y); await U.page.mouse.down(); await U.wait(200); await U.page.mouse.up(); await U.wait(1500); s = await st(U); U.ok(!s.icam && !s.box, 'the mark closes it: ' + JSON.stringify(s)); await U.shot('closed_' + way); await U.key('Escape', 900); await U.key('Escape', 900); if (!(await U.tags('lane')).length) { await room(U, 'g1'); }
  }
});
