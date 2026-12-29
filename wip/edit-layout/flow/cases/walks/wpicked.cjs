// The card of the picked rooms opens over the map: the map makes room for it when a picked room or the name of a room lies under it, once the hand is still; letting go brings the old picture back. The note under a name stays beside the card. (round 45, 4b24 and 4b23)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), E = process.env;
walk('wpicked' + (E.VW || ''), async (U) => {
  const P = U.page, cam = () => U.peek(() => { const l = window.__l3 || window.__flow, c = l.tw ? l.tw.to : l.cam; return [c.tx, c.tz, c.dist, 30 * c.yaw]; }), same = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 0.5);
  const pick = async (n, ms) => { const t = (await U.tags('room')).find((x) => x.text === n); if (!t) { U.ok(false, 'the name ' + n + ' is on the map'); return; } await P.keyboard.down('Shift'); await U.at(t.x, t.y, 40); await P.keyboard.up('Shift'); await U.wait(ms == null ? 900 : ms); };
  // which rooms lie under the card, and how many are picked
  const st = () => U.peek(() => { const l = window.__l3 || window.__flow, m = l.labelsEl.parentNode, o = m.getBoundingClientRect(), k = o.width / m.offsetWidth || 1, e = m.querySelector('[data-zone="edcol"]'), b = e && e.getBoundingClientRect(), u = l.ui(), under = []; if (b) l.M().rooms.forEach((r) => { const f = l.fp(r); let n = 0; for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) { const p = l.pathScr(f.x0 + (f.x1 - f.x0) * i / 6, f.z0 + (f.z1 - f.z0) * j / 6); if (p.x > b.left && p.x < b.right && p.y > b.top && p.y < b.bottom) n++; } if (n) under.push(r.name); }); return { card: !!b, under: under, n: u.selIds.length }; });
  const note = () => U.peek(() => { const l = window.__l3 || window.__flow, i = [...l.labelsEl.querySelectorAll('i')].filter((x) => /rgb\(18, 24, 21\)/.test(getComputedStyle(x).backgroundColor) && x.textContent)[0]; if (!i) return null; const b = i.getBoundingClientRect(), hit = [0.03, 0.5, 0.97].map((k) => document.elementsFromPoint(b.left + b.width * k, b.top + b.height / 2).some((e) => e.closest('[data-zone="edcol"]'))); return { text: i.textContent, under: hit.some((x) => x) }; });
  await U.farm(); await U.edit();
  for (const v of ['Plan', '3D']) {
    await U.press(v, 1600); await U.press('Fit to the screen', 1200); await U.hover({ x: 230, y: 640 }, 200); const c0 = await cam();
    await pick(v === 'Plan' ? 'Nursery 1' : 'Quarantine 1'); let s = await st(); U.ok(s.card && s.n === 1 && !s.under.length, v + ', one room picked, nothing under the card: ' + s.under.join()); await U.shot(v + '1');
    for (const n of ['Gestation 1', 'Gestation 2', 'Room 1', 'Room 2']) await pick(n, 700); s = await st(); U.ok(s.n === 5 && !s.under.length, v + ', five rooms, one after the other: ' + s.n + ' ' + s.under.join());
    const q = (await U.tags('room')).find((x) => x.text === 'Room 4'); await U.hover(q, 900); const nt = await note(); U.ok(nt && !nt.under, v + ', the note of Room 4 is beside the card: ' + JSON.stringify(nt)); await U.shot(v + 'note');
    await U.key('Escape', 1200); s = await st(); U.ok(!s.card && same(c0, await cam()), v + ', let go: the picture of before');
    // quick, with Shift held: the map stands still under the hand
    const a = await U.tags('room'), t1 = a.find((x) => x.text === 'Nursery 2'), t2 = a.find((x) => x.text === 'Room 3'); await P.keyboard.down('Shift'); await U.at(t1.x, t1.y, 250); const c1 = await cam(); await U.at(t2.x, t2.y, 60); U.ok(same(c1, await cam()), v + ', the map stands still while the next one is picked'); await P.keyboard.up('Shift'); await U.wait(900); s = await st(); U.ok(s.n === 2 && !s.under.length, v + ', a quick second one is picked too: ' + s.n + ' ' + s.under.join()); await U.key('Escape', 1000);
  }
  U.ok(!U.errs.length, 'no errors');
}, { vw: +E.VW || 1440, vh: +E.VH || 900 });
