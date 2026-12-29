// farmcase.cjs: a real farm plan (flow/cases/farms.*.json) built from an empty site with the mouse and the keyboard, then held against the plan.
//   . env; CASES=<farms.json> [ONLY=id,id] [SHARD=0/6] OUT=<dir> node tools/farmcase.cjs          node tools/farmcase.cjs score <dir>
// A case: rooms [{ name, stage, x, y, w, l (cm, the plan seen from above), door: 'top'|'bottom'|'left'|'right' (the wall of the main door),
//   doors: [{ wall, at (cm from the left or the top end of that wall), to }] }], ways [{ name, roof, width, pts }].
// How a farmer would do it: rooms of one size that stand in a row are one room and Duplicate; two such rows face to face are "Across a
// corridor"; the first room of each goes where it belongs by hand, with its doors; it is the one the numbers start from, and the copies go
// the way the numbers go. Then the doors that differ and the names that do not follow; then Suggest paths; a way still missing is drawn.
const fs = require('fs'), path = require('path');
const FACE = { bottom: 'down', right: 'right', top: 'up', left: 'left' }, OPP = { bottom: 'top', top: 'bottom', left: 'right', right: 'left' };
const box = (r) => ({ x0: r.x, x1: r.x + r.w, z0: r.y, z1: r.y + r.l });
const clean = (n) => String(n).replace(/ +/g, ' ').trim().slice(0, 40).trim();
// the names Duplicate gives (nextRoomNames in the engine, with no other room there)
function names(first, k) { const b = /^(.*\S )([a-z])$/i.exec(first), a = /^(.*?)(\d+)([a-z])$/i.exec(first) || (b && ['', b[1], '', b[2]]), m = /^(.*?)(\d+)$/.exec(first), out = []; for (let i = 1; i <= k; i++) out.push(a ? a[1] + a[2] + String.fromCharCode(a[3].charCodeAt(0) + i) : m && m[1].trim() ? m[1] + (+m[2] + i) : first + ' ' + (1 + i)); return out; }
// ----- which rooms are one step: rows, and rows face to face -----
function groups(c) {
  const left = c.rooms.map((r, i) => Object.assign({ i }, r)), near = (a, b, t) => Math.abs(a - b) <= t, same = (a, b) => near(a.w, b.w, Math.max(30, a.w * 0.05)) && near(a.l, b.l, Math.max(30, a.l * 0.05)) && String(a.stage).split(/[ +]/)[0] === String(b.stage).split(/[ +]/)[0];
  const rows = [], used = new Set();
  left.forEach((r) => {
    if (used.has(r.i)) return; const horiz = r.door === 'bottom' || r.door === 'top', p = horiz ? 'x' : 'y', q = horiz ? 'y' : 'x', s = horiz ? 'w' : 'l', row = [r]; used.add(r.i);
    for (let go = true; go;) { go = false; left.forEach((t) => { if (used.has(t.i) || t.door !== r.door || !same(r, t) || !near(t[q], r[q], 60)) return; const a = row[0], b = row[row.length - 1]; if (near(t[p], b[p] + b[s], 60)) { row.push(t); used.add(t.i); go = true; } else if (near(t[p] + t[s], a[p], 60)) { row.unshift(t); used.add(t.i); go = true; } }); }
    rows.push({ rooms: row, door: r.door, horiz });
  });
  const out = [], done = new Set();
  rows.forEach((A, i) => {
    if (done.has(i)) return; const first = A.door === 'bottom' || A.door === 'right';
    const j = rows.findIndex((B, k) => { if (k === i || done.has(k) || B.door !== OPP[A.door]) return false; const U = first ? A : B, D = first ? B : A, u = U.rooms[0], d = D.rooms[0], n = U.rooms.length - D.rooms.length; if (!same(u, d) || n < 0 || n > 1) return false; const gap = A.horiz ? d.y - u.y - u.l : d.x - u.x - u.w; return gap >= 80 && gap <= 500 && near(A.horiz ? u.x : u.y, A.horiz ? d.x : d.y, 60); });
    // the room to start from, the way the copies go and how they are numbered: as the names on the plan ask for
    const best = (list) => list.map((q) => { const nm = names(clean(q.rooms[0].name), q.rooms.length - 1); return Object.assign(q, { hit: q.rooms.slice(1).filter((r, k) => clean(r.name) === nm[k]).length }); }).sort((a, b) => b.hit - a.hit)[0];
    done.add(i); if (j < 0) { out.push(best([{ rooms: A.rooms, cor: 0 }, { rooms: A.rooms.slice().reverse(), cor: 0, back: true }])); return; } done.add(j);
    const U = first ? A : rows[j], D = first ? rows[j] : A, u = U.rooms[0], d = D.rooms[0], cor = Math.round(A.horiz ? d.y - u.y - u.l : d.x - u.x - u.w), list = [], eq = U.rooms.length === D.rooms.length;
    [[U.rooms, D.rooms]].concat(eq ? [[D.rooms, U.rooms]] : []).forEach(([a, b]) => [false].concat(eq ? [true] : []).forEach((back) => { const p = back ? a.slice().reverse() : a, q = back ? b.slice().reverse() : b, mix = []; p.forEach((r, k) => { mix.push(r); if (q[k]) mix.push(q[k]); }); list.push({ rooms: p.concat(q), cor, back }, { rooms: mix, cor, back, pairs: true }); }));
    out.push(best(list));
  });
  return out;
}
// the doors of a room on the plan, in metres on the site; the first one is the main door
const wanted = (r) => { const l = (r.doors && r.doors.length ? r.doors : [{ wall: r.door, at: null }]).map((d) => { const h = d.wall === 'top' || d.wall === 'bottom', at = d.at == null ? null : d.at; return { wall: d.wall, at, to: d.to, big: d.w, x: (h ? r.x + (at == null ? r.w / 2 : at) : d.wall === 'left' ? r.x : r.x + r.w) / 100, z: (h ? (d.wall === 'top' ? r.y : r.y + r.l) : r.y + (at == null ? r.l / 2 : at)) / 100 }; }), k = l.findIndex((d) => d.wall === r.door); return k > 0 ? [l[k]].concat(l.filter((d, i) => i !== k)) : l; };
const WALL = (s) => (s.nz > 0.5 ? 'bottom' : s.nz < -0.5 ? 'top' : s.nx > 0.5 ? 'right' : 'left'), offBy = (w, s) => (WALL(s) !== w.wall ? 99 : w.at == null ? 0 : Math.abs(w.wall === 'top' || w.wall === 'bottom' ? w.x - s.x : w.z - s.z));
const TOL = 0.4;
// which door on the plan is which door of the room: the nearest on the same wall first; each once
function match(W, S, names) { const cost = (w, s) => offBy(w, s) + (names && s.to && s.to.kind === 'room' && names[s.to.id] !== clean(w.to || '') ? 100 : 0); /* (a doorway into another room than the plan says is another door) */ const left = S.slice(), out = W.map(() => null); W.map((w, i) => [i, Math.min(...left.map((s) => cost(w, s)))]).sort((a, b) => a[1] - b[1]).forEach(([i]) => { const k = left.map((s, n) => [n, cost(W[i], s)]).sort((a, b) => a[1] - b[1])[0]; if (k && k[1] < 99) out[i] = left.splice(k[0], 1)[0]; }); return { got: out, extra: left.filter((s) => !(s.to && s.to.kind === 'room')) }; } // (the other side of a doorway that its neighbour has on the plan is no extra door)
module.exports = { groups, wanted, match, names, clean };
const SIZE = (r) => Math.max(60, Math.min(r.w, r.l) * 0.1);
const sites = (U, id) => U.peek((q) => { const f = window.__flow; return f.E.doorSites(f.M(), [q]).map((s) => ({ k: s.k, main: s.main, x: s.x / 100, z: s.z / 100, nx: s.nx, nz: s.nz, to: s.to, w: s.w })); }, id);
// in the open room: its doors dragged along their walls, added and deleted until they are the plan's. dx, dz: how far the room stands off the plan
async function doors(U, L, r, id, R, dx, dz) {
  const long = (w) => (w.wall === 'top' || w.wall === 'bottom' ? r.w : r.l), side = (w) => Math.min(w.at, long(w) - w.at), tight = (w) => w.at != null && side(w) < 88 && long(w) > 100, wide = (w) => Math.max(60, Math.min(90, Math.floor((side(w) - 10) / 5) * 10)), narrow = async (p, w) => { await U.at(p.x, p.y, 450); if (await U.has('[data-fl-in="drw"]')) await L.field('drw', String(wide(w) / 100)); if (await U.has('[data-fl="selback"]')) await U.tap('[data-fl="selback"]', 250); }; // (a door close to a corner is a narrow one)
  const W = wanted(r).map((w) => Object.assign({}, w, { x: w.x + dx, z: w.z + dz })), chip = async (k) => U.peek((q) => { const f = window.__flow, L = [...f.labels.values()].find((l) => l.kind === 'door' && l.door === q && l.el && l.el.isConnected && l.el.style.display !== 'none'); if (!L) return null; const b = L.el.getBoundingClientRect(); return b.width > 2 ? { x: b.left + b.width / 2, y: b.top + b.height / 2, w: innerWidth } : null; }, k), fr = async (p) => { const b = await (await U.A.frameElement()).boundingBox(), k = b.width / p.w; return { x: b.x + p.x * k, y: b.y + p.y * k }; };
  const names = {}; (await L.rooms()).forEach((q) => { names[q.id] = q.name; }); const skip = new Set(), taken = new Set(); /* (a doorway into the next room that does not go where this door is: that is another door) */ for (let n = 0; n < Math.max(14, W.length * 3 + 6); n++) {
    const S = (await sites(U, id)).filter((q) => !taken.has(q.k)), M = match(W, S, names), wrong = (k) => !skip.has(k) && (!M.got[k] || offBy(W[k], M.got[k]) > TOL), first = W.findIndex((w, k) => wrong(k) && M.got[k]), i = first >= 0 ? first : W.findIndex((w, k) => wrong(k));
    // (a door the plan makes wide: its width is typed in its card)
    if (i < 0 && !M.extra.filter((s) => !s.main).length) { const g = W.findIndex((w, k) => w.big && !w.did && M.got[k] && Math.abs(M.got[k].w - w.big) > 15); if (g >= 0) { const s = M.got[g], p = await chip(s.k), q = p ? await fr(p) : await L.scr(s.x, s.z); W[g].did = true; await U.at(q.x, q.y, 450); if (await U.has('[data-fl-in="drw"]')) await L.field('drw', String(W[g].big / 100)); if (await U.has('[data-fl="selback"]')) await U.tap('[data-fl="selback"]', 250); continue; } return !skip.size; }
    if (i < 0) { const s = M.extra.find((q) => !q.main), p = await chip(s.k), q = p ? await fr(p) : await L.scr(s.x, s.z); await U.at(q.x, q.y, 450); if (!(await U.has('[data-fl="ddel"]'))) return false; await U.tap('[data-fl="ddel"]', 450); continue; }
    const w = W[i], s = M.got[i] || (i === 0 && S.find((q) => q.main && !(q.to && q.to.kind === 'room')));
    if (i === 0 && s && !M.got[0]) skip.clear(); // (the main door goes to its own place: the place it leaves is free for another)
    if (s) { let p = await chip(s.k), a = p ? await fr(p) : await L.scr(s.x, s.z); if (tight(w) && s.w > wide(w) + 5) { await narrow(a, w); p = await chip(s.k); a = p ? await fr(p) : await L.scr(s.x, s.z); } const b = await L.scr(w.x, w.z); await U.drag(a, b, { steps: 16, rest: 350 }); const t = (await sites(U, id)).find((q) => q.k === s.k); if (!t || Math.hypot(t.x - s.x, t.z - s.z) < 0.05 || (WALL(s) === w.wall && offBy(w, t) > offBy(w, s) - 0.04)) { /* (no nearer: it stays) */ if (s.to && s.to.kind === 'room' && offBy(w, s) > 1) { taken.add(s.k); continue; } (R.stuck = R.stuck || []).push(r.name + ' door ' + w.wall + ' ' + w.at + ' stays ' + offBy(w, s).toFixed(1) + ' m off'); skip.add(i); } }
    else { await U.press('Add door', 350); const b = await L.scr(w.x, w.z); await U.page.mouse.move(b.x - 5, b.y - 3); await U.wait(80); await U.at(b.x, b.y, 500);
      // (a place behind the post of the wall in front: the door came on that one, or nowhere. It is taken back, put on the part of the wall one sees, and slid along)
      { const all = await sites(U, id), was = (q) => S.some((x) => WALL(x) === WALL(q) && Math.hypot(x.x - q.x, x.z - q.z) < 0.05) || (all.length <= S.length + taken.size), nw = all.filter((q) => !was(q));
        if (all.length <= S.length + taken.size || (nw.length && !nw.some((q) => WALL(q) === w.wall))) {
          if (nw.length) { await U.press('Undo', 500); await U.press('Add door', 350); }
          const h = w.wall === 'top' || w.wall === 'bottom', a0 = h ? r.x / 100 + dx : r.y / 100 + dz, len = long(w) / 100;
          for (const u of [0.5, 0.35, 0.65, 0.2, 0.8]) { const p = await L.scr(h ? a0 + len * u : w.x, h ? w.z : a0 + len * u); await U.page.mouse.move(p.x - 5, p.y - 3); await U.wait(80); await U.at(p.x, p.y, 500); const t = (await sites(U, id)).filter((q) => WALL(q) === w.wall && !S.some((x) => WALL(x) === w.wall && Math.hypot(x.x - q.x, x.z - q.z) < 0.05)); if (t.length) break; if ((await sites(U, id)).length > S.length + taken.size) await U.press('Undo', 500); if (!(await U.peek(() => window.__flow.FL.add === 'door'))) await U.press('Add door', 350); }
        } }
       if ((await sites(U, id)).length === S.length + taken.size) { if (process.env.DBG) { await U.shot('door' + (R.nd = (R.nd || 0) + 1)); console.log('   at', Math.round(b.x), Math.round(b.y), await U.peek(() => { const F = window.__flow.FL; return JSON.stringify([F.add, F.msg]); })); } (R.stuck = R.stuck || []).push(r.name + ': no door came on the ' + w.wall + ' at ' + w.at + ': ' + (await U.peek(() => window.__flow.FL.msg || ''))); await U.key('Escape', 250); skip.add(i); } }
    if (await U.has('[data-fl="selback"]')) await U.tap('[data-fl="selback"]', 250);
  }
  return false;
}
async function build(U, L, c, R) {
  const m = (v) => +(v / 100).toFixed(2), G = groups(c), at = {}; R.groups = G.length;
  const rooms = () => L.rooms(), box1 = async (id) => (await rooms()).find((r) => r.id === id);
  const enter = async (b, name, again) => { const p = await L.scr((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2); if (p.off) await L.fit(); await L.near(b, 0, 0); let h = await L.grip(b); if (h.lost && !L.flat) { L.flat = true; await U.press('Plan', 1300); await L.fit(); await L.near(b, 0, 0); await L.still((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2); h = await L.grip(b); } const q = await L.scr(h.x, h.z); if (h.lost) (R.lost = R.lost || []).push(name); await U.at(q.x, q.y, 1100); const o = await U.peek(() => { const f = window.__flow, u = f.ui(); return u.view === 'room' ? u.roomId : ''; }); if (o !== b.id) { if (again) throw new Error('opened ' + (o || 'nothing') + ', not ' + name); await L.up(); await L.fit(); await L.seen((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2); await L.closer([[b.x0, b.z0], [b.x1, b.z1]]); return enter(b, name, true); } await L.still((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2); };
  let last = []; const moved = async (what) => { const now = await rooms(); now.forEach((q) => { const o = last.find((h) => h.id === q.id); if (o && Math.hypot(o.x0 - q.x0, o.z0 - q.z0) > 0.05) (R.moved = R.moved || []).push(what + ' moved ' + q.name + ' by ' + (q.x0 - o.x0).toFixed(2) + ',' + (q.z0 - o.z0).toFixed(2)); }); last = now; };
  // (PATHS=<dir>: the rooms and doors as an earlier run left them, only the ways again)
  if (process.env.PATHS) { const D = JSON.parse(fs.readFileSync(process.env.PATHS + '/farm_' + c.id + '.json', 'utf8')).doc; D.paths = []; delete D.pathsOff; await U.peek((d) => { const f = window.__flow, M = f.M(); Object.keys(M).forEach((k) => delete M[k]); Object.assign(M, d); f.sync('all'); f.histReset(); f.reframe(300); f.put({}); }, D); await U.wait(900); await L.fit(); }
  else for (const g of G) {
    const r = g.rooms[0], had = await rooms(), T = 0.5; last = had; // the plan's sizes run from wall to wall; a typed size is the inside, the app's walls are 25 cm each
    // a new room goes in at the corner left of its door: it grows from there
    const cx = m(r.door === 'bottom' || r.door === 'left' ? r.x + 200 : r.x + r.w - 200), cz = m(r.door === 'bottom' || r.door === 'right' ? r.y + r.l - 200 : r.y + 200);
    await U.press(had.length ? 'Add room' : 'Add the first room', had.length ? 800 : 1500);
    if (had.length) { await L.seen(cx, cz); const p = await L.scr(cx, cz); await U.page.mouse.move(p.x - 6, p.y - 4); await U.wait(100); await U.at(p.x, p.y, 1200); }
    await U.type(clean(r.name), 30); await U.key('Enter', 350);
    const nw = (await rooms()).find((q) => !had.some((h) => h.id === q.id)); await moved('adding ' + r.name); if (!nw) throw new Error('no room came for ' + r.name); at[r.i] = nw.id;
    if (!(await U.has('[data-fl-in="rmname"]'))) await U.tap('[data-fl="rsz:open"]', 420); const side = r.door === 'left' || r.door === 'right';
    if (r.door !== 'bottom') { await U.face({ down: 0, right: 1, up: 2, left: 3 }[FACE[r.door]]); if (!(await U.has('[data-fl-in="rmname"]'))) await U.tap('[data-fl="rsz:open"]', 420); }
    // (a room's width runs along its door wall. Rooms of a row are not all as wide to the centimetre: the row gets the size most of them have, so that its end stands where it belongs)
    const mid = (k) => { const v = g.rooms.filter((q) => (q.door === 'left' || q.door === 'right') === side).map((q) => q[k]).sort((a, b) => a - b); return v[Math.floor(v.length / 2)]; };
    await L.field('rmw', +(m(side ? mid('l') : mid('w')) - T).toFixed(2)); await L.field('rml', +(m(side ? mid('w') : mid('l')) - T).toFixed(2));
    if (await U.has('[data-fl="selback"]')) await U.tap('[data-fl="selback"]', 300);
    await L.up(); last = last.filter((q) => q.id !== nw.id); await moved('the size of ' + r.name); last = last.filter((q) => q.id !== nw.id);
    let b = await box1(nw.id), dx = m(r.x) - b.x0, dz = m(r.y) - b.z0;
    for (let k = 0; k < 3 && Math.hypot(dx, dz) > 0.25; k++) { const b0 = b, w0 = [dx, dz]; await L.drag(b, dx, dz); b = await box1(nw.id); dx = m(r.x) - b.x0; dz = m(r.y) - b.z0; if (process.env.DBG && Math.hypot(dx, dz) > 0.25) console.log('  drag', r.name, 'by', w0.map((v) => v.toFixed(2)).join(','), 'left', dx.toFixed(2), dz.toFixed(2), '| size', (b.x1 - b.x0).toFixed(2), (b.z1 - b.z0).toFixed(2), '| said', await U.peek(() => window.__flow.FL.msg || '')); }
    await moved('putting ' + r.name + ' in place');
    if (g.rooms.length > 1) {
      await enter(b, r.name); if (r.doors && r.doors.length) { await doors(U, L, r, b.id, R, b.x0 - m(r.x), b.z0 - m(r.y)); }
      if (!(await U.has('[data-fl="rsz:open"]'))) throw new Error('did not open ' + r.name); if (!(await U.has('[data-fl-in="rmname"]'))) await U.tap('[data-fl="rsz:open"]', 420); await U.press('Duplicate room', 420); await U.type(String(g.rooms.length - 1), 40);
      if (g.cor) { await U.tap('[data-fl="dup:cor"]', 300); await L.field('dupc', m(g.cor)); }
      { const hz = r.door === 'bottom' || r.door === 'top', S = g.rooms.filter((q) => q.door === r.door), a = S[0], z = S[S.length - 1], n = S.length - 1, gap = n ? Math.max(0, Math.round(hz ? Math.abs(z.x - a.x) / n - a.w : Math.abs(z.y - a.y) / n - a.l)) : 0; /* (one distance for all copies: the one that brings the last where it belongs) */ if (n && Math.abs((await U.peek(() => +document.querySelector('[data-fl-in="dupg"]').value)) - m(gap)) > 0.015) await L.field('dupg', m(gap)); } if (g.back) await U.tap('[data-fl="dup:back"]', 250); if (g.pairs && g.rooms.length > 3) await U.tap('[data-fl="dup:pairs"]', 250); await U.tap('[data-fl="dup:go"]', 1300);
      await moved('duplicating ' + r.name); await L.up();
    }
    await L.fit();
  }
  // the doors that differ from the row they are in, the doors of the rooms that stand alone, and the names that do not follow
  const fixRooms = async () => { const P = pair(c, await rooms()), todo = []; for (const [r, q] of P) { if (!q) continue; const W = wanted(r), M = match(W.map((w) => Object.assign({}, w, { x: w.x + q.x0 - m(r.x), z: w.z + q.z0 - m(r.y) })), await sites(U, q.id)), dr = r.doors && r.doors.length && (M.got.some((s, k) => !s || offBy(Object.assign({}, W[k], { x: W[k].x + q.x0 - m(r.x), z: W[k].z + q.z0 - m(r.y) }), s) > TOL || (W[k].big && Math.abs(s.w - W[k].big) > 15)) || M.extra.length), nm = q.name !== clean(r.name); if (dr || nm) todo.push([r, q, dr, nm]); }
  if (!R.fix) R.fix = { doors: todo.filter((t) => t[2]).length, names: todo.filter((t) => t[3]).length }; else R.fix.again = todo.map((t) => t[0].name);
  // (a name that another room still has is typed all the same: names may repeat while they are being changed)
  for (const [r, q, dr, nm] of todo) { try { await L.fit(); await enter(q, r.name); if (nm) { if (!(await U.has('[data-fl-in="rmname"]'))) await U.tap('[data-fl="rsz:open"]', 420); await L.field('rmname', clean(r.name)); if (await U.has('[data-fl="selback"]')) await U.tap('[data-fl="selback"]', 250); } if (dr) await doors(U, L, r, q.id, R, q.x0 - m(r.x), q.z0 - m(r.y)); } catch (e) { (R.stuck = R.stuck || []).push(r.name + ': ' + String(e.message || e).slice(0, 120)); } await L.up(); } };
  if (!process.env.PATHS) await fixRooms();
  await L.fit(); R.rooms = await rooms(); await U.shot('a');
  // the plan's ways as they lie between the rooms that were built: walls of 25 cm add up, a person draws a corridor between the rooms they see
  { const P = pair(c, R.rooms).filter(([, b]) => b), to = (q) => { const l = P.map(([r, b]) => { const x = Math.max(r.x, Math.min(r.x + r.w, q[0])), y = Math.max(r.y, Math.min(r.y + r.l, q[1])); return { d: Math.hypot(q[0] - x, q[1] - y), dx: b.x0 * 100 + (x - r.x) * (b.x1 - b.x0) * 100 / r.w - x, dy: b.z0 * 100 + (y - r.y) * (b.z1 - b.z0) * 100 / r.l - y }; }).filter((e) => e.d < 500).sort((a, b) => a.d - b.d).slice(0, 4), n = l.reduce((a, e) => a + 1 / (e.d + 20), 0); return n ? [Math.round(q[0] + l.reduce((a, e) => a + e.dx / (e.d + 20), 0) / n), Math.round(q[1] + l.reduce((a, e) => a + e.dy / (e.d + 20), 0) / n)] : q; };
    // (a straight leg stays straight: its ends share the shift across it)
    c.ways = c.ways.map((w) => { const Q = w.pts.map(to); w.pts.slice(1).forEach((b, i) => { const a = w.pts[i]; [0, 1].forEach((k) => { if (Math.abs(a[k] - b[k]) < 5) { const v = Math.round((Q[i][k] + Q[i + 1][k]) / 2); Q[i][k] = v; Q[i + 1][k] = v; } }); }); return Object.assign({}, w, { pts: Q }); }); R.plan = c.ways.map((w) => w.pts); }
  // the ways: suggested first, then what is missing is drawn
  await L.suggest(); R.sugg = await L.paths(); R.ways = c.ways.map((w) => cover(w, R.sugg)); await U.shot('b'); await L.plan(); await L.fit(); await U.shot('c');
  // a farmer looks over what was suggested: a way the farm does not have is picked and deleted, one that runs on too far has its end pulled back
  R.self = { ways: R.ways.filter((v) => v.ok).length, n: c.ways.length, extra: needless(c, R.sugg).map((v) => Math.round(v)) }; R.del = 0; R.cut = 0;
  const idPaths = () => U.peek(() => window.__flow.pathDoc().map((p) => ({ id: p.id, w: p.w || 120, pts: p.pts, auto: !!p.auto }))), left = new Set();
  // the runs of a path that are on a way of the plan and off all of them: [{ on, from, to }] in cm along it
  const runs = (p) => { const S = []; let at = 0; p.pts.slice(1).forEach((b, i) => { const a = p.pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(l / 50)); for (let m = 0; m < k; m++) { const q = [a[0] + (b[0] - a[0]) * (m + 0.5) / k, a[1] + (b[1] - a[1]) * (m + 0.5) / k], on = onPlan(c, q, p.w, p.auto), z = S[S.length - 1]; if (z && z.on === on) z.to = at + l * (m + 1) / k; else S.push({ on, from: at + l * m / k, to: at + l * (m + 1) / k }); } at += l; }); return S; };
  const spot = (id) => U.peek((q) => { const f = window.__flow, p = f.pathDoc().find((x) => x.id === q), C = f.renderer.domElement, b = C.getBoundingClientRect(); if (!p) return null; const segs = p.pts.slice(1).map((e, k) => [p.pts[k], e, Math.hypot(e[0] - p.pts[k][0], e[1] - p.pts[k][1])]).sort((x, y) => y[2] - x[2]); for (const [a, e] of segs) for (const t of [0.5, 0.4, 0.6, 0.25, 0.75, 0.1, 0.9]) { const x = (a[0] + (e[0] - a[0]) * t) / 100, z = (a[1] + (e[1] - a[1]) * t) / 100, s = f.pathScr(x, z), X = s.x, Y = s.y; if (document.elementFromPoint(X, Y) === C && f.pathAt(X, Y) === q) return [x, z]; } return null; }, id);
  const pick = async (p) => { if (await U.has('[data-pa="unsel"]')) await U.tap('[data-pa="unsel"]', 250); let at = null; for (let k = 0; k < 2 && !at; k++) { if (k) { const P = p.pts.map((q) => [m(q[0]), m(q[1])]); await L.fit(); await L.closer(P); } at = await spot(p.id); } if (!at) return false; const q = await L.still(at[0], at[1]); await U.at(q.x, q.y, 380); return (await U.peek(() => window.__flow.pathSel)) === p.id; };
  const lenOf = (P) => P.slice(1).reduce((n, q, k) => n + Math.hypot(q[0] - P[k][0], q[1] - P[k][1]), 0), tolOf = (w, auto) => Math.max(45, Math.min(250, w.width * 0.3), auto ? 0 : lenOf(w.pts) * 12 / 640); /* (12 px with the whole way in view: nearer than that nobody sees that it is off its line) */
  const lie = (A, B, tol) => { let n = 0, on = 0; A.slice(1).forEach((b, i) => { const a = A[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(l / 40)); for (let m = 0; m < k; m++) { const q = [a[0] + (b[0] - a[0]) * (m + 0.5) / k, a[1] + (b[1] - a[1]) * (m + 0.5) / k]; n += l / k; if (B.slice(1).some((e, j) => { const c0 = B[j], dx = e[0] - c0[0], dz = e[1] - c0[1], L = Math.hypot(dx, dz) || 1, t = Math.max(0, Math.min(1, ((q[0] - c0[0]) * dx + (q[1] - c0[1]) * dz) / L / L)); return Math.hypot(q[0] - c0[0] - t * dx, q[1] - c0[1] - t * dz) <= tol && (l < 100 || L < 100 || Math.abs((b[0] - a[0]) * dx + (b[1] - a[1]) * dz) / l / L > 0.9); })) on += l / k; } }); return n ? on / n : 0; };
  const lookOver = async () => {
    for (let n = 0; n < 60; n++) {
      const DS = await U.peek(() => { const f = window.__flow; return f.E.doorSites(f.M()).map((q) => [q.x, q.z]); }), PP = await idPaths(), onWay = (d, p) => p.pts.slice(1).some((e, j) => { const a = p.pts[j], dx = e[0] - a[0], dz = e[1] - a[1], t = Math.max(0, Math.min(1, ((d[0] - a[0]) * dx + (d[1] - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(d[0] - a[0] - t * dx, d[1] - a[1] - t * dz) <= p.w / 2 + 50; }), byDoor = (q, p) => DS.some((d) => Math.hypot(d[0] - q[0], d[1] - q[1]) < 70 && !PP.some((o) => o.id !== p.id && onWay(d, o))); // (a door that this way is needed for)
      let job = null; for (const p of await idPaths()) { if (left.has(p.id)) continue;
        // (a way from one way of the plan to another that the plan does not have: two buildings that are not joined)
        if (lenOf(p.pts) > 250 && !byDoor(p.pts[0], p) && !byDoor(p.pts[p.pts.length - 1], p) && c.ways.reduce((n, w) => n + lie(p.pts, w.pts, tolOf(w)), 0) < 0.35) { job = { p, del: true }; break; } const S = runs(p), len = S[S.length - 1].to, off = S.filter((q) => !q.on).reduce((a, q) => a + q.to - q.from, 0), on = len - off, A = S[0], Z = S[S.length - 1], N = p.pts.length, seg = (i) => Math.hypot(p.pts[i + 1][0] - p.pts[i][0], p.pts[i + 1][1] - p.pts[i][1]);
        // (the few steps from a door to a way of the plan stay: a plan seldom draws them, but the door needs them)
        const onP = (q) => c.ways.some((w) => lie([[q[0] - 20, q[1]], [q[0] + 20, q[1]]], w.pts, w.width / 2 + 130) > 0.4 || lie([[q[0], q[1] - 20], [q[0], q[1] + 20]], w.pts, w.width / 2 + 130) > 0.4);
        if (len <= 1200 && ((byDoor(p.pts[0], p) && onP(p.pts[N - 1])) || (byDoor(p.pts[N - 1], p) && onP(p.pts[0])))) continue;
        if (off < 150) continue; if (on < 150 || on < len * 0.35) { job = { p, del: true }; break; }
        if (!Z.on && Z.to - Z.from >= 150 && Z.to - Z.from < seg(N - 2)) { job = { p, i: N - 1, k: N - 2, cut: Z.to - Z.from }; break; } if (!A.on && A.to >= 150 && A.to < seg(0)) { job = { p, i: 0, k: 1, cut: A.to }; break; }
        if (off >= 600) { job = { p, del: true }; break; } }
      if (!job) break; const p = job.p; if (!(await pick(p))) { left.add(p.id); (R.nopick = R.nopick || []).push(p.id); continue; }
      if (job.del) { await U.key('Delete', 420); if ((await idPaths()).some((q) => q.id === p.id)) left.add(p.id); else R.del++; continue; }
      const e = p.pts[job.i], o = p.pts[job.k], l = Math.hypot(e[0] - o[0], e[1] - o[1]), u = job.cut / l, to = [m(e[0] + (o[0] - e[0]) * u), m(e[1] + (o[1] - e[1]) * u)]; await L.seen(m(e[0]), m(e[1])); await L.seen(to[0], to[1]);
      const a = await L.still(m(e[0]), m(e[1])), b = await L.scr(to[0], to[1]); await U.drag(a, b, { steps: 12, rest: 350 }); const now = (await idPaths()).find((q) => q.id === p.id); if (!now || runs(now).filter((q) => !q.on).reduce((h, q) => h + q.to - q.from, 0) > job.cut - 100) left.add(p.id); else R.cut++;
    }
    if (await U.has('[data-pa="unsel"]')) await U.tap('[data-pa="unsel"]', 250); await U.key('Escape', 200); await L.fit();
  };
  // is a way of the plan there: a path runs on its line (not just somewhere near it) along nearly all of it, and which width it has there
  const there = (w, P) => { const mine = P.filter((p) => lie(p.pts, w.pts, tolOf(w, p.auto)) * lenOf(p.pts) > Math.min(100, lenOf(w.pts) * 0.4)); let part = 0; { const k = Math.max(2, Math.round(lenOf(w.pts) / 40)); let hit = 0, n = 0; w.pts.slice(1).forEach((b, i) => { const a = w.pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m0 = Math.max(1, Math.round(l / 40)); for (let m = 0; m < m0; m++) { const e = [a[0] + (b[0] - a[0]) * (m + 0.3) / m0, a[1] + (b[1] - a[1]) * (m + 0.3) / m0], g = [a[0] + (b[0] - a[0]) * (m + 0.7) / m0, a[1] + (b[1] - a[1]) * (m + 0.7) / m0]; n++; if (mine.some((p) => lie([e, g], p.pts, tolOf(w, p.auto)) > 0.5)) hit++; } }); part = hit / (n || 1); void k; } const big = mine.slice().sort((a, b) => lie(b.pts, w.pts, tolOf(w)) * lenOf(b.pts) - lie(a.pts, w.pts, tolOf(w)) * lenOf(a.pts))[0]; return { part, mine, big, wideOk: !!big && Math.abs(big.w - w.width) <= Math.max(12, w.width * 0.1) }; };
  const setWide = async (w) => { if (!(await U.has('[data-pa-in="w"]'))) return false; await U.tap('[data-pa-in="w"]', 120); await U.type(String(m(w.width)), 30); await U.key('Enter', 380); return true; };
  const off = async () => { if (await U.has('[data-pa="unsel"]')) await U.tap('[data-pa="unsel"]', 250); await U.key('Escape', 200); };
  { const now = await L.paths(); R.ways1 = c.ways.map((w) => cover(w, now)); }
  R.drawn = 0; R.wide = 0;
  // a way is drawn point by point; when it ends early, on another way it touches, it is taken up again from there. Its width is typed once it stands
  const drawWay = async (w) => {
    await off(); const pts = w.pts; await L.fit(); for (const q of pts) await L.seen(m(q[0]), m(q[1])); await L.closer(pts.map((q) => [m(q[0]), m(q[1])]));
    let k = 0; for (let go = 0; go < 3 && k < pts.length - 1; go++) {
      if (go) await off(); const had = new Set((await idPaths()).map((p) => p.id));
      await U.press('Add path', 450); const from = k; for (let q = from; q < pts.length; q++) { const s = await L.scr(m(pts[q][0]), m(pts[q][1])); if (!(await L.drawing())) break; await U.at(s.x, s.y, 330); k = q; } if (await L.drawing()) await U.key('Enter', 500); R.drawn++; if (k === from) break;
      const sel = await U.peek(() => window.__flow.pathSel); if (sel && w.width <= 2000 && w.width >= 60 && (!had.has(sel) || lie((await idPaths()).find((p) => p.id === sel).pts, w.pts, tolOf(w)) > 0.6)) await setWide(w);
    }
  };
  // the ways looked over: what the farm does not have goes, what lies beside its place is taken away and drawn where it belongs, and the widths are typed
  const goOver = async () => {
    await lookOver(); let did = 0;
    for (const w of c.ways) {
      const P = await idPaths(), v = there(w, P);
      // (two ways of the plan in one line, not equally wide, laid as one: its end is pulled back to where they meet, and the other is drawn by itself)
      { const o = !w.split && v.part >= 0.85 && !v.wideOk && v.big && w.pts.length === 2 && lenOf(w.pts) > 200 && c.ways.find((q) => q !== w && lenOf(q.pts) > lenOf(w.pts) && Math.abs(q.width - w.width) > Math.max(12, w.width * 0.1) && lie(v.big.pts, q.pts, tolOf(q)) > 0.3);
        if (o) { w.split = true; const to = (q, T) => Math.min(...T.slice(1).map((b, i) => { const a = T[i], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a[0] + t * dx - q[0], a[1] + t * dz - q[1]); })), J = to(w.pts[0], o.pts) < to(w.pts[1], o.pts) ? w.pts[0] : w.pts[1], F = J === w.pts[0] ? w.pts[1] : w.pts[0], B = v.big.pts, d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), e = d(B[0], F) < d(B[B.length - 1], F) ? 0 : B.length - 1, n = e ? e - 1 : 1;
          if (d(B[e], F) < 300 && to(J, [B[e], B[n]]) < 100 && (await pick(v.big))) { const vz = Math.abs(B[e][0] - B[n][0]) < Math.abs(B[e][1] - B[n][1]), T = vz ? [B[e][0], J[1]] : [J[0], B[e][1]]; await L.seen(m(B[e][0]), m(B[e][1])); await L.seen(m(T[0]), m(T[1])); const a = await L.still(m(B[e][0]), m(B[e][1])), b = await L.scr(m(T[0]), m(T[1])); await U.drag(a, b, { steps: 12, rest: 350 }); R.split = (R.split || 0) + 1; did++; await drawWay(w); continue; } await off(); } }
      if (v.part >= 0.85) { if (!v.wideOk && w.width >= 60 && w.width <= 2000 && !c.ways.some((o) => o !== w && lenOf(o.pts) > lenOf(w.pts) && lie(v.big.pts, o.pts, tolOf(o)) > 0.6)) { if (await pick(v.big)) { if (await setWide(w)) { R.wide++; did++; } } else (R.nowide = R.nowide || []).push(w.name); await off(); } continue; }
      if ((w.tries = (w.tries || 0) + 1) > 2) continue; did++;
      for (const p of P) { if (lie(p.pts, w.pts, Math.max(w.width / 2, 100) + 30) < 0.6 || c.ways.some((o) => o !== w && lie(p.pts, o.pts, tolOf(o)) > 0.6)) continue; if (await pick(p)) { await U.key('Delete', 420); R.del++; } }
      await drawWay(w);
    }
    // one way lying on another: one of the two goes
    { const P = await idPaths(); const gone = new Set(); for (const p of P) { if (gone.has(p.id)) continue; const q = P.find((x) => x.id !== p.id && !gone.has(x.id) && (lenOf(x.pts) > lenOf(p.pts) || (lenOf(x.pts) === lenOf(p.pts) && x.id < p.id)) && lie(p.pts, x.pts, 40) > 0.9); if (q && (await pick(p))) { await U.key('Delete', 420); gone.add(p.id); R.del++; did++; } } }
    await off(); return did;
  };
  const few = c.ways.length <= 40; if (few) for (let k = 0; k < 3 && (await goOver()); k++);
  // and the doors: one that nobody had placed may have gone along its wall to where the way came
  if (await U.has('[data-pa="unsel"]')) await U.tap('[data-pa="unsel"]', 250); await U.key('Escape', 200); { const st = R.stuck; R.stuck = null; await L.fit(); await fixRooms(); R.stuck2 = R.stuck; R.stuck = st; await L.fit(); }
  if (few) { for (let k = 0; k < 2 && (await goOver()); k++); await L.fit(); }
  R.doc = await U.peek(() => JSON.parse(JSON.stringify(window.__flow.M()))); R.sites = await U.peek(() => { const f = window.__flow; return f.E.doorSites(f.M()).map((s) => ({ room: s.room, k: s.k, main: s.main, x: s.x / 100, z: s.z / 100, nx: s.nx, nz: s.nz, to: s.to })); });
  R.all = await L.paths(); { const P = await idPaths(); R.waysEnd = c.ways.map((w) => { if (!few) return cover(w, R.all); const v = there(w, P); return { ok: v.part >= 0.75, part: +v.part.toFixed(2), width: v.big ? v.big.w : 0, wideOk: v.wideOk }; }); } /* (on its line, not just near it) */ await U.key('Escape', 250); if (!(await U.peek(() => !!window.__flow.ui().plan))) await U.press('Plan', 1300); await L.fit(); await U.shot('d'); await U.press('3D', 1200); await L.fit(); await U.shot('e'); R.check = await L.check();
}
// is this way of the plan there: three quarters of it lie on a path about as wide
function cover(w, P) {
  const pts = [], len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]); w.pts.slice(1).forEach((b, i) => { const a = w.pts[i], l = len(a, b) || 1, n = Math.max(1, Math.round(l / 50)), u = l > w.width * 1.2 ? [(b[0] - a[0]) / l, (b[1] - a[1]) / l] : null; for (let k = 0; k <= n; k++) pts.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, u]); });
  // (a way that crosses this one is not this one: it has to run the same way)
  const same = (p, a, b) => !p[2] || Math.abs(p[2][0] * (b[0] - a[0]) + p[2][1] * (b[1] - a[1])) >= 0.8 * len(a, b), d = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], q = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / q)); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz); }, by = {};
  let hit = 0; pts.forEach((p) => { const q = P.find((x) => x[1].slice(1).some((b, i) => same(p, x[1][i], b) && d(p, x[1][i], b) <= Math.max(w.width, x[0]) / 2 + 60)); if (q) { hit++; by[q[0]] = (by[q[0]] || 0) + 1; } });
  const wd = +(Object.keys(by).sort((a, b) => by[b] - by[a])[0] || 0), part = hit / pts.length; return { ok: part >= 0.75, part: +part.toFixed(2), width: wd, wideOk: Math.abs(wd - w.width) <= Math.max(25, w.width * 0.12) };
}
// which room on the plan is which room that was built
function pair(c, rs) { const pool = rs.slice(); return c.rooms.map((r) => { const b = box(r), k = pool.map((q, i) => [i, Math.hypot(q.x0 * 100 - b.x0, q.z0 * 100 - b.z0) + Math.hypot(q.x1 * 100 - b.x1, q.z1 * 100 - b.z1)]).sort((a, z) => a[1] - z[1])[0]; return [r, k ? pool.splice(k[0], 1)[0] : null]; }); }
// is a place on a path of this width on a way of the plan
function onPlan(c, q, pw, auto) { const d = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], k = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / k)); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz); }; return c.ways.some((w) => w.pts.slice(1).some((e, j) => d(q, w.pts[j], e) <= Math.max(w.width / 2, 40) + Math.max(60, auto ? 0 : w.pts.slice(1).reduce((n, b, i) => n + Math.hypot(b[0] - w.pts[i][0], b[1] - w.pts[i][1]), 0) * 12 / 640))); }
// the length of the ways that is on no way of the plan, and of all of them (m)
function needless(c, P) { let n = 0, h = 0; const d = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], q = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / q)); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz); }; P.forEach((p) => p[1].slice(1).forEach((b, i) => { const a = p[1][i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(l / 50)); for (let m = 0; m < k; m++) { const q = [a[0] + (b[0] - a[0]) * (m + 0.5) / k, a[1] + (b[1] - a[1]) * (m + 0.5) / k]; n += l / k; if (c.ways.some((w) => w.pts.slice(1).some((e, j) => d(q, w.pts[j], e) <= (w.width + p[0]) / 2 + 100))) h += l / k; } })); return [(n - h) / 100, n / 100]; }
function score(c, R) {
  const o = { id: c.id, n: 0, ok: 0, miss: [] }, put = (w, ok, t) => { o.n += w; if (ok) o.ok += w; else o.miss.push(t); }; if (!R || !R.rooms) { o.n = c.rooms.length * 3; o.pct = 0; o.miss.push((R && R.bad.join('; ')) || 'not built'); return o; }
  const pool = R.rooms.slice(), rot = { bottom: 0, right: 90, top: 180, left: 270 };
  c.rooms.forEach((r) => { const b = box(r), t = Math.max(60, SIZE(r)); const k = pool.map((q, i) => [i, Math.hypot(q.x0 * 100 - b.x0, q.z0 * 100 - b.z0) + Math.hypot(q.x1 * 100 - b.x1, q.z1 * 100 - b.z1)]).sort((a, z) => a[1] - z[1])[0]; if (!k) { put(3, false, r.name + ' is not there'); return; } const q = pool.splice(k[0], 1)[0];
    put(1, Math.abs((q.x1 - q.x0) * 100 - r.w) <= t && Math.abs((q.z1 - q.z0) * 100 - r.l) <= t, r.name + ' is ' + (q.x1 - q.x0).toFixed(1) + ' × ' + (q.z1 - q.z0).toFixed(1) + ', not ' + r.w / 100 + ' × ' + r.l / 100); put(1, Math.hypot(q.x0 * 100 - b.x0, q.z0 * 100 - b.z0) <= t * 1.5, r.name + ' stands ' + (Math.hypot(q.x0 * 100 - b.x0, q.z0 * 100 - b.z0) / 100).toFixed(1) + ' m off'); put(1, q.rot === rot[r.door], r.name + ' faces ' + q.rot + ', not ' + r.door); });
  c.ways.forEach((w, i) => { put(2, R.waysEnd && R.waysEnd[i].ok, w.name + ': ' + (R.waysEnd ? Math.round(R.waysEnd[i].part * 100) : 0) + '% there'); if (R.waysEnd && R.waysEnd[i].ok) put(1, R.waysEnd[i].wideOk, w.name + ' is ' + R.waysEnd[i].width + ' wide, not ' + w.width); });
  if (R.sites) { pair(c, R.rooms).forEach(([r, q]) => { if (!q) return; put(1, q.name === clean(r.name), r.name + ' is called ' + q.name); if (!(r.doors && r.doors.length)) return; const dx = q.x0 - r.x / 100, dz = q.z0 - r.y / 100, W = wanted(r).map((w) => Object.assign({}, w, { x: w.x + dx, z: w.z + dz })), M = match(W, R.sites.filter((s) => s.room === q.id)); W.forEach((w, k) => put(1, M.got[k] && offBy(w, M.got[k]) <= 1.5, r.name + ': door on the ' + w.wall + ' at ' + w.at + (M.got[k] ? ' is ' + offBy(w, M.got[k]).toFixed(1) + ' m off' : ' is missing'))); M.extra.forEach((s) => put(1, false, r.name + ': a door on the ' + WALL(s) + ' that is not on the plan')); });
    const N = needless(c, R.all); put(3, N[0] <= Math.max(6, N[1] * 0.1), Math.round(N[0]) + ' m of ' + Math.round(N[1]) + ' m of ways are not on the plan'); }
  // (a room that the plan only enters from outside, or through another room, has no way to it)
  const alone = c.rooms.filter((r) => r.doors && r.doors.length && r.doors.every((d) => /outside|yard/i.test(d.to) || c.rooms.some((q) => q.name === d.to))).map((r) => 'no way to ' + clean(r.name)), bad = ((R.check && R.check.bad) || []).filter((b) => alone.indexOf(b) < 0); put(Math.max(1, bad.length), !bad.length, bad.join('; ')); if (R.bad.length) put(2, false, R.bad.join('; ')); o.pct = +(100 * o.ok / o.n).toFixed(1); return o;
}
if (require.main === module) {
  const cases = JSON.parse(fs.readFileSync(process.env.CASES, 'utf8'));
  if (process.argv[2] === 'groups') cases.forEach((c) => { const g = groups(c); console.log(c.id, c.rooms.length + ' rooms in ' + g.length + ' steps:', g.map((q) => q.rooms[0].name + (q.rooms.length > 1 ? ' ×' + q.rooms.length : '') + (q.cor ? ' (corridor ' + q.cor + ')' : '')).join(', ')); });
  else if (process.argv[2] === 'score') {
    const dir = process.argv[3], got = {}; fs.readdirSync(dir).filter((f) => /^farm_.*\.json$/.test(f)).forEach((f) => { const r = JSON.parse(fs.readFileSync(dir + '/' + f, 'utf8')); got[r.id] = r; });
    const S = cases.filter((c) => got[c.id] || !process.env.PART).map((c) => Object.assign(score(c, got[c.id]), { w: c.weight || 1, r: got[c.id] })); S.forEach((s) => { const r = s.r || {}; const sg = (r.ways || []).filter((x) => x.ok).length; console.log(String(s.pct).padStart(5) + '% ' + s.id + ' | ' + (r.rooms || []).length + ' rooms, ' + (r.clicks || 0) + ' clicks, ' + (r.drags || 0) + ' drags | ways suggested ' + sg + '/' + (r.ways || []).length + ', deleted ' + (r.del || 0) + ', cut ' + (r.cut || 0) + ', drawn ' + (r.drawn || 0) + ' | ' + s.miss.join('; ').slice(0, 420)); });
    const a = S.reduce((q, s) => q + s.w * s.pct, 0) / S.reduce((q, s) => q + s.w, 0); console.log(S.length + ' farms | weighted ' + a.toFixed(1) + '% | plain ' + (100 * S.reduce((q, s) => q + s.ok, 0) / S.reduce((q, s) => q + s.n, 0)).toFixed(1) + '%');
  } else (async () => {
    const { hands } = require('./farmer.cjs'), { lib } = require('./farmlib.cjs'), only = (process.env.ONLY || '').split(',').filter(Boolean), sh = (process.env.SHARD || '0/1').split('/').map(Number);
    for (const c of cases.filter((q) => !only.length || only.includes(q.id)).sort((a, b) => groups(b).length - groups(a).length).filter((q, i) => i % sh[1] === sh[0])) {
      const t0 = Date.now(), U = await hands(c.id, {}), L = lib(U), R = { id: c.id, bad: [] };
      try { await L.empty(); await build(U, L, c, R); } catch (e) { R.bad.push('stopped: ' + String(e.message || e).slice(0, 220)); await U.shot('stop').catch(() => 0); try { R.rooms = R.rooms || await L.rooms(); } catch (e2) { /* the page went */ } }
      Object.assign(R, U.cost ? U.cost() : {}); if (U.errs && U.errs.length) R.bad.push('page error ' + U.errs[0]); R.s = Math.round((Date.now() - t0) / 1000); await U.close().catch(() => 0);
      fs.writeFileSync(path.join(process.env.OUT, 'farm_' + c.id + '.json'), JSON.stringify(R)); const s = score(c, R); console.log((s.pct || 0) + '% ' + c.id + ' | ' + R.s + ' s | ' + (R.clicks || 0) + ' clicks | ' + s.miss.join('; ').slice(0, 400) + (R.moved ? ' || ' + R.moved.join('; ').slice(0, 500) : '') + (R.lost ? ' || hidden: ' + R.lost.join(', ') : ''));
    }
  })();
}
