// Round 9, farm agent: the shared-file changes (layout.engine.js, layout.schema.md, ActLayout3JS.dc.html outside FLOW-UI).
// usage: node tools/r9_farm_patch.cjs <next dir> <one dir>
// Exact-string replacements: every old string must occur exactly once, or this throws and writes nothing for that file.
// Then the engine is inlined again into each ActLayout3JS.dc.html that sits beside a layout.engine.js.
//   D8  the farm level's old Pen types screen is not offered in the flow (old boards keep it)
//   E1  paths: the farm top bar's Move rooms + Paths become one Add path (flow.paths.js draws it); Suggest paths in More;
//       a press on a path picks or drags it; a click on the ground lets go of a picked path first
//   E2  doors know what is on their other side (engine + schema); rooms are moved by press and hold, snap to each other,
//       and touching rooms may stand wall to wall
const fs = require('fs'), path = require('path'), cp = require('child_process');
const dirs = process.argv.slice(2).filter(Boolean);
if (!dirs.length) { console.error('usage: node tools/r9_farm_patch.cjs <next dir> <one dir>'); process.exit(2); }

function patch(file, pairs) {
  if (!fs.existsSync(file)) return false;
  let s = fs.readFileSync(file, 'utf8');
  pairs.forEach(([a, b], i) => {
    const n = s.split(a).length - 1;
    if (n !== 1) throw new Error(path.basename(file) + ' replacement ' + (i + 1) + ': the old text is there ' + n + ' times: ' + JSON.stringify(a.slice(0, 90)));
    s = s.replace(a, () => b);
  });
  fs.writeFileSync(file, s);
  console.log('patched', file, '(' + pairs.length + ')');
  return true;
}

