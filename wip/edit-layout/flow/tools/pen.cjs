// pen.cjs: builds real pens in the pen editor with the mouse and the keyboard, from plans, and says what came out.
//   . env; PENS=<plans.json> [ONLY=id,id] [SHARD=0/6] OUT=<dir> node tools/pen.cjs
// A plan says what a farmer would do, in order; nothing here reaches past the screen (metres, seen from above; x runs along the
// row of pens, z from the pen's back wall toward its front, both from the pen's middle):
//   { id, base: 'Free-stall pen' (the pen type picked first), w, l, wall?, swap?: true (left and right swapped at the end), nest?: false (a twin crate without its own box), floor?: 'slats'|'part'|'mesh'|'solid'|'bed'|'raised', slats?: 'back'|'front'|'ends'|'middle'|'left'|'right', slatd?: m, per?, uses?: ['Gestation'], keep?: [kinds left from the base; the rest goes],
//     pens?: 2, mirrored?: true (how many in the lane, mirrored in pairs), then?: [steps in the room, see inRoom],
//     walls?: { front|back|left|right: 'bars'|'solid'|'open' },
//     parts: [ { kind: 'stalls', at: 'left'|'right'|'back'|'front'|[x, z], along?: m, n, rows?, alley?, w?, l?, h?, single?, side?, gap?, rear?: 'none'|'flap'|'lock', trough?: 'own'|'long'|'none' },
//              { kind: 'feeder', type?: 'Trough'|'Trough with dividers'|'Dry hopper'|'Wet-dry feeder'|'Round feeder'|'Liquid trough'|'Drop feeder'|'Feeding station', at, along?, len?, depth?, h?, n? (places at a trough with dividers or a dry hopper, per side; else how many), shared?, side?, exit?: 'left'|'ahead'|'right' (a station's way out as the sow walks in), slant? },
//              { kind: 'drinker', type?: 'Nipple'|'Bowl'|'Swinging nipple'|'Water trough', at, along?, n?, h?, shared?, len?, depth? (a water trough: its length and width) },
//              { kind: 'area', name?, at: [x, z], w, l, fence?: 'all'|'open'|'none', bars?: true (the fence is of bars), bays?, open?: side, floor?: 'bed'|'slats'|'mesh'|'solid'|'mat'|'out' (not part of the pen), cover?: true, ch?: m (the cover's height), up?: m },
//              { kind: 'thing', name, at: [x, z], w, l, h?, up?: m off the floor, shape?: 'box'|'round'|'basket'|'rail'|'rack'|'slope', side?: where a slope is low, slant?: degrees },
//              { kind: 'lamp'|'mat', at: 'bl'|'br'|'fl'|'fr'|[x, z], w?, l?, h? }, { kind: 'box', at: 'bl'|'br'|'fl'|'fr', w?, l?, h?, tri?, cut? },
//              { kind: 'wall', at: [x, z], along: 'x'|'z', len, h?, bars?, slant? },
//              { kind: 'crate', at: 'left'|'center'|'right'|[x, z], w?, l?, turn?: degrees, sides?: 'swing'|'open', swings?: 'left'|'right', hinge?: 'front' },
//   any part but a corner's may have px, pz: its place typed, metres from the pen's left and from its back to the part's near edge (a drinker, a lamp: its middle)
//              { kind: 'gate', gate?: 'bars'|'solid'|'pop'|'open', at, along?, w?, h?, side?, slant?, leaves?: 1|2 }, { copy: true } (one more like the last) ] }
const { hands } = require('./farmer.cjs'), fs = require('fs'), path = require('path');
const all = JSON.parse(fs.readFileSync(process.env.PENS, 'utf8')), only = (process.env.ONLY || '').split(',').filter(Boolean), sh = (process.env.SHARD || '0/1').split('/').map(Number);
const list = all.filter((c) => !only.length || only.includes(c.id)).filter((c, i) => i % sh[1] === sh[0]);
const state = (U) => U.peek(() => { const e = window.__flow.FL.ed; return { w: e.w, l: e.l, wallH: e.wallH, walls: e.walls, per: e.per, sel: e.sel, msg: e.msg || '', uses: e.uses, floor: e.floor, parts: e.parts }; });
// waits for something to be on the screen, as a person would (a busy computer draws late)
async function until(U, sel, ms) { for (let t = 0; t < ms; t += 200) { if (await U.has(sel)) return true; await U.wait(200); } return false; }
async function build(U, c, R) {
  const set = async (k, v, ms) => { const s = '[data-fl-in="' + k + '"]'; await U.exact(s); if (!(await U.has(s))) throw new Error('no field ' + k); await U.tap(s, 150); await U.type(String(v), 50); await U.key('Enter', ms || 380); };
  const cm = (m) => Math.round(m * 100), act = (a, ms) => U.tap('[data-fl="ed:' + a + '"]', ms || 420);
  const scr = async (x, z) => { const p = await U.peek((q) => { const f = window.__flow, g = f.flE.group.position, s = f.flS(new f.T.Vector3(g.x + q[0], 0.06, g.z + q[1])), v = f.flEl.getBoundingClientRect(); return [s.x + v.left, s.y + v.top, innerWidth]; }, [x, z]), b = await (await U.A.frameElement()).boundingBox(); return [b.x + p[0] * b.width / p[2], b.y + p[1] * b.width / p[2]]; };
  const drag = async (a, z) => { const pg = U.page; await pg.mouse.move(a[0], a[1]); await pg.mouse.down(); await pg.mouse.move((a[0] + z[0]) / 2, (a[1] + z[1]) / 2, { steps: 5 }); await pg.mouse.move(z[0], z[1], { steps: 7 }); await U.wait(120); await pg.mouse.up(); await U.wait(700); U.drags = (U.drags || 0) + 1; };
  if (c.per) await set('edper', c.per).catch(() => 0);
  for (const u of c.uses || []) if (!(await U.peek((u) => !!document.querySelector('[data-fl^="ed:use:"][aria-pressed="true"]') && [...document.querySelectorAll('[data-fl^="ed:use:"][aria-pressed="true"]')].some((e) => e.textContent.trim() === u), u))) await U.press(u, 250);
  // what the base has and this pen has not goes first
  for (let k = 0; k < 16; k++) { const s = await state(U), keep = c.keep || [], i = s.parts.findIndex((p) => keep.indexOf(p.kind) < 0); if (i < 0) break; if (R.first == null) { /* */ } if (s.parts[i].mine) break; for (let t = 0; t < 4; t++) { await act('part:' + i, 350); if (await until(U, '[data-fl="ed:remove"]', 1500)) break; } await act('remove', 450); }
  // the twin crate's own box between the two sows, left out
  if (c.nest === false) { const s = await state(U); await act('part:' + s.parts.findIndex((p) => p.kind === 'crate'), 450); await act('nest', 400); await act('back', 300); }
  if (c.w) await set('edw', c.w); if (c.l) await set('edl', c.l, 700); if (c.wall) await set('edwh', c.wall);
  if (c.floor) { await act('floorcard', 350); await act('floor:' + c.floor, 400); if (c.slats) await act('slat:' + c.slats, 400); if (c.slatd) await set('edslat', c.slatd, 500); await act('back', 300); }
  // what each side of the pen is: { front: 'bars'|'solid'|'open', ... } (a side left out stays as it is)
  if (c.walls) { await act('wallcard', 350); for (const k of Object.keys(c.walls)) if (!(await U.has('[data-fl="ed:side:' + k + ',' + c.walls[k] + '"][aria-pressed="true"]'))) await act('side:' + k + ',' + c.walls[k], 300); await act('back', 300); }
  let last = null;
  const list = []; (c.parts || []).forEach((q) => { list.push(q); if (q.many > 1) { const n = Math.min(q.many, 12) - 1; if (Array.isArray(q.at) || q.kind === 'area' || q.kind === 'thing' || q.kind === 'wall') list.push({ copy: true, n: n }); else for (let k = 0; k < n; k++) list.push(Object.assign({}, q, { many: 0, along: (q.along || 0) + (k % 2 ? -1 : 1) * Math.ceil((k + 1) / 2) * 0.9 })); } });
  for (const q of list) {
    if (q.copy) { for (let k = 0; k < (q.n || 1); k++) { const i = (await state(U)).sel; if (i == null) await act('part:' + ((await state(U)).parts.length - 1), 350); await act('copy', 650); } continue; }
    if (await U.has('[data-fl="ed:back"]')) await act('back', 300);
    const s0 = await state(U), W = s0.w / 100, L = s0.l / 100, al = q.along || 0;
    let at = Array.isArray(q.at) ? q.at : { left: [-W / 2 + 0.1, al], right: [W / 2 - 0.1, al], back: [al, -L / 2 + 0.1], front: [al, L / 2 - 0.1], center: [0, 0], bl: [-W / 2 + 0.4, -L / 2 + 0.4], br: [W / 2 - 0.4, -L / 2 + 0.4], fl: [-W / 2 + 0.4, L / 2 - 0.4], fr: [W / 2 - 0.4, L / 2 - 0.4] }[q.at];
    if (q.kind === 'crate' && !Array.isArray(q.at)) at = [q.at === 'left' ? -W * 0.3 : q.at === 'right' ? W * 0.3 : 0, 0];
    if (!at) throw new Error('no place ' + q.at);
    if (!(await U.has('[data-edpart]')) && (await U.has('[data-fl="ed:addpart"]'))) await act('addpart', 300);
    if (!(await U.has('[data-edpart="' + q.kind + '"]'))) throw new Error('no part ' + q.kind + ' for this pen');
    await U.tap('[data-edpart="' + q.kind + '"]', 260); const p = await scr(at[0], at[1]); await U.at(p[0], p[1], 620);
    let s = await state(U); if (s.parts.length < s0.parts.length + (q.kind === 'crate' || q.replaces ? 0 : 1) && !(q.kind === 'stalls')) (R.bad = R.bad || []).push(q.kind + ' did not go in: ' + (s.msg || '?'));
    if (s.sel == null) { (R.bad = R.bad || []).push(q.kind + ' at ' + JSON.stringify(q.at) + ' was refused: ' + s.msg); continue; }
    if (q.type) await U.press(q.type, 320);
    if (q.tri) await U.press('Triangle', 320); if (q.cut) await U.press('Cut corner', 320);
    if (q.shape && q.shape !== 'box') await act('tshape:' + q.shape, 400); if (q.kind === 'gate' && q.gate && q.gate !== 'bars') await act('gate:' + q.gate, 400); if (q.exit && q.exit !== 'left') await act('exit:' + q.exit, 400);
    if (q.name) await set('edarea', q.name);
    if (q.kind === 'stalls') {
      if (Array.isArray(q.at)) { const want = q.side || 'right', now = (await state(U)).parts[(await state(U)).sel].opt.side || 'right'; if (!q.single && /left|right/.test(now) !== /left|right/.test(want)) await act('turn', 600); }
      if (q.w) await set('edp-w', cm(q.w)); if (q.l) await set('edp-l', cm(q.l), 600);
      if (q.single) await act('bb', 500); if (q.gap) await set('edp-gap', cm(q.gap), 600); if (q.n > 1) await set('edbn', q.n, 600); if (q.rows > 1) await set('edrows', q.rows, 700); if (q.alley) await set('edalley', q.alley, 700);
      if (q.rear && !(await U.has('[data-fl="ed:rear:' + q.rear + '"][aria-pressed="true"]'))) await act('rear:' + q.rear, 350); if (q.h) await set('edp-h', cm(q.h)); if (q.trough && q.trough !== 'own') await act('strough:' + q.trough, 350);
    } else if (q.kind === 'area') {
      const n = q.bays > 1 ? q.bays : 1; { const fc = q.fence || 'all', now = (await state(U)).parts[(await state(U)).sel].opt.fence || 'all'; if (fc !== now) await U.press({ open: 'One side open', none: 'None', all: 'All round' }[fc], 300); } if (q.bars) await act('bars', 350);
      const o0 = (await state(U)).parts[s.sel].opt, ax = q.row === 'z' ? 'l' : q.row === 'x' ? 'w' : q.fence === 'open' ? ((q.open || o0.side) === 'left' || (q.open || o0.side) === 'right' ? 'l' : 'w') : q.w >= q.l ? 'w' : 'l';
      await set('edp-w', q.w); await set('edp-l', q.l);
      for (let k = 0; k < 4 && q.open && (await state(U)).parts[s.sel].opt.side !== q.open; k++) { await act('turn', 450); if (k % 2 === 0) continue; }
      if (q.open) { await set('edp-w', q.w); await set('edp-l', q.l); }
      if (n > 1) await set('edbay', n, 500);
      if (n > 1) { await set('edp-' + ax, +(q[ax] / n).toFixed(2)); }
      { const now = (await state(U)).parts[(await state(U)).sel].opt.floor || ''; if ((q.floor || '') !== now) await act('afloor:' + (q.floor || ''), 350); } if (q.cover) await act('cover', 350); if (q.up) await set('edp-up', cm(q.up)); if (q.cover && q.ch) await set('edp-ch', cm(q.ch));
    } else if (q.kind === 'thing') {
      await set('edp-w', cm(q.w)); await set('edp-l', cm(q.l)); if (q.h) await set('edp-h', cm(q.h)); if (q.up) await set('edp-up', cm(q.up));
    } else if (q.kind === 'wall') {
      if (q.along === 'z' && (await state(U)).parts[s.sel].opt.w > 10) await act('turn', 450); const k = (await state(U)).parts[s.sel].opt.w > 10 ? 'w' : 'l'; await set('edp-' + k, q.len); if (q.h) await set('edp-h', cm(q.h)); if (q.bars) await act('bars', 350);
    } else {
      if (q.len) await set('edp-l', cm(q.len)); if ((q.n > 1 || (q.n === 1 && q.type === 'Dry hopper')) && (q.kind === 'drinker' || q.kind === 'feeder')) await set('eddn', q.n);
      if (q.kind === 'gate' && q.slant != null) await set('edp-slant', q.slant, 450); if (q.kind === 'gate' && q.w) await set('edp-w', cm(q.w)); if ((q.kind === 'mat' || q.kind === 'crate') && q.w) await set('edp-w', cm(q.w)); if ((q.kind === 'mat' || q.kind === 'crate') && q.l) await set('edp-l', cm(q.l));
      if (q.h && q.kind !== 'crate') await set('edp-h', cm(q.h)); if (q.depth && (q.kind === 'feeder' || q.kind === 'drinker')) await set('edp-w', cm(q.depth));
      if (q.kind === 'box' && q.l) await set('edp-bl', cm(q.l)); if (q.kind === 'box' && q.w) await set('edp-bw', cm(q.w));
      if (q.shared) await act('share', 350); if (q.leaves) await act('leaves:' + q.leaves, 350); if (q.oneside) await act('onesided', 350);
      if (q.kind === 'crate') { if ((q.turn || 0) % 45) await set('edp-turn', q.turn); else for (let k = 0; k < 8 && ((await state(U)).parts[(await state(U)).sel].turn || 0) !== (q.turn || 0); k++) await act('turn', 350); if (q.sides && (await U.has('[data-fl="ed:sides:' + q.sides + '"]'))) await act('sides:' + q.sides, 350); if (q.swings) await act('swside:' + q.swings, 350); if (q.hinge) await act('hinge:' + q.hinge, 350); }
    }
    if (q.side) for (let k = 0; k < 4; k++) { const o = (await state(U)); const pp = o.parts[o.sel].opt || {}; if (pp.side === q.side || (q.kind === 'stalls' && !q.single && (/left|right/.test(pp.side || 'right') === /left|right/.test(q.side)))) break; await act('turn', 600); }
    if (q.slant) await set('edp-slant', q.slant, 450);
    // a part on the floor that came down beside its place is dragged there
    if (Array.isArray(q.at)) { const o = await state(U), pp = o.parts[o.sel], x = pp.opt && pp.opt.x, z = pp.opt && pp.opt.z; if (x != null && Math.hypot(x / 100 - q.at[0], z / 100 - q.at[1]) > 0.3) await drag(await scr(x / 100, z / 100), await scr(q.at[0], q.at[1])); }
    // a part that landed more than 6 cm off gets its place typed, as a person who reads a drawing does
    if (['feeder', 'drinker', 'gate', 'area', 'thing', 'wall', 'stalls', 'crate', 'mat', 'lamp'].indexOf(q.kind) >= 0) {
      await U.exact('[data-fl-in="edp-px"]');
      for (const ax of ['x', 'z']) {
        if (q['p' + ax] != null || !(await U.has('[data-fl-in="edp-p' + ax + '"]'))) continue;
        const v = await U.peek(() => { const f = window.__flow, e = f.FL.ed, p = e.parts[e.sel], b = f.flEdSpan(e, p); const fr = p.kind === 'feeder' && p.at === 'middle' && p.opt.x != null; return b ? { x: fr ? p.opt.x : (b.x0 + b.x1) / 2, z: fr ? p.opt.z || 0 : (b.z0 + b.z1) / 2, wall: /^(left|right|front|back)$/.test(p.at), free: p.opt && p.opt.x != null || p.kind === 'crate', px: document.querySelector('[data-fl-in="edp-px"]') && document.querySelector('[data-fl-in="edp-px"]').value, pz: document.querySelector('[data-fl-in="edp-pz"]') && document.querySelector('[data-fl-in="edp-pz"]').value } : null; }); if (!v) break;
        const want = Array.isArray(q.at) ? (v.free ? q.at[ax === 'x' ? 0 : 1] : null) : v.wall && q.along != null ? q.along : null; if (want == null) continue;
        const off = want - v[ax] / 100; if (Math.abs(off) <= 0.06 || Math.abs(off) > 1.2) continue;
        if (q.kind === 'gate' && Array.isArray(q.at) && ((q.side === 'left' || q.side === 'right') ? ax === 'x' : ax === 'z')) continue; // in a wall: only along it
        await set('edp-p' + ax, +(parseFloat(v['p' + ax]) + off).toFixed(2), 450);
      }
    }
    if (q.px != null || q.pz != null) await U.exact('[data-fl-in="edp-px"]');
    if (q.px != null && await U.has('[data-fl-in="edp-px"]')) await set('edp-px', q.px, 450); if (q.pz != null && await U.has('[data-fl-in="edp-pz"]')) await set('edp-pz', q.pz, 450);
  }
  if (await U.has('[data-fl="ed:back"]')) await act('back', 300);
  if (c.swap) await act('mirror', 500);
}
// steps in the room after the pen is saved, each what a hand does: { press: 'Add lane' } (a button by its words), { tap: '[data-fl=...]' }, { type: '2' }, { key: 'Enter' },
// { at: [x, y] } (a click on the screen), { drag: [[x, y], [x, y]] }, { wheel: [x, y, n] } (zooms in there), { shot: 'name' }
async function inRoom(U, steps) { for (const q of steps) { if (q.press) await U.press(q.press, 600); else if (q.tap) await U.tap(q.tap, 600); else if (q.type != null) await U.type(String(q.type), 60); else if (q.key) await U.key(q.key, 600); else if (q.at) await U.at(q.at[0], q.at[1], 700); else if (q.drag) await U.drag({ x: q.drag[0][0], y: q.drag[0][1] }, { x: q.drag[1][0], y: q.drag[1][1] }); else if (q.wheel) { await U.page.mouse.move(q.wheel[0], q.wheel[1]); for (let k = 0; k < (q.wheel[2] || 6); k++) { await U.page.mouse.wheel(0, -120); await U.wait(90); } await U.wait(700); } else if (q.shot) await U.shot(q.shot); } }
(async () => {
  const out = [];
  for (const c of list) {
    const t0 = Date.now(), U = await hands('p_' + c.id, {}), R = { id: c.id, bad: [] };
    try {
      await U.farm(); await U.edit(); await U.press('Add room', 600); await U.at(1010, 780, 1700); await U.type('Pens', 50); await U.key('Enter', 350); await U.press('Add the first lane', 650); await U.press('Add pens', 450);
      U.zero(); await U.press(c.base, 550); await until(U, '[data-fl-in]', 4000); await U.type('1', 50); await U.key('Enter', 420);
      if (!(await until(U, '[data-fl="ed:edit:0"]', 6000))) { await U.shot('late'); } await U.tap('[data-fl="ed:edit:0"]', 1500); await until(U, '[data-fl="ed:save"]', 6000);
      await build(U, c, R); await U.wait(500); await U.shot('pen');
      // looked at from the other side, and from above, as a hand turns the picture
      if (process.env.VIEWS !== '0') { const pg = U.page, go = async (dx, dy, n) => { await pg.mouse.move(330, 830); await pg.mouse.down(); await pg.mouse.move(330 + dx / 2, 830 + dy / 2, { steps: 6 }); await pg.mouse.move(330 + dx, 830 + dy, { steps: 6 }); await pg.mouse.up(); await U.wait(500); await U.shot(n); }; await go(430, 0, 'side'); await go(-430, 380, 'top'); } const s = await state(U); R.got = { floor: s.floor, walls: s.walls, wallH: s.wallH, w: s.w, l: s.l, per: s.per, parts: s.parts.map((p) => { const q = Object.assign({}, p); delete q.uid; return q; }) };
      // where the parts on a wall are drawn (cm from the pen's middle)
      (await U.peek(() => { const f = window.__flow, e = f.FL.ed, g = f.flE.group.position; f.flE.group.updateMatrixWorld(true); return e.parts.map((p, i) => { if (['feeder', 'drinker', 'gate'].indexOf(p.kind) < 0) return null; const o = f.flEdObj(i); if (!o) return null; const b = new f.T.Box3().setFromObject(o); return b.isEmpty() ? null : { x: ((b.min.x + b.max.x) / 2 - g.x) * 100, z: ((b.min.z + b.max.z) / 2 - g.z) * 100 }; }); })).forEach((r, i) => { if (r) R.got.parts[i].r = r; });
      R.rows = await U.peek(() => { const f = window.__flow, e = f.FL.ed; return e.parts.filter((p) => p.kind === 'stalls').map((p) => f.flEdBankRects(p, e.w, e.l).map((r) => [Math.round(r.x0), Math.round(r.z0), Math.round(r.x1), Math.round(r.z1), p.n])); });
      await U.tap('[data-fl="ed:save"]', 1300); if (await U.has('[data-fl="ed:one"]')) await U.tap('[data-fl="ed:all"]', 900); Object.assign(R, U.cost());
      if (c.room) await inRoom(U, c.room); if (c.pens > 1) { await U.tap('[data-fl-in="rn:0"]', 150); await U.type(String(c.pens), 50); await U.key('Enter', 700); if (c.mirrored) { if (!(await U.has('[data-fl^="pat:mirror-pairs"]'))) await U.tap('[data-fl="grp:0"]', 500); await U.tap('[data-fl^="pat:mirror-pairs"]', 700); } }
      if (c.then) await inRoom(U, c.then);
      R.room = (await U.state()).room; await U.shot('room');
    } catch (e) { R.bad.push('stopped: ' + String(e.message || e).slice(0, 200)); await U.shot('stop').catch(() => 0); }
    if (U.errs && U.errs.length) R.bad.push('page error ' + U.errs[0]); R.ok = !R.bad.length; R.s = Math.round((Date.now() - t0) / 1000); out.push(R); await U.close().catch(() => 0);
    console.log((R.ok ? 'ok   ' : 'FAIL ') + c.id + ' | ' + (R.clicks || 0) + ' clicks ' + (R.keys || 0) + ' keys | ' + R.s + ' s | ' + (R.bad.join('; ') || (R.got.w + ' x ' + R.got.l + ' | ' + R.got.parts.length + ' parts')));
    fs.writeFileSync(path.join(process.env.OUT, 'pens_' + (process.env.PIDTAG || sh[0]) + '.json'), JSON.stringify(out, null, 1));
  }
})();
