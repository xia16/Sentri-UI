// Round 9, merge agent: the places where the room, pen and farm agents' work meets, walked in the one screen.
// ROOT=<abs merged/one> OUT=<shots dir> [DAY=1] node tools/r9_merge_probe.cjs
//   M3  a real doorway (fr1 and fr2 wall to wall, a door through the touching wall): the room agent's door card shows the
//       farm agent's 'Leads to' - the room across and Outside, nothing else; Outside unlinks both sides; the room links again
//   the doorway's Delete door takes both sides out (farm engine), Undo brings both back
//   M2  a lane added to fr1 grows it into fr2 (room agent's push): the doorway record still matches what faces it
//   M4  a wall height set on a pen type reaches the room view's pen model (cache key)
const O = require('./one.cjs');
(async () => {
  const tag = 'merge' + (process.env.DAY ? 'D' : 'N');
  const S = await O.open(tag); const { page, shot, errs, app, close } = S;
  const A = app();
  const fails = []; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails.push(m); };
  const F = (fn, a) => A.evaluate(fn, a);
  const wait = (ms) => page.waitForTimeout(ms);
  const clickT = async (t) => { await A.getByText(t, { exact: true }).first().click({ timeout: 6000 }); await wait(1200); };
  const panel = () => F(() => { const p = document.querySelector('[data-flow] [data-panel]'); return p ? p.innerText.replace(/\s+/g, ' ').trim() : ''; });
  const tap = async (sel, w) => { await F((s) => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'nearest' }); }, sel); const b = await A.locator(sel).first().boundingBox({ timeout: 4000 }).catch(() => null); if (!b) { ok(false, 'missing ' + sel); return false; } await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await wait(w || 900); return true; };
  const dto = (src) => F((src) => { const r = new RegExp(src); const e = [...document.querySelectorAll('[data-fl^="dto:"]')].find((b) => r.test(b.textContent)); return e ? { k: e.getAttribute('data-fl'), on: e.getAttribute('aria-pressed') } : null; }, src);
  const dtoAll = () => F(() => [...document.querySelectorAll('[data-fl^="dto:"]')].map((b) => b.textContent.trim()));
  const to = (rid, k) => F((a) => JSON.stringify(window.__flow.flDoorTo(a[0], a[1])), [rid, k]);
  const nDoors = () => F(() => ['fr1', 'fr2'].map((id) => window.__flow.roomById(id).doors.length).join(','));
  const ui = () => F(() => { const u = window.__flow.ui(); return u.view + ' ' + (u.roomId || '-'); });

  await clickT('Farm view'); await wait(4500);
  await clickT('Edit layout'); await wait(2500);
  // ----- fr2 wall to wall on fr1's right, a door through the touching wall -----
  const wall = await F(() => {
    const f = window.__flow, r1 = f.roomById('fr1'), g1 = f.E.roomGeom(r1, f.tmap());
    f.say('Probe: rooms wall to wall', 'probe:side'); f.op({ op: 'move_room', room: 'fr2', at: { x: r1.at.x + g1.fw, z: r1.at.z }, exact: true }); f.sync();
    for (const w of ['right', 'left', 'back', 'front']) { const r = f.E.applyOps(f.M(), [{ op: 'add_door', room: 'fr1', wall: w }]); const q = r.doc.rooms.find((x) => x.id === 'fr2'); if (!r.problems.length && q.doors && q.doors.length > 1) return w; }
    return '';
  });
  ok(!!wall, 'fr1 and fr2 stand wall to wall (door wall ' + wall + ')');
  await F((w) => { const f = window.__flow; f.say('Probe: a door', 'probe:door'); f.op({ op: 'add_door', room: 'fr1', wall: w }); f.sync(); }, wall); await wait(1200);
  const kk = await F(() => window.__flow.roomById('fr2').doors.findIndex((x) => !x.main));
  ok(kk > 0 && /Farrowing Room 1/.test(await to('fr2', kk)) && /Farrowing Room 2/.test(await to('fr1', 1)), 'a doorway: each side leads into the other room');
  await shot('00_farm_doorway');
  // ----- into fr1, the door card -----
  await F(() => window.__flow.goRoom('fr1')); await wait(2800);
  console.log('in', await ui());
  await F(() => window.__flow.flPick({ k: 'door', i: 1 })); await wait(1200);
  let c = await panel(); console.log('card:', c);
  const all = await dtoAll(); console.log('choices:', JSON.stringify(all));
  ok(/Leads to/.test(c) && all.length === 2 && all.some((t) => /Farrowing Room 2|Room 2/.test(t)) && all.some((t) => /Outside/.test(t)), 'M3: the door card offers the room across and Outside, nothing else');
  let rOpt = await dto('Room 2'), oOpt = await dto('Outside');
  ok(rOpt && rOpt.on === 'true' && oOpt && oOpt.on === 'false', 'M3: the room across is the one chosen ' + JSON.stringify([rOpt, oOpt]));
  await shot('01_doorway_card');
  if (oOpt) await tap('[data-fl="' + oOpt.k + '"]', 1100);
  ok(/"kind":"out"/.test(await to('fr1', 1)) && !/"kind":"room"/.test(await to('fr2', kk)), 'M3: Outside: this side leads out, the other side is unlinked ' + await to('fr1', 1) + ' ' + await to('fr2', kk));
  oOpt = await dto('Outside'); ok(oOpt && oOpt.on === 'true', 'M3: the card shows Outside chosen');
  await shot('02_outside');
  rOpt = await dto('Room 2'); if (rOpt) await tap('[data-fl="' + rOpt.k + '"]', 1100);
  ok(/Room 2/.test(await to('fr1', 1)) && /Room 1/.test(await to('fr2', kk)), 'M3: the room again: both sides linked');
  // ----- Delete door on the doorway: both sides go; Undo -----
  const n0 = await nDoors();
  await tap('[data-fl="ddel"]', 1300);
  const n1 = await nDoors();
  ok(n0 === '2,2' && n1 === '1,1', 'Delete door on a doorway takes both sides out: ' + n0 + ' -> ' + n1);
  await shot('03_doorway_deleted');
  await F(() => window.__flow.undoStep()); await wait(1000);
  ok((await nDoors()) === '2,2' && /Room 2/.test(await to('fr1', 1)), 'Undo: both sides and the link back (' + await nDoors() + ')');
  // ----- M2: a lane added to fr1 grows it into fr2 -----
  const before = await F(() => JSON.stringify(window.__flow.roomById('fr2').at));
  const res = await F(() => { const f = window.__flow, g = f.flGeom(), last = g.lanes[g.lanes.length - 1].name; const out = []; for (const side of ['right', 'left']) { const r = f.flop({ op: 'place_lane', room: 'fr1', beside: last, side: side }, 'Probe: lane'); out.push(side + ': ' + (r.problems.length ? 'refused ' + r.problems[0] : r.changes.join('; '))); if (!r.problems.length) break; } return out.join(' | '); });
  await wait(1600);
  const after = await F(() => JSON.stringify(window.__flow.roomById('fr2').at));
  console.log('lane:', res, '| fr2', before, '->', after);
  const L = JSON.parse(await F(() => { const f = window.__flow, E = f.E, M = f.M(), d1 = f.roomById('fr1').doors[1]; const across = E.doorOptions(M, 'fr1', 1).filter((o) => o.kind === 'room').map((o) => o.id); return JSON.stringify({ to: d1 && d1.to, across: across, n: f.roomById('fr2').doors.length }); }));
  console.log('after the lane:', JSON.stringify(L));
  ok(!L.to || L.to.kind !== 'room' || L.across.indexOf(L.to.id || L.to.room) >= 0, 'M2: the doorway record matches what faces it after fr1 grew');
  await shot('04_lane_grown');
  await F(() => window.__flow.undoStep()); await wait(1000);
  ok((await F(() => JSON.stringify(window.__flow.roomById('fr2').at))) === before && /Room 2/.test(await to('fr1', 1)), 'Undo the lane: fr2 back, the doorway linked');
  // ----- M4: a wall height on a pen type reaches the room view's model -----
  const topOf = () => F(() => { const f = window.__flow, T = f.T, rm = f.flRm(), p = rm.pens.find((q) => q.t && q.shape == null); const tp = f.flDtTemplate(p); if (!tp) return null; let y = -1e9; const bb = new T.Box3(); tp.parts.forEach((q) => { if (!q.geo.boundingBox) q.geo.computeBoundingBox(); q.ms.forEach((m) => { bb.copy(q.geo.boundingBox).applyMatrix4(m); y = Math.max(y, bb.max.y); }); }); return { t: p.t, top: Math.round(y * 100) }; });
  await F(() => { const f = window.__flow, qr = f.M().rooms.find((x) => x.name === 'Quarantine 1') || f.M().rooms.find((x) => x.id !== 'fr1' && x.id !== 'fr2'); f.goRoom(qr.id); }); await wait(2800);
  console.log('in', await ui());
  const t0 = await topOf();
  const wh = await F((tid) => { const f = window.__flow, t = f.M().types.find((x) => x.id === tid); const w0 = t.wallH || 0; const r = f.flop({ op: 'set_pen_type', type: tid, wallH: Math.min(250, (w0 || 110) + 50) }, 'Probe: wall height'); return { w0: w0, w1: t.wallH, p: r.problems }; }, t0 && t0.t); await wait(2200);
  const t1 = await topOf();
  await shot('05_wall_higher');
  await F(() => window.__flow.undoStep()); await wait(2000);
  const t2 = await topOf();
  console.log('type', JSON.stringify(wh), 'model top cm', t0 && t0.top, '->', t1 && t1.top, '-> undo', t2 && t2.top);
  ok(t0 && t1 && t2 && t1.top > t0.top + 20 && t2.top === t0.top, 'M4: the room view\'s pen model follows the wall height and Undo');
  // ----- Done -----
  await tap('[data-fl="done"]', 2500);
  console.log('after Done:', await ui());
  console.log('fails', fails.length, fails.join(' | '));
  console.log('errors', errs.length, errs.slice(0, 4).join(' | ')); await close();
})();