// ======================= layout.engine.js =======================
const ENGINE_BLOCK = String.raw`// ---------- what is on the other side of a door (round 9) ----------
// A door may say where it leads: to { kind: 'room', id, door } is a doorway into another room (that room's door 'door' says
// the same back), { kind: 'path', id } opens onto a path, { kind: 'out' } onto the yard. auto: true marks a doorway that was
// filled in by itself; the farmer's own choice has no auto and stays while it can still be true. A door with nothing recorded
// opens onto the path that reaches it, if one does (doorTo works it out when asked), else the outside. A door's id (d1, d2 ...)
// names it inside its room; it is given the first time the door is linked to another room.
const LINK_GAP = 40, LINK_SIDE = DOOR_W / 2;
const dirAt = (room, g, du, dv) => { const a = worldAt(room, g, 0, 0), b = worldAt(room, g, du, dv); return { x: b.x - a.x, z: b.z - a.z }; };
// every door on the site: the middle of its opening on the outside face of the wall, the way out (n) and along the wall (t), site cm
export function doorSites(doc, ids) {
  const tm = typesMap(doc), out = [];
  doc.rooms.forEach((r) => {
    if (!r.at || (ids && ids.indexOf(r.id) < 0)) return;
    const g = roomGeom(r, tm), own = Array.isArray(r.doors) && r.doors.length ? r.doors : null;
    g.doors.forEach((x, k) => {
      const p = worldAt(r, g, x.u + x.nu * TW, x.v + x.nv * TW), n = dirAt(r, g, x.nu, x.nv), t = dirAt(r, g, x.tu, x.tv), src = own ? own[k] : null;
      out.push({ room: r.id, k: k, main: x.main, id: (src && src.id) || '', to: (src && src.to) || null, x: p.x, z: p.z, nx: n.x, nz: n.z, tx: t.x, tz: t.z, wall: x.wall, offset: x.offset, len: x.len });
    });
  });
  return out;
}
// two doors face each other across touching walls: one doorway
const doorsFace = (a, b) => a.room !== b.room && a.nx * b.nx + a.nz * b.nz < -0.98 && Math.abs((b.x - a.x) * a.nx + (b.z - a.z) * a.nz) <= LINK_GAP && Math.abs((b.x - a.x) * a.tx + (b.z - a.z) * a.tz) <= LINK_SIDE;
const ptSegCm = (px, pz, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / l2)); return Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t); };
// a path reaches a door when it passes within a metre of it (or half its width and 40 cm)
const pathReaches = (p, s) => { const lim = Math.max(100, (p.w || 120) / 2 + 40); for (let i = 0; i < (p.pts || []).length - 1; i++) if (ptSegCm(s.x, s.z, p.pts[i], p.pts[i + 1]) <= lim) return true; return false; };
// what a door could lead to: the door across the wall, the paths that reach it, the outside
export function doorOptions(doc, roomId, k) {
  const S = doorSites(doc), me = S.find((s) => s.room === roomId && s.k === k);
  if (!me) return [];
  const out = [];
  S.forEach((s) => { if (doorsFace(me, s)) out.push({ kind: 'room', id: s.room, door: s.k, main: s.main }); });
  (doc.paths || []).forEach((p) => { if (pathReaches(p, me)) out.push({ kind: 'path', id: p.id }); });
  out.push({ kind: 'out' });
  return out;
}
// the room's own list of doors, written out (an old room only says door: { offset }); with ids when asked
function ownDoors(d, r, ids) {
  if (!(Array.isArray(r.doors) && r.doors.length)) { r.doors = roomGeom(r, typesMap(d)).doors.map((x) => storeDoor(r, x)); delete r.door; }
  if (ids) { const used = new Set(r.doors.map((x) => x.id).filter(Boolean)); let n = 1; r.doors.forEach((x) => { if (x.id) return; while (used.has('d' + n)) n++; x.id = 'd' + n; used.add(x.id); }); }
  return r.doors;
}
const sameTo = (a, b) => JSON.stringify(a || null) === JSON.stringify(b || null);
function writeTo(d, rid, k, to) {
  const r = d.rooms.find((x) => x.id === rid);
  if (!r) return;
  const cur = Array.isArray(r.doors) && r.doors[k] ? r.doors[k].to : null;
  if (sameTo(cur, to)) return;
  const L = ownDoors(d, r, false);
  if (!L[k]) return;
  if (to) L[k].to = to; else delete L[k].to;
}
// every link worked out again: the farmer's choices that still hold stay; doorways are found; the rest go
function relinkDoors(d) {
  const S = doorSites(d), paths = d.paths || [], key = (s) => s.room + ':' + s.k, said = [];
  const byId = (rid, did) => (did ? S.find((s) => s.room === rid && s.id === did) || null : null);
  const holds = (s, t) => {
    if (t.kind === 'room') { const o = byId(t.id, t.door); return !!o && doorsFace(s, o) && !!o.to && o.to.kind === 'room' && o.to.id === s.room && o.to.door === s.id; }
    if (t.kind === 'path') return paths.some((p) => p.id === t.id);
    return t.kind === 'out';
  };
  const next = {}, fixed = {};
  S.forEach((s) => { const t = s.to; if (t && !t.auto && holds(s, t)) { fixed[key(s)] = true; next[key(s)] = t; } else next[key(s)] = null; });
  const pairs = [];
  for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) {
    const a = S[i], b = S[j];
    if (fixed[key(a)] || fixed[key(b)] || next[key(a)] || next[key(b)] || !doorsFace(a, b)) continue;
    next[key(a)] = next[key(b)] = 'pair'; pairs.push([a, b]);
  }
  pairs.forEach((ab) => {
    const a = ab[0], b = ab[1], ra = d.rooms.find((x) => x.id === a.room), rb = d.rooms.find((x) => x.id === b.room);
    const ia = ownDoors(d, ra, true)[a.k].id, ib = ownDoors(d, rb, true)[b.k].id;
    next[key(a)] = { kind: 'room', id: b.room, door: ib, auto: true }; next[key(b)] = { kind: 'room', id: a.room, door: ia, auto: true };
    if (!(a.to && a.to.kind === 'room' && a.to.id === b.room)) said.push(ra.name + ' and ' + rb.name + ' share a doorway');
  });
  S.forEach((s) => writeTo(d, s.room, s.k, next[key(s)]));
  return said;
}
// where a door leads: what it records, or else the path that reaches it (worked out as it is asked: a path being drawn or dragged
// rewrites no room), or null (nothing recorded: the outside)
export function doorTo(doc, roomId, k) {
  const s = doorSites(doc, [roomId])[k];
  if (!s) return null;
  if (s.to) return s.to;
  const p = (doc.paths || []).find((q) => pathReaches(q, s));
  return p ? { kind: 'path', id: p.id, auto: true } : null;
}
// the ops after which the links are worked out again (rooms, doors or paths moved, made or taken away)
const LINK_OPS = new Set(['move_room', 'move_zone', 'move_section', 'copy_room', 'remove', 'add_room', 'set_room', 'set_room_size', 'set_outline', 'fit_room', 'auto_layout', 'group', 'ungroup',
  'add_door', 'move_door', 'remove_door', 'add_path', 'remove_path', 'clear_auto_paths', 'set_path', 'link_doors', 'set_door_to']);
const OPS0 = { move_door: OPS.move_door, remove_door: OPS.remove_door, add_door: OPS.add_door, copy_room: OPS.copy_room };
// a doorway moves as one: the other side slides with it, along the same wall only, and stops where either wall ends
OPS.move_door = function (ctx, o) {
  const d = ctx.d, r = roomRef(d, o.room), g = roomGeom(r, typesMap(d)), k = doorRef(g, o.door), raw = Array.isArray(r.doors) ? r.doors[k] : null;
  const keep = raw ? { id: raw.id, to: raw.to } : {}, to = keep.to && keep.to.kind === 'room' ? keep.to : null;
  const restore = (rr, kk, kp) => { const nd = rr.doors && rr.doors[kk]; if (!nd) return; if (kp.id) nd.id = kp.id; if (kp.to) nd.to = kp.to; };
  const rb = to ? d.rooms.find((x) => x.id === to.id) : null, B = rb ? doorSites(d, [rb.id]).find((s) => s.id === to.door) : null;
  if (!B) { OPS0.move_door(ctx, o); restore(r, k, keep); return; }
  const A = doorSites(d, [r.id])[k];
  if (o.wall != null && wallIndex(r, cornersOf(r, g), o.wall) !== g.doors[k].wall) fail('This doorway joins ' + rb.name + ': it slides along this wall only');
  const sg = A.tx * B.tx + A.tz * B.tz < 0 ? -1 : 1;
  let dl = (num(o.offset) ? o.offset : A.offset) - A.offset;
  const lo = Math.max(DOOR_EDGE - A.offset, sg > 0 ? DOOR_EDGE - B.offset : B.offset - (B.len - DOOR_EDGE));
  const hi = Math.min(A.len - DOOR_EDGE - A.offset, sg > 0 ? B.len - DOOR_EDGE - B.offset : B.offset - DOOR_EDGE);
  dl = Math.max(Math.min(lo, 0), Math.min(Math.max(hi, 0), dl));
  const gb = roomGeom(rb, typesMap(d)), ob = B.offset + sg * dl;
  if (gb.doors.some((x, i) => i !== B.k && x.wall === B.wall && Math.abs(x.offset - ob) < DOOR_W + DOOR_GAP)) fail('There is a door in the way in ' + rb.name);
  const rawB = rb.doors[B.k], keepB = { id: rawB.id, to: rawB.to };
  OPS0.move_door(ctx, { room: r.id, door: k, offset: A.offset + dl }); restore(r, k, keep);
  OPS0.move_door(ctx, { room: rb.id, door: B.k, offset: ob }); restore(rb, B.k, keepB);
  ctx.changes.splice(ctx.changes.length - 2, 2, 'Doorway between ' + r.name + ' and ' + rb.name + ' moved');
};
// a doorway goes as one: both sides come out, unless the other side is its room's main door
OPS.remove_door = function (ctx, o) {
  const d = ctx.d, r = roomRef(d, o.room), g = roomGeom(r, typesMap(d)), k = doorRef(g, o.door), raw = Array.isArray(r.doors) ? r.doors[k] : null;
  const to = raw && raw.to && raw.to.kind === 'room' ? raw.to : null, rb = to ? d.rooms.find((x) => x.id === to.id) : null;
  const B = rb ? doorSites(d, [rb.id]).find((s) => s.id === to.door) : null;
  if (B && B.main && !g.doors[k].main) fail('This doorway is the main door of ' + rb.name + ': make another door its main door first');
  OPS0.remove_door(ctx, o);
  if (B) { OPS0.remove_door(ctx, { room: rb.id, door: B.k }); ctx.changes.splice(ctx.changes.length - 2, 2, 'Doorway between ' + r.name + ' and ' + rb.name + ' removed'); }
};
// a door put on a wall that stands against another room's wall goes through both: the other side is added too
OPS.add_door = function (ctx, o) {
  OPS0.add_door(ctx, o);
  const d = ctx.d, r = roomRef(d, o.room), tm = typesMap(d), A = doorSites(d, [r.id]).pop();
  if (!A) return;
  for (const q of d.rooms) {
    if (q === r || !q.at) continue;
    const gq = roomGeom(q, tm), cps = cornersOf(q, gq);
    for (let wi = 0; wi < cps.length; wi++) {
      const e = edgeOf(cps, wi), n = dirAt(q, gq, e.nu, e.nv), t = dirAt(q, gq, e.tu, e.tv), a = worldAt(q, gq, e.a[0] + e.nu * TW, e.a[1] + e.nv * TW);
      if (A.nx * n.x + A.nz * n.z > -0.98) continue;
      const dx = A.x - a.x, dz = A.z - a.z;
      if (Math.abs(dx * n.x + dz * n.z) > LINK_GAP) continue;
      const off = dx * t.x + dz * t.z;
      if (off < DOOR_EDGE || off > e.len - DOOR_EDGE) continue;
      try { OPS0.add_door(ctx, { room: q.id, wall: storeWall(q, wi), offset: round(off) }); ctx.changes.splice(ctx.changes.length - 2, 2, 'Doorway added between ' + r.name + ' and ' + q.name); } catch (err) { if (!(err instanceof Problem)) throw err; }
      return;
    }
  }
};
// a copy of a room starts with doors that lead nowhere yet
OPS.copy_room = function (ctx, o) {
  const before = new Set(ctx.d.rooms.map((r) => r.id));
  OPS0.copy_room(ctx, o);
  ctx.d.rooms.forEach((r) => { if (!before.has(r.id) && Array.isArray(r.doors)) r.doors.forEach((x) => { delete x.to; }); });
};
// the farmer says where a door leads. One side of a doorway set to something else unlinks the other side too.
OPS.set_door_to = function (ctx, o) {
  const d = ctx.d, r = roomRef(d, o.room), g = roomGeom(r, typesMap(d)), k = doorRef(g, o.door), t = o.to == null ? null : o.to;
  const S = doorSites(d), me = S.find((s) => s.room === r.id && s.k === k);
  const partner = (s) => (s && s.to && s.to.kind === 'room' ? S.find((x) => x.room === s.to.id && x.id && x.id === s.to.door) || null : null);
  const unlink = (s) => { const p = partner(s); if (p && p.to && p.to.kind === 'room' && p.to.id === s.room) writeTo(d, p.room, p.k, null); };
  if (t != null && ['room', 'path', 'out'].indexOf(t.kind) < 0) fail("A door leads to a room, a path or out");
  if (t && t.kind === 'room') {
    const q = roomRef(d, t.room != null ? t.room : t.id), od = S.find((s) => s.room === q.id && (s.k === t.door || (s.id && s.id === t.door)));
    if (!od || !doorsFace(me, od)) fail('That door is not across the wall from this one');
    unlink(me); unlink(od);
    const ia = ownDoors(d, r, true)[k].id, ib = ownDoors(d, q, true)[od.k].id;
    writeTo(d, r.id, k, { kind: 'room', id: q.id, door: ib }); writeTo(d, q.id, od.k, { kind: 'room', id: r.id, door: ia });
    ctx.changes.push('Door of ' + r.name + ' leads to ' + q.name);
  } else if (t && t.kind === 'path') {
    if (!(d.paths || []).some((p) => p.id === t.id)) fail('No path ' + t.id);
    unlink(me); writeTo(d, r.id, k, { kind: 'path', id: t.id });
    ctx.changes.push('Door of ' + r.name + ' opens onto a path');
  } else if (t) {
    unlink(me); writeTo(d, r.id, k, { kind: 'out' });
    ctx.changes.push('Door of ' + r.name + ' leads outside');
  } else {
    if (me && me.to && me.to.kind === 'room' && !me.to.auto) unlink(me);
    writeTo(d, r.id, k, null);
    ctx.changes.push('Door of ' + r.name + ' is worked out from what is beside it');
  }
  ctx.site = true;
};
OPS.link_doors = function (ctx) { ctx.site = true; };
// a path changed by the farmer: its points (reshaped), all of them moved (by), its width; a suggested path that changes becomes theirs
OPS.set_path = function (ctx, o) {
  const d = ctx.d, p = (d.paths || []).find((x) => x.id === o.id);
  if (!p) fail('No path ' + o.id);
  let pts = p.pts;
  if (o.pts != null) {
    if (!Array.isArray(o.pts) || o.pts.length < 2) fail('A path has two points at least');
    o.pts.forEach((q) => { if (!Array.isArray(q) || !num(q[0]) || !num(q[1])) fail('A path point is [x, z] in cm'); });
    pts = []; o.pts.forEach((q) => { const v = [round(q[0]), round(q[1])], l = pts[pts.length - 1]; if (!l || l[0] !== v[0] || l[1] !== v[1]) pts.push(v); });
    if (pts.length < 2) fail('A path has two points at least');
  }
  if (o.by != null) { if (!num(o.by.x) || !num(o.by.z)) fail('Say how far to move the path: by { x, z } in cm'); pts = pts.map((q) => [round(q[0] + o.by.x), round(q[1] + o.by.z)]); }
  let w = p.w;
  if (o.w !== undefined) { if (o.w === null) w = undefined; else { if (!num(o.w) || o.w < 60 || o.w > 600) fail('A path is 0.6 to 6 m wide'); w = round(o.w); } }
  p.pts = pts;
  if (w == null || w === 120) delete p.w; else p.w = w;
  delete p.auto;
  ctx.info = { id: p.id }; ctx.site = true;
  ctx.changes.push('Path changed');
};

`;

