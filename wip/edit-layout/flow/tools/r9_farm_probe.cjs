// Round 9, farm agent probe (one screen): D8 no Pen types in the flow; E1 paths (Add path, draw, pick, width, reshape, move,
// delete, undo, Esc, Enter, Suggest paths, zone and section levels); E2 rooms in sequence (hold to lift, snap wall to wall,
// a doorway through touching walls, its two linked sides, flDoorTo / flDoorSetTo, undo, moving apart unlinks).
// ROOT=<abs one> OUT=<shots dir> [DAY=1] node tools/r9_farm_probe.cjs
const O = require('./one.cjs');
(async () => {
  const tag = 'probe' + (process.env.DAY ? 'D' : 'N');
  const S = await O.open(tag); const { page, shot, errs, app, close } = S;
  const A = app();
  const fails = [];
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails.push(m); };
  const F = (fn, a) => A.evaluate(fn, a);
  const clickT = async (t) => { await A.getByText(t, { exact: true }).first().click({ timeout: 5000 }); await page.waitForTimeout(1200); };
  const bar = () => F(() => [...document.querySelectorAll('button')].filter((b) => { const r = b.getBoundingClientRect(); return r.top > 60 && r.top < 130 && b.offsetParent; }).map((b) => b.textContent.trim() || b.getAttribute('aria-label')).join(' | '));
  const barBtn = (re) => F((src) => { const r = new RegExp(src); const e = [...document.querySelectorAll('button')].find((b) => { const q = b.getBoundingClientRect(); return q.top > 60 && q.top < 130 && b.offsetParent && r.test((b.textContent.trim() || b.getAttribute('aria-label') || '')); }); if (!e) return null; const q = e.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2, w: q.width, h: q.height }; }, re.source);
  const clickBar = async (re, w) => { const b = await barBtn(re); if (!b) { ok(false, 'bar button ' + re.source); return false; } await page.mouse.click(b.x, b.y); await page.waitForTimeout(w || 900); return true; };
  const st = () => F(() => { const f = window.__flow, P = f.M().paths || [], u = f.ui(); return { n: P.length, auto: P.filter((p) => p.auto).length, sel: f.pathSel || '', draw: f.pathDraw ? f.pathDraw.pts.length : null, view: u.view, zone: u.zoneId || '', sec: u.secId || '', card: ((document.querySelector('[data-pcard]') || {}).innerText || '').replace(/\s+/g, ' ').trim() }; });
  const scr = (x, z) => F((a) => window.__flow.pathScr(a[0], a[1]), [x, z]);
  const lab = (re, kind) => F((a) => { const L = [...window.__flow.labels.values()].find((x) => (!a[1] || x.kind === a[1]) && new RegExp(a[0]).test(x.el.textContent || '')); if (!L) return null; const b = L.el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, k: L.kind }; }, [re, kind || '']);
  // visible text under 11 px, and anything of ours under 44 px that is pressed
  const small = () => F(() => { const out = []; document.querySelectorAll('[data-paths] *, button').forEach((e) => { if (!e.offsetParent && e.tagName !== 'svg') return; const r = e.getBoundingClientRect(); if (!r.width || !r.height) return; const t = [...e.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).map((n) => n.textContent.trim()).join(' '); if (t && parseFloat(getComputedStyle(e).fontSize) < 11) out.push(t.slice(0, 30) + '@' + getComputedStyle(e).fontSize); }); document.querySelectorAll('[data-paths] [data-pa], [data-paths] [data-ph], [data-paths] [data-pm]').forEach((e) => { const r = e.getBoundingClientRect(); if (r.width && (r.width < 44 || r.height < 44)) out.push('target ' + (e.getAttribute('data-pa') || 'handle') + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); }); return out; });
  const checkSmall = async (where) => { const s = await small(); ok(!s.length, where + ': no text under 11 px, no target under 44 px ' + (s.length ? JSON.stringify(s.slice(0, 6)) : '')); };
  const mid = (id) => F((id) => { const f = window.__flow, p = (f.M().paths || []).find((q) => q.id === id) || f.M().paths[0], i = Math.floor((p.pts.length - 1) / 2), a = p.pts[i], b = p.pts[i + 1]; return f.pathScr((a[0] + b[0]) / 200, (a[1] + b[1]) / 200); }, id);
  const pathOf = (id) => F((id) => JSON.stringify(((window.__flow.M().paths || []).find((p) => p.id === id) || {}).pts || null), id);
  const at = (id) => F((id) => { const r = window.__flow.roomById(id); return r ? { x: r.at.x, z: r.at.z } : null; }, id);
  const roomScr = (id) => F((id) => { const f = window.__flow, r = f.roomById(id), b = f.fp(r); return f.pathScr((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2); }, id);

  await clickT('Farm view'); await page.waitForTimeout(4500);
  await clickT('Edit layout'); await page.waitForTimeout(2500);
  // ----- D8 and the bar -----
  let b = await bar(); console.log('farm bar:', b);
  ok(!/Pen types/.test(b), 'D8: the farm bar has no Pen types');
  ok(/Add path/.test(b) && !/(^|\| )(Move rooms|Paths)( \||$)/.test(b), 'E1: one Add path in the farm bar, no Move rooms or Paths');
  ok(!(await F(() => [...document.querySelectorAll('button,[role=button],[data-a]')].some((e) => e.offsetParent && /^Pen types$/.test(e.textContent.trim())))), 'D8: nothing on the farm level says Pen types');
  const pen = await barBtn(/^Edit farm name$|^Edit details$|^Edit/); ok(!!pen && pen.w >= 44 && pen.h >= 44, 'the name has a 44 px pencil ' + JSON.stringify(pen));
  await shot('01_farm'); await checkSmall('farm');
  // More: Suggest paths (and no Edit farm name: the pencil has it)
  await clickBar(/^More$/); await shot('02_more');
  const more = await F(() => (document.body.innerText.match(/Suggest paths|Edit farm name/g) || []).join(','));
  console.log('more:', more);
  ok(/Suggest paths/.test(more), 'More has Suggest paths');
  await clickT('Suggest paths'); await page.waitForTimeout(1500);
  let s = await st(); console.log('suggested', JSON.stringify(s)); ok(s.n > 0 && s.auto === s.n, 'suggested paths made');
  await shot('03_suggested');
  // ----- pick one: its card -----
  let p0 = await F(() => window.__flow.M().paths[0].id), m = await mid(p0);
  await page.mouse.click(m.x, m.y); await page.waitForTimeout(800);
  s = await st(); console.log('picked', JSON.stringify(s));
  ok(s.sel === p0 && /Path/.test(s.card) && /Suggested by Sentri/.test(s.card) && /Width/.test(s.card) && /Delete path/.test(s.card), 'a click picks a suggested path: its card');
  await shot('04_card_suggested'); await checkSmall('card');
  await F(() => document.querySelector('[data-pa="wmore"]').click()); await page.waitForTimeout(400); await F(() => document.querySelector('[data-pa="wmore"]').click()); await page.waitForTimeout(600);
  let w = await F((id) => window.__flow.M().paths.find((p) => p.id === id), p0); ok(w.w === 140 && !w.auto, 'Wider twice: 1.4 m, now the farmer\'s ' + JSON.stringify({ w: w.w, auto: w.auto }));
  await A.locator('[data-pa-in="w"]').fill('2'); await A.locator('[data-pa-in="w"]').press('Enter'); await page.waitForTimeout(700);
  w = await F((id) => window.__flow.M().paths.find((p) => p.id === id), p0); ok(w.w === 200, 'typed width 2 m: ' + w.w);
  await shot('05_card_wide');
  await F(() => document.querySelector('[data-pa="unsel"]').click()); await page.waitForTimeout(600);
  s = await st(); ok(!s.sel && !s.card, 'Back closes the card');
  // ----- Add path: draw from a door, two points, click the last again -----
  await clickBar(/^Add path$/);
  s = await st(); ok(s.draw === 0, 'Add path starts a drawing');
  const spots = await F(() => window.__flow.pathDoorSpots().filter((d) => d.rid === 'fr1' || d.rid === 'n1').map((d) => ({ rid: d.rid, x: d.x, z: d.z, sx: d.sx, sz: d.sz })));
  console.log('spots', JSON.stringify(spots));
  ok(spots.length > 0, 'door spots are shown while drawing');
  await shot('06_draw_spots'); await checkSmall('drawing');
  const sp = spots[0], d0 = await scr(sp.sx, sp.sz), d1 = await scr(sp.sx, sp.sz + 9), d2 = await scr(sp.sx - 14, sp.sz + 9);
  await page.mouse.click(d0.x, d0.y); await page.waitForTimeout(400);
  await page.mouse.move(d1.x, d1.y, { steps: 5 }); await page.mouse.click(d1.x, d1.y); await page.waitForTimeout(400);
  await page.mouse.move(d2.x + 30, d2.y + 10, { steps: 5 }); await page.waitForTimeout(400);
  s = await st(); ok(s.draw === 2, 'two points so far: ' + s.draw);
  b = await bar(); ok(/Finish path/.test(b), 'the bar says Finish path once two points are down');
  await shot('07_drawing');
  await page.mouse.click(d2.x, d2.y); await page.waitForTimeout(400);
  await page.mouse.click(d2.x, d2.y); await page.waitForTimeout(900);
  s = await st(); console.log('drawn', JSON.stringify(s));
  const nNew = s.n; ok(s.draw === null && !!s.sel && /Delete path/.test(s.card) && !/Suggested/.test(s.card), 'a click on the last point finishes: the new path is picked');
  const pid = s.sel; let pts0 = JSON.parse(await pathOf(pid));
  ok(Math.abs(pts0[0][0] / 100 - sp.x) < 0.05 && Math.abs(pts0[0][1] / 100 - sp.z) < 0.05, 'the first point landed on the door ' + JSON.stringify(pts0[0]));
  await shot('08_drawn');
  // ----- reshape: drag a point; insert one from a leg middle; move the whole path -----
  let h = await A.locator('[data-ph="1"]').boundingBox();
  ok(!!h, 'point handles are shown');
  if (h) { await page.mouse.move(h.x + 22, h.y + 22); await page.mouse.down(); await page.mouse.move(h.x + 60, h.y + 40, { steps: 6 }); await page.waitForTimeout(300); await shot('09_point_drag'); await page.mouse.up(); await page.waitForTimeout(700); }
  let pts1 = JSON.parse(await pathOf(pid)); ok(JSON.stringify(pts1[1]) !== JSON.stringify(pts0[1]) && JSON.stringify(pts1[0]) === JSON.stringify(pts0[0]), 'a point dragged: only it moved');
  h = await A.locator('[data-pm]').first().boundingBox();
  if (h) { await page.mouse.move(h.x + 22, h.y + 22); await page.mouse.down(); await page.mouse.move(h.x + 10, h.y + 70, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(700); }
  let pts2 = JSON.parse(await pathOf(pid)); ok(!!h && pts2.length === pts1.length + 1, 'a point added from a leg middle: ' + pts1.length + ' -> ' + pts2.length);
  m = await mid(pid);
  await page.mouse.move(m.x, m.y); await page.mouse.down(); await page.mouse.move(m.x + 50, m.y + 30, { steps: 8 }); await page.waitForTimeout(300); await shot('10_path_drag'); await page.mouse.up(); await page.waitForTimeout(700);
  let pts3 = JSON.parse(await pathOf(pid)); const dx = pts3[0][0] - pts2[0][0], dz = pts3[0][1] - pts2[0][1];
  ok((dx || dz) && pts3.every((q, i) => q[0] - pts2[i][0] === dx && q[1] - pts2[i][1] === dz), 'the path dragged: every point moved by the same ' + dx + ',' + dz);
  s = await st(); ok(s.sel === pid && s.view === 'farm' && !s.zone, 'still picked, still on the farm');
  await shot('11_moved'); await checkSmall('picked drawn path');
  // ----- Delete key, then undo -----
  await page.keyboard.press('Delete'); await page.waitForTimeout(800);
  s = await st(); ok(s.n === nNew - 1 && !s.sel, 'the Delete key deletes the picked path');
  await shot('12_deleted');
  await F(() => window.__flow.undoStep()); await page.waitForTimeout(900);
  s = await st(); ok(s.n === nNew && JSON.stringify(JSON.parse(await pathOf(pid))) === JSON.stringify(pts3), 'Undo brings it back as it was');
  // ----- Esc cancels; Enter finishes; Backspace takes the last point off -----
  await clickBar(/^Add path$/);
  const e0 = await scr(sp.sx - 20, sp.sz + 14), e1 = await scr(sp.sx - 26, sp.sz + 14), e2 = await scr(sp.sx - 26, sp.sz + 20);
  await page.mouse.click(e0.x, e0.y); await page.waitForTimeout(300);
  await page.keyboard.press('Escape'); await page.waitForTimeout(500);
  s = await st(); ok(s.draw === null && s.n === nNew, 'Esc cancels a drawing');
  await clickBar(/^Add path$/);
  for (const q of [e0, e1, e2]) { await page.mouse.move(q.x, q.y, { steps: 3 }); await page.mouse.click(q.x, q.y); await page.waitForTimeout(300); }
  await page.keyboard.press('Backspace'); await page.waitForTimeout(300);
  s = await st(); ok(s.draw === 2, 'Backspace takes the last point off');
  await page.keyboard.press('Enter'); await page.waitForTimeout(800);
  s = await st(); ok(s.draw === null && s.n === nNew + 1, 'Enter finishes');
  // a click on empty ground lets go of the picked path, and stays on the farm
  const eg = await scr(sp.sx - 40, sp.sz + 40); await page.mouse.click(eg.x, eg.y); await page.waitForTimeout(800);
  s = await st(); ok(!s.sel && s.view === 'farm', 'a click on the ground lets go of the path');
  await F(() => window.__flow.undoStep()); await page.waitForTimeout(700);
  // ----- E2: rooms in sequence -----
  const fr2 = await at('fr2'); let rs = await roomScr('fr2');
  // a quick drag pans: the room stays, it says once how to move a room
  await page.mouse.move(rs.x, rs.y); await page.mouse.down(); await page.mouse.move(rs.x + 40, rs.y + 10, { steps: 3 }); await page.mouse.move(rs.x + 120, rs.y + 20, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(700);
  let toast = await F(() => { const t = window.__flow.ui().toast; return t ? t.text : ''; });
  ok(JSON.stringify(await at('fr2')) === JSON.stringify(fr2) && /Press and hold/.test(toast), 'a quick drag on a room pans; it says press and hold (' + toast + ')');
  await shot('13_quick_drag');
  // press and hold fr2, drag it a little toward fr1: it snaps wall to wall
  rs = await roomScr('fr2');
  const fr1 = await at('fr1'), geo = await F(() => { const f = window.__flow, M = f.M(), tm = f.tmap(); return ['fr1', 'fr2'].map((id) => { const g = f.E.roomGeom(f.roomById(id), tm); return { fw: g.fw, fl: g.fl }; }); });
  const tgt = await F((a) => { const f = window.__flow, r1 = f.roomById('fr1'), b = f.fp(r1); return f.pathScr(b.x1 + a.fw / 200 + 0.7, (b.z0 + b.z1) / 2); }, geo[1]);
  await page.mouse.move(rs.x, rs.y); await page.mouse.down(); await page.waitForTimeout(500);
  await shot('14_held');
  const held = await F(() => !!window.__flow.flHeld);
  ok(held, 'press and hold lifts the room');
  await page.mouse.move(rs.x + (tgt.x - rs.x) * 0.5, rs.y + (tgt.y - rs.y) * 0.5, { steps: 6 }); await page.mouse.move(tgt.x, tgt.y, { steps: 6 }); await page.waitForTimeout(500);
  await shot('15_snapping');
  const snap = await F(() => JSON.stringify(window.__flow.flSnap));
  await page.mouse.up(); await page.waitForTimeout(1200);
  let a2 = await at('fr2'); console.log('snap', snap, 'fr1', JSON.stringify(fr1), 'fr2', JSON.stringify(fr2), '->', JSON.stringify(a2));
  ok(a2.x === fr1.x + geo[0].fw || a2.x + geo[1].fw === fr1.x, 'the walls touch: fr2 at ' + a2.x + ' (fr1 ' + fr1.x + ' + ' + geo[0].fw + ')');
  ok(Math.abs(a2.z - fr1.z) < 2, 'their ends line up: ' + a2.z + ' vs ' + fr1.z);
  await shot('16_snapped');
  // a door through the touching wall: two linked sides
  const wall = await F(() => { const f = window.__flow; for (const w of ['right', 'left', 'back', 'front']) { const r = f.E.applyOps(f.M(), [{ op: 'add_door', room: 'fr1', wall: w }]); const q = r.doc.rooms.find((x) => x.id === 'fr2'); if (!r.problems.length && q.doors && q.doors.length > 1) return w; } return ''; });
  ok(!!wall, 'a wall of fr1 stands against fr2: ' + wall);
  if (wall) {
    await F((w) => { const f = window.__flow; f.say('Add a door', 'probe:door'); f.op({ op: 'add_door', room: 'fr1', wall: w }); f.sync(); }, wall); await page.waitForTimeout(1200);
    const t1 = await F(() => JSON.stringify(window.__flow.flDoorTo('fr1', 1))), k2 = await F(() => window.__flow.roomById('fr2').doors.findIndex((x) => !x.main)), t2 = await F((k) => JSON.stringify(window.__flow.flDoorTo('fr2', k)), k2);
    console.log('doorway', t1, t2);
    ok(/"kind":"room"/.test(t1) && /Farrowing Room 2/.test(t1) && /Farrowing Room 1/.test(t2), 'flDoorTo: each side leads into the other room');
    const opts = await F(() => JSON.stringify(window.__flow.flDoorOptions('fr1', 1).map((o) => o.kind)));
    ok(/room/.test(opts) && /out/.test(opts), 'flDoorOptions: the room across, the outside ' + opts);
    await shot('17_doorway');
    await F(() => window.__flow.flDoorSetTo('fr1', 1, { kind: 'out' })); await page.waitForTimeout(700);
    const t3 = await F(() => JSON.stringify(window.__flow.flDoorTo('fr1', 1))), t4 = await F((k) => JSON.stringify(window.__flow.flDoorTo('fr2', k)), k2);
    ok(/"kind":"out"/.test(t3) && /"kind":"out"/.test(t4) && /"auto":false/.test(t3), 'flDoorSetTo out: this side leads out, the other is unlinked ' + t3 + ' ' + t4);
    await F(() => window.__flow.undoStep()); await page.waitForTimeout(800);
    ok(/Farrowing Room 2/.test(await F(() => JSON.stringify(window.__flow.flDoorTo('fr1', 1)))), 'Undo links them again');
    // the main door of fr2 stays outside; the suggested paths skip the doorway
    ok(/"kind":"(out|path)"/.test(await F(() => JSON.stringify(window.__flow.flDoorTo('fr2', 0)))), 'fr2 main door still leads out (or onto a path)');
    // hold fr2 and take it away: the doorway is unlinked on both sides
    rs = await roomScr('fr2');
    await page.mouse.move(rs.x, rs.y); await page.mouse.down(); await page.waitForTimeout(500); await page.mouse.move(rs.x + 30, rs.y + 140, { steps: 8 }); await page.mouse.move(rs.x + 40, rs.y + 260, { steps: 8 }); await page.waitForTimeout(300); await page.mouse.up(); await page.waitForTimeout(1200);
    const t5 = await F(() => JSON.stringify(window.__flow.flDoorTo('fr1', 1)));
    ok(!/"kind":"room"/.test(t5), 'moved apart: no doorway any more ' + t5);
    await shot('18_apart');
    await F(() => { window.__flow.undoStep(); }); await page.waitForTimeout(700);
  }
  // a zone is moved the same way: press and hold its ground, drag
  const q0 = await at('q1'), zp = await F(() => { const f = window.__flow, r = f.rectOf('zone', 'z2'); return f.pathScr(r.x0 + 0.8, r.z1 - 0.8); });
  await page.mouse.move(zp.x, zp.y); await page.mouse.down(); await page.waitForTimeout(500); await page.mouse.move(zp.x - 30, zp.y + 20, { steps: 5 }); await page.mouse.move(zp.x - 70, zp.y + 40, { steps: 5 }); await page.mouse.up(); await page.waitForTimeout(1200);
  const q1 = await at('q1'); ok(q1 && (q1.x !== q0.x || q1.z !== q0.z), 'press and hold a zone, drag: it moves with its rooms ' + JSON.stringify([q0, q1]));
  await shot('18b_zone_moved');
  await F(() => window.__flow.undoStep()); await page.waitForTimeout(800);
  ok(JSON.stringify(await at('q1')) === JSON.stringify(q0), 'Undo puts the zone back');
  // ----- zone and section levels: Add path and the pencil there too; a path picked there -----
  let p = await lab('Production Zone 1', 'zone'); if (!p) p = await lab('Zone', 'zone');
  if (p) { await page.mouse.click(p.x, p.y); await page.waitForTimeout(2500); }
  s = await st(); b = await bar(); console.log('zone bar:', b, JSON.stringify({ zone: s.zone }));
  ok(!!s.zone && /Add path/.test(b) && !/(^|\| )(Pen types|Move rooms)( \||$)/.test(b), 'zone level: Add path, no Move rooms');
  await shot('19_zone'); await checkSmall('zone');
  p = await lab('^\\s*Farrowing\\s*$');
  if (p) { await page.mouse.click(p.x, p.y); await page.waitForTimeout(2500); }
  s = await st(); b = await bar(); console.log('section bar:', b, JSON.stringify({ sec: s.sec }));
  ok(!!s.sec && /Add path/.test(b), 'section level: Add path');
  const vis = await F(() => { const f = window.__flow; return (f.M().paths || []).map((q) => { const i = Math.floor((q.pts.length - 1) / 2), a = q.pts[i], c = q.pts[i + 1], sc = f.pathScr((a[0] + c[0]) / 200, (a[1] + c[1]) / 200); return { id: q.id, x: sc.x, y: sc.y }; }).filter((q) => q.x > 420 && q.x < f.W - 400 && q.y > 140 && q.y < f.H - 100)[0] || null; });
  if (vis) { await page.mouse.click(vis.x, vis.y); await page.waitForTimeout(800); s = await st(); ok(s.sel === vis.id && /Delete path/.test(s.card), 'a path picked at the section level'); await shot('20_section_card'); await checkSmall('section card'); await page.keyboard.press('Escape'); await page.waitForTimeout(500); s = await st(); ok(!s.sel && !!s.sec, 'Esc lets go of it, the level stays'); }
  else console.log('no path in view at the section level');
  await shot('21_section');
  // into a room: no path card, no handles
  p = await lab('^\\s*Room 3\\s*$', 'room');
  if (p) { await page.mouse.click(p.x, p.y); await page.waitForTimeout(2500); }
  s = await st(); ok(s.view === 'room' && !s.card && !(await F(() => document.querySelectorAll('[data-paths] [data-mk]').length)), 'in a room: no path card or handles');
  await shot('22_room');
  // Done: the paths stay on the map in View
  await F(() => { const e = document.querySelector('[data-fl="done"]'); if (e) e.click(); }); await page.waitForTimeout(2500);
  await clickT('Farm view').catch(() => {}); await page.waitForTimeout(1500);
  await shot('23_view');
  console.log('errors', errs.length, errs.slice(0, 4).join(' | '));
  console.log('fails', fails.length, fails.join(' | '));
  await close();
})();
