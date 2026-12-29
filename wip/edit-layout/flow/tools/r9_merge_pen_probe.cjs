// round 9 merge agent: a copy of r9_pen_probe.cjs. The room agent removed the Farm button (A2): going up from a room is the
// top bar's Back. Nothing else changed.
// pen agent, round 9: walk D1-D7 in the one screen (index.html -> Main -> the Farm view) and save shots.
// ROOT=<abs one dir> OUT=<shots dir> [DAY=1] node tools/r9_pen_probe.cjs
const O = require('./one.cjs');
(async () => {
  const S = await O.open(process.env.DAY ? 'day' : 'night'); const { page, shot, errs, app, close } = S; const A = app();
  const bad = []; const check = (ok, what) => { console.log((ok ? 'ok   ' : 'FAIL ') + what); if (!ok) bad.push(what); };
  const wait = (ms) => page.waitForTimeout(ms);
  const clickT = async (t) => { await A.getByText(t, { exact: true }).first().click({ timeout: 5000 }); await wait(1200); };
  const ev = (fn, a) => A.evaluate(fn, a);
  const roomLabel = async (re) => ev((re) => { const L = [...window.__flow.labels.values()].find((x) => x.kind === 'room' && new RegExp(re).test(x.el.textContent || '')); if (!L) return null; const b = L.el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, re);
  const fl = async (a) => { const l = A.locator('[data-fl="' + a + '"]').first(); await l.click({ timeout: 5000 }); await wait(700); };
  const goRoom = async (re) => {
    const inRoom = await ev(() => !!window.__flow.flRm());
    // merge: the room agent's top bar has one Back (up a level) and no Farm button
    if (inRoom) { for (let k = 0; k < 3 && (await ev(() => window.__flow.ui().view)) === 'room'; k++) { await fl('back'); await wait(1500); } await wait(800); }
    const p = await roomLabel(re); if (p) { await page.mouse.click(p.x, p.y); await wait(2600); }
    const ok = await ev((re) => { const f = window.__flow, r = f.M().rooms.find((x) => x.name === re); if (!r) return false; if (!f.flRm() || f.flRm().id !== r.id) f.clickRoom(r.id, false); return true; }, re); await wait(2600);
    const now = await ev(() => { const r = window.__flow.flRm(); return r ? r.id : null; }); if (!ok || !now) check(false, 'open room ' + re);
  };
  const frame = (codes, lift) => ev((a) => { const f = window.__flow, rm = f.flRm(), T = f.T, bx = new T.Box3(); rm.g.updateMatrixWorld(true);
    const ps = rm.pens.filter((q) => a.codes.indexOf(q.code) >= 0); ps.forEach((q) => { [[-1, -1], [1, 1], [-1, 1], [1, -1]].forEach((s) => bx.expandByPoint(f.wpos(rm, q.x + s[0] * (q.sx / 2 + 0.4), f.Y.YF, q.z + s[1] * (q.sz / 2 + 0.4)).clone())); }); bx.expandByPoint(new T.Vector3(bx.min.x, f.Y.YF + (a.lift || 1.2), bx.min.z));
    const t = f.fitCam(bx, 0.9, 0.62, { l: 110, t: 140, r: 400, b: 120 }); f.tw = null; f.cam = Object.assign({}, t); f.applyCam(); f.dirty = true; return ps.length; }, { codes: codes, lift: lift });
  const edBox = () => ev(() => { const f = window.__flow, E = f.flE; if (!E || !E.pen) return null; const T = f.T, b = new T.Box3().setFromObject(E.pen); if (E.pen2) b.union(new T.Box3().setFromObject(E.pen2)); let fr = 0; E.pen.updateMatrixWorld(true); E.pen.traverse((o) => { if (!o.isMesh || !o.visible) return; let n = o.userData.fid, p = o.parent; while (!n && p) { n = p.userData && p.userData.fid; p = p.parent; } const pk = n && /^p\d+$/.test(n) && f.FL.ed ? f.FL.ed.parts[+n.slice(1)] : null; if (n && !(/^(crate|stalls|sep|kennels?|pb.*|pg.*)$/.test(n) || (pk && /^(stalls|gate|crate)$/.test(pk.kind)))) return; /* walls (untagged), crates, stalls, gates; not feeders, drinkers, lamps */ const bb = new T.Box3().setFromObject(o); if (isFinite(bb.max.y)) fr = Math.max(fr, bb.max.y); }); return { h: Math.round(b.max.y * 100), frame: Math.round(fr * 100), kitH: E.b ? Math.round(E.b.h) : null, w: Math.round((b.max.x - b.min.x) * 100), d: Math.round((b.max.z - b.min.z) * 100), two: !!E.pen2 }; });
  const edState = () => ev(() => { const ed = window.__flow.FL.ed; return ed ? { mode: ed.mode, w: ed.w, l: ed.l, wallH: ed.wallH, pair: ed.pair, sel: ed.sel, card: !!ed.card, hist: ed.hist.length, parts: ed.parts.map((p) => p.kind + '@' + p.at + (p.n ? 'x' + p.n : '') + (p.opt ? JSON.stringify(p.opt) : '')).join(' ') } : null; });
  const cancelEd = async () => { await ev(() => { const f = window.__flow; if (f.FL.ed) { f.FL.ed.card = null; f.FL.ed.sel = null; f.FL.ed.ask = null; f.flEdCancel(); } }); await wait(1600); };
  const visTxt = (re) => ev((re) => { const out = []; const walk = (d) => { d.querySelectorAll('*').forEach((el) => { if (el.children.length === 0 && new RegExp(re).test(el.textContent || '')) { const r = el.getBoundingClientRect(); if (r.width > 0) out.push(el.textContent.trim()); } }); }; walk(document); return out; }, re);

  await clickT('Farm view'); await wait(4500);
  await clickT('Edit layout'); await wait(2000);

  // ---------- D1: the heights, room view (Gestation 1: stalls D25-D30, boar pens E5/E6) and editor per type ----------
  await goRoom('Gestation 1');
  await frame(['D25', 'D26', 'D27', 'D28', 'D29', 'D30', 'E5', 'E6'], 1.3); await wait(2600); await shot('d1_g1_stalls_boar');
  const dtH = await ev(() => { const f = window.__flow, T = f.T, d = f.flDt, rm = f.flRm(); if (!d) return null; d.group.updateMatrixWorld(true); const fy = f.wpos(rm, 0, f.Y.YF, 0).y; const per = {}; d.group.children.forEach((c) => { const b = new T.Box3().setFromObject(c); if (!isFinite(b.max.y)) return; const k = (c.userData && (c.userData.code || c.userData.t)) || c.name || 'x'; per[k] = Math.max(per[k] || 0, Math.round((b.max.y - fy) * 100)); }); const b = new T.Box3().setFromObject(d.group); return { top: Math.round((b.max.y - fy) * 100), per: per }; });
  console.log('room view model tops (cm above room floor, incl. the 12 cm tile plinth):', JSON.stringify(dtH));
  check(dtH && dtH.top <= 135, 'D1 room view: nothing above 1.35 m over the room floor (' + (dtH && dtH.top) + ')');
  // the editor, type by type (each lane's own type)
  const types = [['Gestation 1', 0, 'gest', 106], ['Gestation 1', 4, 'boar', 116], ['Farrowing Room 1', 0, 'crate', 106], ['Nursery 1', 0, 'nurs', 76], ['Sick room', 0, 'sick', 96], ['Quarantine 1', 0, 'group', 106]];
  for (const t of types) {
    if (t[0] !== 'Gestation 1' || !(await ev(() => !!window.__flow.flRm() && window.__flow.flRm().id === 'g1'))) await goRoom(t[0]);
    await ev((a) => { const f = window.__flow; f.FL.sel = { lane: a[1], run: 0 }; f.flEdEditPen(true); }, t); await wait(2600);
    const b = await edBox(), st = await edState();
    console.log('editor', t[2], JSON.stringify(b), 'wallH', st && st.wallH);
    check(b && b.frame <= t[3] + 10, 'D1 editor ' + t[2] + ': walls/stalls/crate top ' + (b && b.frame) + ' cm, all ' + (b && b.h) + ' (wall ' + (st && st.wallH) + ')');
    await shot('d1_ed_' + t[2]);
    await cancelEd();
  }
  // every preset, in the editor (new mode), heights only
  await goRoom('Quarantine 1');
  const ids = await ev(() => { const f = window.__flow; return (f.flGroups ? f.flGroups() : []).reduce((a, g) => a.concat(g.items.map((p) => p.id)), []); });
  const hs = [];
  for (const id of ids) {
    await ev((id) => { const f = window.__flow; f.FL.sel = null; f.flNpPick(id); }, id); await wait(2200);
    const b = await edBox(), st = await edState(); hs.push(id + ' ' + (b ? b.frame : '?') + '/' + (st ? st.wallH : '?') + (b ? ' (all ' + b.h + ')' : ''));
    if (['gest', 'crate', 'boar', 'gstalls', 'straw', 'nursery', 'twin', 'esf'].indexOf(id) >= 0) await shot('d1_new_' + id);
    await cancelEd();
  }
  console.log('preset frame tops cm / wall cm:', hs.join(', '));
  // a frame stands on a 6 cm slat floor; a stall or a crate is 1 m; raised pens (twin, flat deck) stand on their deck
  check(hs.every((s) => { const m = s.match(/^(\S+) (\d+)\/(\d+)/); if (!m) return true; const raised = m[1] === 'twin' || m[1] === 'flatdeck' ? 50 : 0; return +m[2] <= Math.max(+m[3], 100) + 6 + raised + 2; }), 'D1 every preset: walls, stalls and crates at their height (1 m stalls and crates, the wall height for walls)');

  // ---------- D2 + D6: Custom pen type, the name field ----------
  await ev(() => { const f = window.__flow; f.FL.sel = { lane: 0, run: null }; f.flBump(); f.flNpOpen(); }); await wait(1500); await shot('d2_picker');
  const np = await visTxt('New pen type'); check(np.length === 0, 'D2 no "New pen type" on screen (' + np.join(' | ') + ')');
  await ev(() => window.__flow.flNpPick('gstalls')); await wait(3000); await shot('d6_1_empty');
  const cp = await visTxt('^Custom pen type$'); check(cp.length >= 1, 'D2 the editor says Custom pen type');
  const inp = A.locator('[data-fl-in="edname"]');
  { const b = await inp.boundingBox(); check(b && b.height >= 44, 'D6 the name field is at least 44 px tall (' + (b && Math.round(b.height)) + ')'); await page.mouse.click(b.x + 20, b.y + b.height / 2); await wait(400); await shot('d6_2_focus');
    await page.keyboard.type('Stall pen', { delay: 25 }); await wait(400); await shot('d6_3_typed');
    await page.keyboard.type(' for twelve big sows in the old barn', { delay: 8 }); await wait(400); await shot('d6_4_long');
    const v = await inp.inputValue(); check(v.length <= 28, 'D6 a long name stops at 28 letters (' + v.length + ')');
    await page.keyboard.press('Control+A'); await page.keyboard.press('Backspace'); await page.mouse.click(700, 520); await wait(400);
    await fl('ed:save'); await wait(600); await shot('d6_5_error');
    const er = await visTxt('^Name the pen type to save it$'); check(er.length === 1, 'D6 Save with no name says why');
    const b2 = await inp.boundingBox(); await page.mouse.click(b2.x + 20, b2.y + b2.height / 2); await page.keyboard.type('Stall pen 6', { delay: 20 }); await wait(400); await shot('d6_6_fixed');
    const er2 = await visTxt('^Name the pen type to save it$'); check(er2.length === 0, 'D6 typing clears the error'); }

  // ---------- D7 (editor side): the pen fits its stalls ----------
  { const st0 = await edState(); console.log('gstalls new', JSON.stringify(st0));
    const lenOff = await ev(() => { const el = [...document.querySelectorAll('[data-edcard] span')].find((s) => s.textContent === 'Fits the stalls'); return !!el; });
    check(lenOff, 'D7 the size along the stalls is greyed: Fits the stalls');
    await fl('ed:part:' + (await ev(() => window.__flow.FL.ed.parts.findIndex((p) => p.kind === 'stalls')))); await wait(800); await shot('d4_stalls_card');
    const l0 = (await edState()).l; await fl('ed:bplus'); await fl('ed:bplus'); const st1 = await edState();
    check(st1.l - l0 === 130, 'D7 two more stalls grow the pen by 130 cm (' + l0 + ' -> ' + st1.l + ')'); await shot('d7_ed_8stalls');
    await fl('ed:save'); await wait(600); const st2 = await edState(); check(!st2.card && st2.sel == null, 'D4 Save on the part card goes back to the pen type card');
    await fl('ed:save'); await wait(2500);
    const tid = await ev(() => { const t = window.__flow.M().types.find((x) => x.name === 'Stall pen 6'); return t ? t.id : null; }); check(!!tid, 'D7 the stall pen type is saved (' + tid + ')');
    // into Quarantine 1 (one lane of 6 group pens)
    await ev((id) => { const f = window.__flow, r = f.flRoom(); f.flop({ op: 'set_run', room: r.id, lane: 0, run: 0, type: id }, 'Probe'); f.FL.sel = null; f.flBump(); }, tid); await wait(2500);
    const codes = await ev(() => window.__flow.flRm().pens.map((p) => p.code));
    await frame(codes.slice(0, 3), 1.2); await wait(2800); await shot('d7_room_near');
    const sn = await ev(() => { const el = document.querySelector('[data-stallnums]'); if (!el || el.style.display === 'none') return { n: 0, t: [] }; const t = [...el.children].filter((c) => c.style.display !== 'none').map((c) => c.textContent); return { n: t.length, t: t }; });
    console.log('stall numbers near:', JSON.stringify(sn));
    check(sn.n > 0 && sn.t.indexOf('1') >= 0 && sn.t.indexOf('8') >= 0, 'D7 near: stall numbers 1..8 show');
    // the middle distance: a stall about 13 px wide, only every fifth number
    await frame(codes, 1.2); await ev(() => { const f = window.__flow; f.cam.dist = (f.H || 800) / (2 * 20 * Math.tan(f.camera.fov * Math.PI / 360)); f.applyCam(); f.dirty = true; }); await wait(2600); await shot('d7_room_mid');
    const sm = await ev(() => { const el = document.querySelector('[data-stallnums]'); if (!el || el.style.display === 'none') return []; return [...el.children].filter((c) => c.style.display !== 'none').map((c) => c.textContent); });
    console.log('stall numbers mid:', JSON.stringify(sm)); check(sm.length > 0 && sm.every((x) => +x % 5 === 0), 'D7 middle distance: only every fifth number (' + sm.join(',') + ')');
    await frame(codes, 1.2); await ev(() => { const f = window.__flow; f.cam.dist *= 2.2; f.applyCam(); f.dirty = true; }); await wait(2600); await shot('d7_room_far');
    const sf = await ev(() => { const el = document.querySelector('[data-stallnums]'); if (!el || el.style.display === 'none') return []; return [...el.children].filter((c) => c.style.display !== 'none').map((c) => c.textContent); });
    console.log('stall numbers far:', JSON.stringify(sf)); check(sf.every((x) => +x % 5 === 0), 'D7 far: only every fifth number');
    // two rows: stalls along the front and the back (the second row carries on from the same end)
    const tid2 = await ev(() => { const f = window.__flow; const res = f.flop({ op: 'add_pen_type', id: 'probe_2rows', name: 'Probe two rows', uses: ['Gestation'], per: 12, w: 400, l: 600, base: 'gstalls', wallH: 100, mine: true, parts: [{ kind: 'stalls', at: 'front', n: 6, pos: 50 }, { kind: 'stalls', at: 'back', n: 6, pos: 50 }, { kind: 'drinker', at: 'right' }] }, 'Probe'); return res.problems.length ? res.problems[0] : 'probe_2rows'; });
    await goRoom('Sick room');
    await ev((id) => { const f = window.__flow, r = f.flRoom(); f.flop({ op: 'set_run', room: r.id, lane: 0, run: 0, type: id }, 'Probe'); f.FL.sel = null; f.flBump(); }, tid2); await wait(2500);
    const c2 = await ev(() => window.__flow.flRm().pens.map((p) => p.code + ':' + p.t));
    console.log('sick room pens', c2.join(' '));
    await frame(c2.filter((x) => /probe/.test(x)).map((x) => x.split(':')[0]), 1.2); await wait(2800); await shot('d7_two_rows');
    const s2 = await ev(() => { const el = document.querySelector('[data-stallnums]'); return el && el.style.display !== 'none' ? [...el.children].filter((c) => c.style.display !== 'none').map((c) => c.textContent + '@' + c.style.transform.replace(/translate\(|px|\)|-50%,-50%/g, '')) : []; });
    console.log('two rows numbers:', JSON.stringify(s2)); check(s2.length >= 12, 'D7 two rows: 12 numbers per pen');
    // not in the editor
    await ev(() => { const f = window.__flow; f.FL.sel = { lane: 0, run: 0 }; f.flEdEditPen(true); }); await wait(2400);
    const se = await ev(() => { const el = document.querySelector('[data-stallnums]'); return !el || el.style.display === 'none'; }); check(se, 'D7 no stall numbers in the editor'); await shot('d7_ed_two_rows');
    await cancelEd();
  }

  // ---------- D3: a pair ----------
  await goRoom('Quarantine 1');
  await ev(() => { const f = window.__flow; f.FL.sel = null; f.flNpPick('grow'); }); await wait(2800);
  await fl('ed:pair'); await wait(1600); const pb = await edBox(); check(pb && pb.two, 'D3 the editor shows both pens of the pair'); await shot('d3_pair_ed');
  { const st = await edState(); const fi = await ev(() => window.__flow.FL.ed.parts.findIndex((p) => p.kind === 'feeder')); console.log('pair', JSON.stringify(st));
    if (fi >= 0) { await fl('ed:part:' + fi); await wait(700); await shot('d3_pair_feeder_card'); await fl('ed:back'); }
    const b = await inp.boundingBox(); await page.mouse.click(b.x + 20, b.y + b.height / 2); await page.keyboard.type('Grow pair', { delay: 20 });
    await fl('ed:save'); await wait(2600); }
  const pid = await ev(() => { const t = window.__flow.M().types.find((x) => x.name === 'Grow pair'); return t ? { id: t.id, pair: !!t.pair, step: window.__flow.flTypeStep(t.id), note: window.__flow.flTypeNote(t.id), one: window.__flow.flTypeStep('group') } : null; });
  console.log('pair type', JSON.stringify(pid)); check(pid && pid.pair && pid.step === 2 && pid.one === 1, 'D3 flTypeStep: 2 for a pair, 1 for others');
  await ev((id) => { const f = window.__flow, r = f.flRoom(); f.flop({ op: 'set_run', room: r.id, lane: 0, run: 0, type: id, n: 6 }, 'Probe'); f.FL.sel = null; f.flBump(); }, pid.id); await wait(2500);
  const pp = await ev(() => window.__flow.flRm().pens.map((p) => p.code + (p.mirror ? 'm' : '')));
  console.log('pair lane pens', pp.join(' ')); check(pp.filter((x) => /m$/.test(x)).length === pp.length / 2, 'D3 half the pens are mirrored');
  await frame(pp.slice(0, 4).map((x) => x.replace(/m$/, '')), 1.2); await wait(3000); await shot('d3_pair_room');

  // ---------- D4 + D5: each part opens its own card; sizes; Back / Cancel / Save; undo ----------
  await goRoom('Farrowing Room 1');
  await ev(() => { const f = window.__flow; f.FL.sel = { lane: 0, run: 0 }; f.flEdEditPen(true); }); await wait(2600); await shot('d4_type_card');
  const kinds = await ev(() => window.__flow.FL.ed.parts.map((p) => p.kind));
  for (let i = 0; i < kinds.length; i++) {
    await fl('ed:part:' + i); await wait(600);
    const rows = await ev(() => [...document.querySelectorAll('[data-edcard="part"] [data-fl-in^="edp-"]')].map((x) => x.getAttribute('data-fl-in') + '=' + x.value));
    console.log('part', i, kinds[i], rows.join(' ')); await shot('d5_part_' + i + '_' + kinds[i]);
    const note = await ev(() => { const c = document.querySelector('[data-edcard="part"]'); return c ? [...c.querySelectorAll('div')].map((d) => d.textContent).find((t) => /^(Its size follows|Comes in one size|Part of the feeder)/.test(t)) || '' : ''; });
    check(rows.length >= 1 || !!note, 'D5 ' + kinds[i] + ' has a size or says why not (' + (rows.join(' ') || note) + ')');
    await fl('ed:back');
  }
  // a size larger than the pen is held to the pen
  { const bi = ['box', 'mat', 'crate', 'lamp'].map((k) => kinds.indexOf(k)).find((i) => i >= 0); await fl('ed:part:' + bi); await wait(600);
    const f0 = A.locator('[data-edcard="part"] [data-fl-in^="edp-"]').first(); const key = await f0.getAttribute('data-fl-in');
    await f0.fill('9999'); await f0.press('Enter'); await wait(700);
    const v = await A.locator('[data-fl-in="' + key + '"]').inputValue(); const st = await edState();
    check(+v <= Math.max(st.w, st.l), 'D5 ' + key + ' typed 9999 is held to ' + v + ' (pen ' + st.w + 'x' + st.l + ')'); await shot('d5_cap');
    // Cancel puts the part back as it was when the card opened, in one undo step
    await fl('ed:cancel'); await wait(600); const sc = await edState(); console.log('after cancel', JSON.stringify(sc)); check(!sc.card, 'D4 Cancel closes the part card');
    await fl('ed:undo'); await wait(600); const su = await edState(); await fl('ed:redo'); await wait(600);
    console.log('undo/redo', su.hist, '->', (await edState()).hist);
    // Save keeps it and goes back; Undo still undoes it
    await fl('ed:part:' + bi); await wait(500); const before = (await edState()).parts;
    const f1 = A.locator('[data-edcard="part"] [data-fl^="ed:psz:"]').last(); await f1.click(); await wait(400); await fl('ed:save'); await wait(600);
    const sv = await edState(); check(!sv.card && sv.parts !== before, 'D4 Save keeps the change and goes back');
    await fl('ed:undo'); await wait(600); const su2 = await edState(); check(su2.parts === before, 'D4 Undo undoes the saved part change'); await shot('d4_after_undo'); }
  await cancelEd();
  // the boar pen's gate and drinker
  await goRoom('Gestation 1');
  await ev(() => { const f = window.__flow; f.FL.sel = { lane: 4, run: 0 }; f.flEdEditPen(true); }); await wait(2600);
  await ev(() => { const f = window.__flow, ed = f.FL.ed; f.flEdCommit(ed.parts.map((q) => Object.assign({}, q)).concat([{ kind: 'gate', at: 'back', pos: 50 }]), ed.w, ed.l, null); ed.card = null; ed.sel = null; f.flEdBump(); }); await wait(1500);
  { const ks = await ev(() => window.__flow.FL.ed.parts.map((p) => p.kind)); for (const k of ['gate', 'feeder']) { const i = ks.indexOf(k); if (i < 0) continue; await fl('ed:part:' + i); await wait(600); const rows = await ev(() => [...document.querySelectorAll('[data-edcard="part"] [data-fl-in^="edp-"]')].map((x) => x.getAttribute('data-fl-in') + '=' + x.value)); check(rows.length >= 2, 'D5 boar ' + k + ' sizes ' + rows.join(' ')); await shot('d5_boar_' + k); await fl('ed:back'); } }
  await cancelEd();

  console.log('checks failed', bad.length, bad.join(' | '));
  console.log('errors', errs.length); await close();
})();