const ENGINE = [
  // the derived doors and the stored ones carry a door's id and where it leads (only when it has them: old documents derive as before)
  ['  if (Array.isArray(room.doors) && room.doors.length) list = room.doors.map((d) => ({ wall: d.wall, offset: d.offset, main: !!d.main }));',
   '  if (Array.isArray(room.doors) && room.doors.length) list = room.doors.map((d) => { const o = { wall: d.wall, offset: d.offset, main: !!d.main }; if (d.id) o.id = d.id; if (d.to) o.to = d.to; return o; });'],
  ['    return { i: k, main: k === mi, wall: wi, side: sideOfNormal(e.nu, e.nv), offset: off, len: e.len, u: e.a[0] + e.tu * off, v: e.a[1] + e.tv * off, nu: e.nu, nv: e.nv, tu: e.tu, tv: e.tv };',
   '    const x = { i: k, main: k === mi, wall: wi, side: sideOfNormal(e.nu, e.nv), offset: off, len: e.len, u: e.a[0] + e.tu * off, v: e.a[1] + e.tv * off, nu: e.nu, nv: e.nv, tu: e.tu, tv: e.tv };\n    if (d.id) x.id = d.id; if (d.to) x.to = d.to;\n    return x;'],
  ['const storeDoor = (room, x) => ({ wall: storeWall(room, x.wall), offset: round(x.offset), main: x.main });',
   'const storeDoor = (room, x) => { const o = { wall: storeWall(room, x.wall), offset: round(x.offset), main: x.main }; if (x.id) o.id = x.id; if (x.to) o.to = x.to; return o; };'],
  // a path may carry its width
  ['    d.paths.push(o.auto ? { id: id, pts: clean, auto: true } : { id: id, pts: clean });',
   '    const np = o.auto ? { id: id, pts: clean, auto: true } : { id: id, pts: clean };\n    if (o.w != null) { if (!num(o.w) || o.w < 60 || o.w > 600) fail(\'A path is 0.6 to 6 m wide\'); if (round(o.w) !== 120) np.w = round(o.w); }\n    d.paths.push(np);'],
  // the links, the door wrappers and the new ops, just before applyOps; applyOps works the links out again after a batch that needs it
  ['// applyOps(doc, ops) -> { doc, changes, problems, rebuild, moved, gone, made }',
   ENGINE_BLOCK + '// applyOps(doc, ops) -> { doc, changes, problems, rebuild, moved, gone, made }'],
  ['export function applyOps(doc, ops, opts) {',
   'export function applyOps(doc, ops, opts) {\n  const res = applyOpsRaw(doc, ops, opts);\n  if ((ops || []).some((o) => o && LINK_OPS.has(o.op))) { try { const said = relinkDoors(res.doc); if (!res.changes.some((c) => /^Doorway added between/.test(c))) said.forEach((c) => res.changes.push(c)); } catch (e) { if (e instanceof Problem) res.problems.push(e.problem); else throw e; } }\n  return res;\n}\nfunction applyOpsRaw(doc, ops, opts) {']
];

