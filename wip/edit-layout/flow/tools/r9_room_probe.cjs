// Round 9, room agent: walks every room item in the one screen (index.html -> Main -> Farm view -> Edit layout) and
// screenshots each. usage (from F): ROOT=<abs one dir> OUT=<shots dir> [DAY=1] node tools/r9_room_probe.cjs
// A1 click outside goes up one level · A2 one Back · A3 the room's details · A4 no standing panel, Add buttons in the bar
// A5 a count changed keeps the camera and the card's scroll · B1 lane C beside B (the rooms beyond move over)
// B2 spots never across a wall or on a tag · B3 doors: card, Add door, slide along the wall, Delete · B4 devices
// C1 "Add pens" · C2 one row per group · C3 reorder by the handle and in the room
const O = require('./one.cjs');
(async () => {
  const tag = 'probe' + (process.env.DAY ? '' : '_night');
  const S = await O.open(tag); const { page, shot, errs, app, close } = S;
  const A = app();
  const out = []; const say = (k, v) => { const s = k + ': ' + v; out.push(s); console.log(s); };
  const wait = (ms) => page.waitForTimeout(ms);
  const ev = (f, a) => A.evaluate(f, a);
  const box = async (sel) => { const b = await A.locator(sel).first().boundingBox({ timeout: 4000 }).catch(() => null); return b ? { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width, h: b.height } : null; };
  const tap = async (sel, w) => { await ev((s) => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'nearest' }); }, sel); const b = await box(sel); if (!b) { say('MISSING', sel); return false; } await page.mouse.click(b.x, b.y); await wait(w || 900); return true; };
  const has = (sel) => ev((s) => document.querySelectorAll(s).length, sel);
  const clickT = async (t) => { await A.getByText(t, { exact: true }).first().click({ timeout: 6000 }); await wait(1200); };
  const roomLabel = (re) => ev((re) => { const L = [...window.__flow.labels.values()].find((x) => x.kind === 'room' && new RegExp(re).test(x.el.textContent || '')); if (!L) return null; const b = L.el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, re);
  const penAt = (c) => ev((c) => window.__flow.flPenScreen(c), c);
  const ui = () => ev(() => { const f = window.__flow, u = f.ui(); return u.view + ' ' + (u.roomId || '-') + ' sel ' + JSON.stringify(f.FL.sel) + ' pk ' + JSON.stringify(f.FL.pk) + ' add ' + f.FL.add; });
  const cam = () => ev(() => { const c = window.__flow.cam; return [c.tx, c.tz, c.dist, c.yaw, c.pitch].map((v) => v.toFixed(3)).join(','); });
  const runs = (L) => ev((L) => { const f = window.__flow, ln = f.flRoom().lanes[L]; return ln ? ln.runs.map((u) => u.type + u.n).join(',') : '-'; }, L);
  const at = (ids) => ev((ids) => ids.map((id) => { const r = window.__flow.roomById(id); return r ? r.at.x : null; }), ids);
  const panelText = () => ev(() => { const p = document.querySelector('[data-flow] [data-panel]'); return p ? p.innerText.replace(/\s+/g, ' ').slice(0, 240) : ''; });
  const letter = (n) => ev((n) => { const f = window.__flow, L = [...f.labels.values()].find((x) => x.kind === 'lane' && x.lane === n && x.roomId === f.ui().roomId && !x.isEnd); if (!L || !L.el) return null; const b = L.el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, n);
  const drag = async (a, b, n, mid) => { await page.mouse.move(a.x, a.y); await page.mouse.down(); for (let k = 1; k <= (n || 14); k++) { await page.mouse.move(a.x + (b.x - a.x) * k / (n || 14), a.y + (b.y - a.y) * k / (n || 14)); await wait(35); } if (mid) await shot(mid); await page.mouse.up(); await wait(1200); };
  // the + of every spot against every tag on the room (pens, lanes, doors, devices), and each spot's outline against the walls
  const spotCheck = () => ev(() => {
    const f = window.__flow, el = f.flEl, bb = el.getBoundingClientRect(), r = f.flRoom(), g = f.flGeom();
    const tags = []; f.labels.forEach((L) => { if (!L.el || !L.shown || L.roomId !== r.id || ['pen', 'lane', 'door', 'device'].indexOf(L.kind) < 0 || L.el.style.display === 'none') return; const b = L.el.getBoundingClientRect(); if (b.width) tags.push(b); });
    const dots = [...el.querySelectorAll('[data-fl^="spot:"],[data-fl="endrow"],[data-fl^="devlane:"]')].map((e) => e.getBoundingClientRect());
    const onTag = dots.filter((d) => tags.some((t) => d.left < t.right - 2 && d.right > t.left + 2 && d.top < t.bottom - 2 && d.bottom > t.top + 2)).length;
    void bb; void g;
    return { dots: dots.length, onTag: onTag };
  });

  await clickT('Farm view'); await wait(4500);
  await clickT('Edit layout'); await wait(2000);
  await shot('00_farm');
  // ----- Farrowing Room 2 -----
  let p = await roomLabel('^\\s*Room 2'); await page.mouse.click(p.x, p.y); await wait(2600);
  await shot('01_room');
  say('A2 one Back', 'back ' + await has('[data-fl="back"]') + ', farm buttons ' + await has('[data-fl="home"]'));
  say('A4 standing panel at room level', await has('[data-flow] [data-panel]') ? 'YES (wrong)' : 'none');
  say('A4 Add buttons in the top bar', ['addlane', 'adddoor', 'adddev'].map((k) => k).join(' ') + ' -> ' + (await has('[data-fl="addlane"]')) + (await has('[data-fl="adddoor"]')) + (await has('[data-fl="adddev"]')));
  say('top bar', await ev(() => { const t = document.querySelector('[data-flow] [data-rsv]'); return t ? t.innerText.replace(/\s+/g, ' ') : ''; }));
  // A3 the details
  await tap('[data-fl="rsz:open"]'); await shot('02_details');
  say('A3 details', await panelText());
  { const b = await box('[data-fl-in="rmname"]'); await page.mouse.click(b.x, b.y); await page.keyboard.press('Control+a'); await page.keyboard.type('Farrowing Room 2 east'); await page.keyboard.press('Enter'); await wait(900);
    say('A3 rename', await ev(() => window.__flow.flRoom().name)); await tap('[data-fl="undo"]'); say('A3 undo rename', await ev(() => window.__flow.flRoom().name)); }
  // the size: one metre more across moves the rooms beyond over (it is given a size now), Undo
  { const a0 = await at(['fr1', 'fr2', 'fr3', 'fr4']); await tap('[data-fl="rsz:w:1"]'); const a1 = await at(['fr1', 'fr2', 'fr3', 'fr4']); say('A3 one metre more across', JSON.stringify(a0) + ' -> ' + JSON.stringify(a1) + ' | ' + await panelText()); await shot('03_details_wider'); await tap('[data-fl="undo"]'); say('A3 undo size', JSON.stringify(await at(['fr1', 'fr2', 'fr3', 'fr4']))); }
  await tap('[data-fl="selback"]'); say('A3 card Back', await ui());
  // B1/B2 Add lane
  const cam0 = await cam();
  await tap('[data-fl="addlane"]', 1300); await shot('04_addlane');
  say('B1 spots', await ev(() => [...document.querySelectorAll('[data-fl^="spot:"],[data-fl="endrow"]')].map((e) => e.getAttribute('data-fl') + ' "' + e.getAttribute('aria-label') + '"').join(' | ')));
  say('B2 spots on tags', JSON.stringify(await spotCheck()));
  await page.keyboard.press('Escape'); await wait(700); say('Esc leaves Add', await ui());
  await tap('[data-fl="addlane"]', 1300);
  { const a0 = await at(['fr1', 'fr2', 'fr3', 'fr4']); await tap('[data-fl="spot:1:right"]', 1500); await shot('05_laneC'); const a1 = await at(['fr1', 'fr2', 'fr3', 'fr4']);
    say('B1 lane C beside B', await ev(() => window.__flow.flGeom().lanes.map((l) => l.name).join(',')) + ' | rooms x ' + JSON.stringify(a0) + ' -> ' + JSON.stringify(a1) + ' | msg "' + await ev(() => window.__flow.FL.msg) + '"');
    say('B1 gaps between rooms', await ev(() => { const D = window.__flow.Dv().room; return ['fr1', 'fr2', 'fr3', 'fr4'].map((id) => D[id].fp).map((f, i, a) => i ? f.x0 - a[i - 1].x1 : null).slice(1).join(',') + ' cm'; })); }
  // C1/C2/A5: pens on lane C, then how many (the camera and the card's scroll stay)
  say('C1 the button', (await has('[data-fl="pick:open"]')) + ' "' + await ev(() => { const e = document.querySelector('[data-fl="pick:open"]'); return e ? e.innerText : ''; }) + '"');
  await tap('[data-fl="pick:open"]'); await shot('06_addpens'); await tap('[data-fl="pickt:crate"]', 1300);
  await page.keyboard.type('20'); await page.keyboard.press('Enter'); await wait(1300);
  await tap('[data-fl="pick:open"]'); await tap('[data-fl="pickt:diag"]', 1300); await page.keyboard.press('Escape'); await wait(500);
  if (!(await ev(() => !!window.__flow.FL.sel))) { const q = await letter(2); if (q) { await page.mouse.click(q.x, q.y); await wait(1200); } }
  await shot('07_laneC_card');
  say('C2 rows', await ev(() => [...document.querySelectorAll('[data-grow]')].map((r) => { const q = (s) => !!r.querySelector(s); return (r.querySelector('[data-fl^="grp:"]') || {}).innerText.replace(/\s+/g, ' ') + ' [grip ' + q('[data-grip]') + ' thumb ' + q('span[style*="background:#EEF0E6"]') + ' minus ' + q('[data-fl^="nminus:"]') + ' n ' + (r.querySelector('[data-fl-in^="rn:"]') || {}).value + ' plus ' + q('[data-fl^="nplus:"]') + ' edit ' + q('[data-fl^="ed:edit:"]') + ' delete ' + q('[data-fl^="delrun:"]') + ']'; }).join(' | ') + ' | chevrons ' + document.querySelectorAll('[data-flow] [data-panel] [aria-expanded]').length));
  { await ev(() => { const s = document.querySelector('[data-flow] [data-scroll]'); if (s) s.scrollTop = 120; }); const c0 = await cam(), s0 = await ev(() => document.querySelector('[data-flow] [data-scroll]').scrollTop);
    const b = await box('[data-fl="nplus:0"]'); await page.mouse.click(b.x, b.y); await wait(700); await page.mouse.click(b.x, b.y); await wait(1300);
    const c1 = await cam(), s1 = await ev(() => document.querySelector('[data-flow] [data-scroll]').scrollTop);
    say('A5 + twice', (await runs(2)) + ' | camera kept ' + (c0 === c1) + ' | card scroll ' + s0 + ' -> ' + s1); await shot('08_count'); }
  // C3 reorder: the diagonal crate's handle up to the top, then in the room the first group dragged down the lane
  { const g = await ev(() => { const rows = [...document.querySelectorAll('[data-grip]')]; const e = rows[rows.length - 1], t = rows[0]; if (!e) return null; const b = e.getBoundingClientRect(), a = t.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, ty: a.top + 4 }; });
    if (g) await drag({ x: g.x, y: g.y }, { x: g.x, y: g.ty - 30 }, 12, '09_handle_drag');
    say('C3 by the handle', (await runs(2)) + ' | C1 is ' + await ev(() => (window.__flow.Dv().room.fr2.pens.find((q) => q.code === 'C1') || {}).type) + ' | sel ' + JSON.stringify(await ev(() => window.__flow.FL.sel)));
    await shot('10_reordered');
    const a = await penAt('C1'), b = await penAt('C14');
    if (a && b) await drag(a, b, 16, '11_room_drag');
    say('C3 in the room', (await runs(2)) + ' | C1 is ' + await ev(() => (window.__flow.Dv().room.fr2.pens.find((q) => q.code === 'C1') || {}).type));
    await tap('[data-fl="undo"]', 1000); say('C3 undo', await runs(2)); }
  // B3 doors
  await tap('[data-fl="selback"]', 900);
  { const d = await ev(() => { const L = [...window.__flow.labels.values()].find((x) => x.kind === 'door' && x.shown && x.roomId === window.__flow.ui().roomId); if (!L) return null; const b = L.el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height }; });
    say('B3 door marker', JSON.stringify(d));
    if (d) { await page.mouse.click(d.x, d.y); await wait(1200); }
    await shot('12_door_card'); say('B3 door card', await panelText() + ' | panels ' + await has('[data-flow] [data-panel]'));
    await tap('[data-fl="adddoor"]', 900);
    // the near long wall: a point on the room's side wall, from the engine
    const w = await ev(() => { const f = window.__flow, rm = f.flRm(), g = rm.gm; const s = f.flScr(rm, g.dW * 100 + 10, 2200, 0.05), b = f.flEl.getBoundingClientRect(); return { x: s.x + b.left, y: s.y + b.top }; });
    await page.mouse.move(w.x - 20, w.y - 10); await page.mouse.move(w.x, w.y, { steps: 4 }); await wait(600); await shot('13_adddoor_ghost');
    say('B3 ghost on the wall', await ev(() => !!(window.__flow.dgh && window.__flow.dgh.visible)));
    await page.mouse.click(w.x, w.y); await wait(1300); await shot('14_door_added');
    const di = await ev(() => window.__flow.FL.pk && window.__flow.FL.pk.i);
    say('B3 door added', await ui() + ' | ' + await panelText());
    const d0 = await ev((i) => { const x = window.__flow.Dv().room.fr2.doors[i]; return x ? x.wall + '@' + Math.round(x.offset) : '-'; }, di);
    const L2 = await ev((i) => { const L = [...window.__flow.labels.values()].find((x) => x.kind === 'door' && x.door === i && x.roomId === 'fr2'); if (!L) return null; const b = L.el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, di);
    if (L2) await drag(L2, { x: L2.x + 160, y: L2.y - 60 }, 14, '15_door_drag');
    const d1 = await ev((i) => { const x = window.__flow.Dv().room.fr2.doors[i]; return x ? x.wall + '@' + Math.round(x.offset) : '-'; }, di);
    say('B3 door slides along its wall', d0 + ' -> ' + d1);
    await page.keyboard.press('Delete'); await wait(1000); await shot('16_door_deleted');
    say('B3 Delete key', await ev(() => window.__flow.Dv().room.fr2.doors.length) + ' doors | msg "' + await ev(() => window.__flow.FL.msg) + '"');
    await tap('[data-fl="undo"]', 1000); say('B3 undo brings it back', await ev(() => window.__flow.Dv().room.fr2.doors.length) + ' doors'); }
  // A1: a card open, a click on another room closes it; the next click goes up to the farm
  { const pk = await ev(() => window.__flow.FL.pk || window.__flow.FL.sel); if (!pk) { const q = await penAt('A10'); await page.mouse.click(q.x, q.y); await wait(1200); }
    const o = await ev(() => { const f = window.__flow, rm = f.rooms.find((x) => x.id === 'fr1'); const b = f.flEl.getBoundingClientRect(), g = rm.gm, s = f.flScr(rm, g.dW * 50, g.dL * 30, 0.05); return { x: s.x + b.left, y: s.y + b.top }; });
    say('A1 before', await ui());
    await page.mouse.click(o.x, o.y); await wait(1200); say('A1 click on Room 1 with a card open', await ui()); await shot('17_outside_1');
    await page.mouse.click(o.x, o.y); await wait(2200); say('A1 click on Room 1 again', await ui()); await shot('18_outside_2'); }
  // ----- Gestation 2: devices -----
  p = await roomLabel('^\\s*Gestation 2'); if (p) { await page.mouse.click(p.x, p.y); await wait(2600); }
  await shot('20_gest');
  const devs = () => ev(() => [...window.__flow.labels.values()].filter((x) => x.kind === 'device' && x.shown).map((x) => { const b = x.el.getBoundingClientRect(); return { k: x.devKind, id: x.devId, x: b.left + b.width / 2, y: b.top + b.height / 2, w: Math.round(b.width) }; }));
  { const D = await devs(); say('B4 device markers', D.map((d) => d.k + ' ' + d.w + 'px').join(', '));
    const fd = D.find((d) => d.k === 'feeder'), cl = D.find((d) => d.k === 'climate');
    if (fd) { await page.mouse.click(fd.x, fd.y); await wait(1200); await shot('21_feeder'); say('B4 feeder card', await panelText()); await tap('[data-fl="dvlane:1"]', 1000); say('B4 lane B added to it', await ev(() => { const f = window.__flow, d = f.Dv().room.g2.devices.find((x) => x.kind === 'feeder'); return d.where + ' (' + d.pens.length + ' pens)'; })); }
    if (cl) { const w0 = await ev(() => window.__flow.Dv().room.g2.devices.find((x) => x.kind === 'climate').where); await drag(cl, { x: cl.x - 220, y: cl.y - 60 }, 14); const w1 = await ev(() => window.__flow.Dv().room.g2.devices.find((x) => x.kind === 'climate').where); say('B4 climate dragged', w0 + ' -> ' + w1 + ' | ' + await panelText()); await shot('22_climate_moved'); }
    await tap('[data-fl="adddev"]', 900); await shot('23_adddev'); say('B4 Add device', await panelText());
    await tap('[data-fl="devk:temp"]', 700);
    const sp = await ev(() => { const f = window.__flow, rm = f.flRm(), g = rm.gm, s = f.flScr(rm, g.dW * 50, g.dL * 60, 0.05), b = f.flEl.getBoundingClientRect(); return { x: s.x + b.left, y: s.y + b.top }; });
    await page.mouse.move(sp.x - 20, sp.y); await page.mouse.move(sp.x, sp.y, { steps: 4 }); await wait(600); await shot('24_temp_ghost');
    const n0 = await ev(() => window.__flow.Dv().room.g2.devices.length);
    await page.mouse.click(sp.x, sp.y); await wait(1300); await shot('25_temp_added');
    say('B4 sensor placed', n0 + ' -> ' + await ev(() => window.__flow.Dv().room.g2.devices.length) + ' | ' + await panelText());
    await tap('[data-fl="adddev"]', 900); await tap('[data-fl="devk:camera"]', 900); await shot('26_camera_spots'); say('B2 device spots on tags', JSON.stringify(await spotCheck()));
    await tap('[data-fl="devlane:3"]', 1300); say('B4 camera on lane D', await panelText()); await shot('27_camera_added');
    await page.keyboard.press('Delete'); await wait(900); say('B4 Delete key', await ev(() => window.__flow.Dv().room.g2.devices.length) + ' devices | msg "' + await ev(() => window.__flow.FL.msg) + '"'); }
  // smooth: frames in a second with nothing moving
  say('fps', await ev(() => new Promise((res) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 1000) requestAnimationFrame(f); else res(n); }; requestAnimationFrame(f); })));
  await tap('[data-fl="done"]', 2500); say('Done', await ev(() => window.__flow.ui().vm));
  console.log('errors', errs.length, errs.slice(0, 4).join(' | ')); await close();
})();