// ======================= layout.schema.md =======================
const SCHEMA = [
  '',
  '## Doors that know their other side, rooms side by side, paths you draw (round 9)',
  '',
  'Old documents load unchanged: none of this is needed.',
  '',
  'Door: `{ wall, offset, main, id?, to? }`.',
  '- `id` names the door inside its room (`d1`, `d2` ...). A door gets one the first time it is linked to a door of another room.',
  '- `to` says what is on its other side:',
  "  - `{ kind: 'room', id: 'r2', door: 'd2' }`: a doorway into another room. That room keeps its own door entry with its own role (it may be its main door) and says the same back: `{ kind: 'room', id: 'r1', door: 'd1' }`.",
  "  - `{ kind: 'path', id: 'p3' }`: it opens onto a path.",
  "  - `{ kind: 'out' }`: the outside (the yard). No `to`: nothing recorded; it reads as the outside.",
  '  - `auto: true` marks a doorway the engine filled in by itself. A link the farmer chose has no `auto` and is kept while it can still be true (the other door is still across the wall, the path still exists).',
  '- Doorways fill themselves in after every op that moves, makes or takes away rooms, doors or paths: two doors on touching walls (outside faces within 40 cm, facing each other, middles within 80 cm along the wall) become one doorway, both sides written; a link that no longer holds is taken off.',
  '- A door with nothing recorded opens onto the path that reaches it (within 1 m, or half the path\'s width and 40 cm), else the outside. That is worked out when it is asked (`doorTo`), not written, so drawing or dragging a path rewrites no room, and an old room without a list of doors keeps its door where its pens put it.',
  '- A doorway moves and goes as one. `move_door` on either side slides the other side with it (along the same wall only; it stops where either wall ends). `remove_door` takes both sides out, and is refused when the other side is its room\'s main door (make another door its main door first). `add_door` on a wall that stands against another room\'s wall adds the other side too. A copy of a room (`copy_room`) starts with no links. A removed room\'s links come off its neighbours\' doors.',
  '- Nothing in animal records changes: this is layout data only.',
  '',
  'Rooms side by side: two rooms may touch, wall against wall. In Edit layout a room is moved by pressing and holding it, then dragging; within 1.5 m of another room it snaps against it and slides along so a door of each lines up (within 3 m), or else their ends line up (within 1.5 m).',
  '',
  'Path: `{ id, pts: [[x, z], ...], w?, auto? }`. `w` is its width in cm (default 120, 60 to 600).',
  '',
  'Ops:',
  '- `set_path { id, pts?, by?: { x, z }, w? }` reshapes a path (`pts`), moves all its points (`by`, cm) or sets its width (`w: null` gives back 1.2 m). A suggested path that is changed becomes the farmer\'s own (`auto` goes).',
  '- `add_path` also takes `w`.',
  "- `set_door_to { room, door, to }` is the farmer's choice. `to` is `{ kind: 'room', room, door }` (that room's door, by its place in the list or its id; it must be across the wall), `{ kind: 'path', id }`, `{ kind: 'out' }`, or `null` to let the engine work it out again. Choosing something else for one side of a doorway unlinks the other side too.",
  '- `link_doors {}` works the links out again (the page sends it after rooms are dragged).',
  '- Exports: `doorSites(doc, roomIds?)`: every door\'s outside middle, its way out (`nx, nz`) and along its wall (`tx, tz`) in site cm, with its `id` and recorded `to`. `doorTo(doc, room, k)`: where door `k` leads (recorded, or the path that reaches it, or null). `doorOptions(doc, room, k)`: what it could lead to (the door across the wall, the paths that reach it, the outside).',
  ''
].join('\n');

// ======================= ActLayout3JS.dc.html, outside the FLOW-UI block =======================
const BOARD = [
  // D8: in the flow the farm level offers no old Pen types screen (pen types are made with Add pens > Custom pen type and a group's Edit)
  ['        P.actions = always();', '        P.actions = this.FLOWMODE ? [] : always();'],
  // E1: Move rooms and Paths become one Add path (rooms move by press and hold; paths are picked straight on the map)
  ["      if (this.FLOWMODE && this.ui().view !== 'room') mid += this.ovBtn(H.icon('M12 3v18 M3 12h18 M12 3l-3 3 M12 3l3 3 M12 21l-3-3 M12 21l3-3 M3 12l3-3 M3 12l3 3 M21 12l-3-3 M21 12l-3 3', 18) + (this.moveRooms ? 'Done moving' : 'Move rooms'), A(() => { this.moveRooms = !this.moveRooms; this.pathMode = false; this.pathDraw = null; this.pathSel = ''; repaint(); }), !!this.moveRooms) + this.ovBtn(H.icon('M4 20c4 0 4-8 8-8s4-8 8-8', 18) + (this.pathMode ? 'Done with paths' : 'Paths'), A(() => { this.pathToggle(); repaint(); }), !!this.pathMode);",
   "      if (this.FLOWMODE && this.ui().view !== 'room' && this.pathBarBtn) mid += this.pathBarBtn(A, repaint);"],
  // the name's pencil opens its details (in the flow), so More no longer lists it; Suggest paths sits in More
  ["      const moreItems = over.concat(P.hasEdit && P.edit ? [{ label: P.editTitle || 'Edit details', ico: 'M4 20h4L19 9l-4-4L4 16v4Z', fn: P.edit }] : []);",
   "      const moreItems = over.concat(P.hasEdit && P.edit && !this.FLOWMODE ? [{ label: P.editTitle || 'Edit details', ico: 'M4 20h4L19 9l-4-4L4 16v4Z', fn: P.edit }] : []).concat(this.FLOWMODE && this.pathMoreItems ? this.pathMoreItems() : []);"],
  ["    return this.ovTopCard(this.ovWhere(PL) + (mid ? this.ovBarSep() + mid : '') + '<span style=\"flex: 1;\"></span>' + this.edUndoHtml() + done);",
   "    const pencil = this.FLOWMODE && !picked && P.hasEdit && P.edit ? '<button type=\"button\"' + H.A(run(P.edit)) + ' aria-label=\"' + H.esc(P.editTitle || 'Edit') + '\" title=\"' + H.esc(P.editTitle || 'Edit') + '\" style=\"' + H.st({ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '44px', height: '44px', padding: 0, border: 0, borderRadius: '12px', background: 'transparent', color: K.muted, cursor: 'pointer', flexShrink: 0 }) + '\">' + H.icon('M4 20h4L19 9l-4-4L4 16v4Z M13.5 6.5l4 4', 17) + '</button>' : '';\n    return this.ovTopCard(this.ovWhere(PL) + pencil + (mid ? this.ovBarSep() + mid : '') + '<span style=\"flex: 1;\"></span>' + this.edUndoHtml() + done);"],
  // a press on a path at the farm level picks it, or drags it (flow.paths.js)
  ["        else if (farm && (u.tool === 'room' || u.tool === 'zone' || u.tool === 'sec')) d0.kind = 'place';",
   "        else if (farm && this.pathDown && this.pathDown(e)) { down = null; return; }\n        else if (farm && (u.tool === 'room' || u.tool === 'zone' || u.tool === 'sec')) d0.kind = 'place';"],
  // E2: in the flow a room or a patch is moved by pressing and holding it, then dragging (a quick drag still pans)
  ["        if ((d0.kind === 'room' || d0.kind === 'patch') && !this.IP && !(this.FLOWMODE && !this.moveRooms)) d0.holdT = setTimeout(() => { if (down === d0 && !d0.moved) c.style.cursor = 'move'; }, 150);",
   "        if ((d0.kind === 'room' || d0.kind === 'patch') && !this.IP && !(this.FLOWMODE && !this.moveRooms)) d0.holdT = setTimeout(() => { if (down === d0 && !d0.moved) c.style.cursor = 'move'; }, 150);\n        else if ((d0.kind === 'room' || d0.kind === 'patch') && !this.IP && this.FLOWMODE && this.flHoldStart) this.flHoldStart(d0, c, () => down === d0);"],
  ["          if (this.FLOWMODE && !this.moveRooms && (down.kind === 'room' || down.kind === 'patch')) down.kind = 'pan';",
   "          if (this.FLOWMODE && !this.moveRooms && !down.held && (down.kind === 'room' || down.kind === 'patch')) down.kind = 'pan';"],
  ["      if (d.kind === 'room') {\n        if (d.moved) { this.dropRooms(d); return; }\n        this.clickRoom(d.roomId, d.shift);",
   "      if (d.kind === 'room') {\n        if (d.held && this.flHoldEnd) this.flHoldEnd(d);\n        if (d.moved) { this.dropRooms(d); return; }\n        if (d.held) return;\n        this.clickRoom(d.roomId, d.shift);"],
  // a click on the ground or a patch lets go of a picked path first
  ["      if (d.kind === 'patch') {\n        if (d.moved) { this.dropPatch(d); return; }",
   "      if (d.held && this.flHoldEnd && d.kind === 'patch') this.flHoldEnd(d);\n      if (d.kind === 'patch' && d.held && !d.moved && !d.label) return;\n      if (this.pathEsc && !d.moved && ((d.kind === 'patch' && !d.label) || (d.kind === 'pan' && d.farmClick)) && this.pathEsc()) return;\n      if (d.kind === 'patch') {\n        if (d.moved) { this.dropPatch(d); return; }"],
  // rooms snap against each other while dragged; a snapped drop may stand wall to wall; the links are worked out after it
  ["      if (rm) this.placeRoom(rm);\n    });\n  }\n  dropRooms(d) {",
   "      if (rm) this.placeRoom(rm);\n    });\n    if (this.flRoomSnap) this.flRoomSnap(d);\n  }\n  dropRooms(d) {"],
  ['      const s = this.freeShift(rs, 0, 0);',
   '      const s = this.flSnapOk && this.flSnapOk(rs) ? { dx: 0, dz: 0 } : this.freeShift(rs, 0, 0);'],
  ['    this.sync();\n    // the suggested paths follow the rooms',
   '    this.sync();\n    if (this.FLOWMODE && this.flRoomsDropped) this.flRoomsDropped(rs);\n    // the suggested paths follow the rooms']
];

const INLINE = path.join(__dirname, 'inline.cjs');
dirs.forEach((dir, i) => {
  const eng = path.join(dir, 'layout.engine.js');
  patch(path.join(dir, 'ActLayout3JS.dc.html'), BOARD);
  if (patch(eng, ENGINE) && fs.existsSync(path.join(dir, 'ActLayout3JS.dc.html'))) console.log(cp.execFileSync('node', [INLINE, dir]).toString().trim());
  const sch = path.join(dir, 'layout.schema.md');
  if (fs.existsSync(sch)) { const s = fs.readFileSync(sch, 'utf8'); if (s.indexOf('## Doors that know their other side') >= 0) throw new Error('layout.schema.md already has the round 9 doors section'); fs.writeFileSync(sch, s.replace(/\s*$/, '\n') + SCHEMA); console.log('patched', sch); }
});
