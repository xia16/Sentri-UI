// Round 9, room agent: the shared-file changes, as exact replacements (each old string must occur exactly once, or it throws).
// usage: node tools/r9_room_patch.cjs <next dir> [<one dir> ...]
//   layout.engine.js (and the copy inlined in ActLayout3JS.dc.html): pushAside (a growing room moves the rooms in its way,
//     with push: true), move_run (a lane's group to another place in the lane)
//   layout.schema.md: the two ops
//   ActLayout3JS.dc.html (outside the FLOW-UI block): hooks into the flow for doors, devices, a group dragged in the room and
//     the Delete key; device markers shown in the flow; door and device markers 44 px to touch
const fs = require('fs'), path = require('path');
const dirs = process.argv.slice(2);
if (!dirs.length) { console.error('usage: node tools/r9_room_patch.cjs <dir> [<dir> ...]'); process.exit(2); }

function rep(txt, a, b, what, lo, hi) {
  const s = lo == null ? txt : txt.slice(lo, hi);
  const n = s.split(a).length - 1;
  if (n !== 1) throw new Error(what + ': expected 1 match, found ' + n + ' for: ' + a.slice(0, 90));
  const i = (lo || 0) + s.indexOf(a);
  return txt.slice(0, i) + b + txt.slice(i + a.length);
}

// ---------- the engine ----------
const PUSH = `// a room that grows moves the rooms in its way along, as far as it grew on that side, and they move the ones beyond them:
// the gaps between them stay. All or nothing: when a moved room would then stand on another, nothing moves (null).
function pushAside(d, r, f0, hit0) {
  const tm = typesMap(d), fp = (x) => fpOf(x, roomGeom(x, tm)), f1 = fp(r), E1 = 1;
  const grow = { x1: f1.x1 - f0.x1, x0: f0.x0 - f1.x0, z1: f1.z1 - f0.z1, z0: f0.z0 - f1.z0 };
  const free = d.rooms.filter((x) => x !== r && x.at && hit0.indexOf(x.name) < 0), at0 = new Map();
  const dirOf = (f) => grow.x1 > 0 && f.x0 >= f0.x1 - E1 ? { x: grow.x1, z: 0 } : grow.x0 > 0 && f.x1 <= f0.x0 + E1 ? { x: -grow.x0, z: 0 } : grow.z1 > 0 && f.z0 >= f0.z1 - E1 ? { x: 0, z: grow.z1 } : grow.z0 > 0 && f.z1 <= f0.z0 + E1 ? { x: 0, z: -grow.z0 } : null;
  const back = () => { at0.forEach((a, x) => { x.at.x = a.x; x.at.z = a.z; }); return null; };
  let wave = free.filter((x) => hitBox(f1, fp(x))).map((x) => ({ x: x, v: dirOf(fp(x)) }));
  for (let k = 0; wave.length && k < 60; k++) {
    const next = [];
    for (const w of wave) {
      if (at0.has(w.x)) continue;
      if (!w.v) return back();
      at0.set(w.x, { x: w.x.at.x, z: w.x.at.z });
      w.x.at.x = round(w.x.at.x + w.v.x); w.x.at.z = round(w.x.at.z + w.v.z);
      const fw = fp(w.x);
      free.forEach((y) => { if (!at0.has(y) && hitBox(fw, fp(y))) next.push({ x: y, v: w.v }); });
    }
    wave = next;
  }
  if (wave.length || !at0.size) return back();
  const moved = Array.from(at0.keys());
  if (moved.some((x) => clashNames(d, x).length) || clashNames(d, r).some((nm) => hit0.indexOf(nm) < 0)) return back();
  return moved.map((x) => x.name);
}
const pushedSay = (p) => p[0] + (p.length > 1 ? ' and ' + (p.length - 1) + (p.length > 2 ? ' more rooms' : ' more room') : '') + ' moved over to make room';
function growing(ctx, o, fn) {`;

const MOVE_RUN = `  remove_run(ctx, o) { OPS.set_run(ctx, { room: o.room, lane: o.lane, run: o.run, n: 0 }); },
  // a run goes to another place in its lane (to: 0 is first). A gap belongs to its place, not to the pens; runs of one type that meet join
  move_run(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room), i = rowIndex(r, o.lane), row = rowsOf(r)[i], runs = row.runs || [], k = o.run, nm = nameAt(r, i);
    if (!runs[k]) fail('Run ' + (k + 1) + ' not found in lane ' + nm);
    const to = Number(o.to);
    if (!(to >= 0 && to < runs.length && to === Math.floor(to))) fail('A run moves to a place from 0 to ' + (runs.length - 1) + ' in lane ' + nm);
    if (to === k) { ctx.info = { lane: i, name: nm, run: k }; return; }
    const gaps = runs.map((u) => u.gap), ru = runs.splice(k, 1)[0];
    runs.splice(to, 0, ru);
    runs.forEach((u, j) => { if (j === 0 || gaps[j] == null) delete u.gap; else u.gap = gaps[j]; });
    const out = []; let at = -1;
    runs.forEach((u) => { const p = out[out.length - 1]; if (joinable(p, u)) { p.n += u.n; if (u === ru) at = out.length - 1; } else { out.push(u); if (u === ru) at = out.length - 1; } });
    row.runs = out;
    ctx.info = { lane: i, name: nm, run: at };
    ctx.rebuild.add(r.id);
    ctx.changes.push('Lane ' + nm + ': pens in a new order');
  },`;

function engine(txt, what) {
  let t = txt;
  if (t.indexOf('function pushAside(') >= 0) throw new Error(what + ': already patched');
  const step = (a, b) => { t = rep(t, a, b, what); };
  step('function growing(ctx, o, fn) {', PUSH);
  step("  const g0 = roomGeom(r, typesMap(d));\n  const keepFront", "  const g0 = roomGeom(r, typesMap(d)), f0 = fpOf(r, g0);\n  const keepFront");
  step("  const hit = clashNames(d, r).filter((nm) => hit0.indexOf(nm) < 0);\n  if (hit.length) {", "  let hit = clashNames(d, r).filter((nm) => hit0.indexOf(nm) < 0), pushed = null;\n  if (hit.length && o.push && (pushed = pushAside(d, r, f0, hit0))) hit = [];\n  if (hit.length) {");
  step("  ctx.changes.push(r.name + (dW > 0 || dL > 0 ? ' grew to ' : ' is now ') + (g1.W / 100) + ' × ' + (g1.L / 100) + ' m');\n}", "  ctx.changes.push(r.name + (dW > 0 || dL > 0 ? ' grew to ' : ' is now ') + (g1.W / 100) + ' × ' + (g1.L / 100) + ' m');\n  if (pushed) ctx.changes.push(pushedSay(pushed));\n}");
  step("    const W = round(o.w), L = round(o.l), was = r.outline, wat = r.at && { x: r.at.x, z: r.at.z };\n    keepOrigin(d, r, () => { r.outline = [[0, 0], [W, 0], [W, L], [0, L]]; });\n    if (o.clear && roomClash(d, r)) {",
    "    const W = round(o.w), L = round(o.l), was = r.outline, wat = r.at && { x: r.at.x, z: r.at.z }, f0 = r.at ? fpOf(r, roomGeom(r, typesMap(d))) : null;\n    keepOrigin(d, r, () => { r.outline = [[0, 0], [W, 0], [W, L], [0, L]]; });\n    let pushed = null;\n    if (o.clear && roomClash(d, r) && !(o.push && f0 && (pushed = pushAside(d, r, f0, [])))) {");
  step("    ctx.changes.push(r.name + ' is ' + (W / 100) + ' × ' + (L / 100) + ' m');\n  },\n  add_end_row(ctx, o) {", "    ctx.changes.push(r.name + ' is ' + (W / 100) + ' × ' + (L / 100) + ' m');\n    if (pushed) ctx.changes.push(pushedSay(pushed));\n  },\n  add_end_row(ctx, o) {");
  step("  remove_run(ctx, o) { OPS.set_run(ctx, { room: o.room, lane: o.lane, run: o.run, n: 0 }); },", MOVE_RUN);
  return t;
}

// ---------- the board (outside the FLOW-UI block) ----------
const BOARD = [
  // a group of the picked lane, pressed in the room: the flow drags it along the lane
  ["          if (hit && hit.door != null) { down = null; this.doorDown({ rm: hit.rm, door: hit.door }, e); return; }\n        }",
    "          if (hit && hit.door != null) { down = null; this.doorDown({ rm: hit.rm, door: hit.door }, e); return; }\n          if (this.flGrpDown && this.flGrpDown(hit, e)) { down = null; return; }\n        }"],
  // a door in the flow: its card, and a drag along its own wall
  ["  doorDown(L, ev) {\n    if (ev.button !== 0) return;", "  doorDown(L, ev) {\n    if (this.flowOn && this.flowOn() && this.flDoorDown) { this.flDoorDown(L, ev); return; }\n    if (ev.button !== 0) return;"],
  // a device in the flow: its card, and a drag
  ["  deviceDown(L, ev) {\n    ev.stopPropagation();", "  deviceDown(L, ev) {\n    if (this.flowOn && this.flowOn() && this.flDevDown) { this.flDevDown(L, ev); return; }\n    ev.stopPropagation();"],
  ["  selectDevice(id) {\n", "  selectDevice(id) {\n    if (this.flowOn && this.flowOn()) return;\n"],
  // the room's devices show in the flow (not while a pen is edited)
  ["      else if (k === 'device' && this.flowOn(u)) want = false;", "      else if (k === 'device' && this.flowOn(u)) want = roomView && L.roomId === u.roomId && !(this.FL && (this.FL.ed || this.FL.np));"],
  // the door or device whose card is open is the dark one
  ["        if (L.kind === 'door') on = roomView && !!(u.sel && u.sel.kind === 'door' && u.sel.i === L.door);", "        if (L.kind === 'door') on = roomView && (!!(u.sel && u.sel.kind === 'door' && u.sel.i === L.door) || !!(this.flowOn(u) && this.FL && this.FL.pk && this.FL.pk.k === 'door' && this.FL.pk.i === L.door));"],
  ["        if (L.kind === 'device') on = roomView && (!!(u.sel && u.sel.kind === 'device' && u.sel.id === L.devId) ||", "        if (L.kind === 'device') on = roomView && (!!(u.sel && u.sel.kind === 'device' && u.sel.id === L.devId) || !!(this.flowOn(u) && this.FL && this.FL.pk && this.FL.pk.k === 'dev' && this.FL.pk.id === L.devId) ||"],
  // the Delete key in the flow: the thing whose card is open
  ["  deleteInRoom() {\n    const u = this.ui();\n", "  deleteInRoom() {\n    const u = this.ui();\n    if (this.flowOn && this.flowOn(u) && this.flDelKey) { this.flDelKey(); return; }\n"],
  // in the flow the markers are 44 px to touch; what shows is the same pill or circle (a clear border round it)
  ["    if (kind === 'device') return base + 'z-index:2;", "    if (kind === 'device' && this.FLOWMODE && this.flowOn && this.flowOn()) return base + 'z-index:2; pointer-events:auto; cursor:pointer; width:44px; height:44px; padding:0; display:flex; align-items:center; justify-content:center; border:7px solid transparent; background-clip:padding-box; border-radius:22px; ' + (on ? 'background-color:#121815; color:#FFFFFF; outline:1.5px solid #121815;' : 'background-color:rgba(255,255,255,0.94); color:#4F5A52; outline:1.5px dashed #8A938D;') + ' outline-offset:-8.5px;';\n    if (kind === 'device') return base + 'z-index:2;"],
  ["    if (kind === 'door') return base + 'z-index:2;", "    if (kind === 'door' && this.FLOWMODE && this.flowOn && this.flowOn()) return base + 'z-index:2; pointer-events:auto; cursor:grab; touch-action:none; height:44px; padding:0 11px; border:9px solid transparent; background-clip:padding-box; border-radius:22px; font-size:12px; line-height:26px; font-weight:' + (L && L.main === false ? '500' : '600') + '; color:' + (on ? '#FFFFFF' : (L && L.main === false ? '#4A544E' : '#121815')) + '; background-color:' + (on ? '#121815' : 'rgba(255,255,255,0.96)') + '; box-shadow:inset 0 0 0 1px ' + (on ? '#121815' : (L && L.main === false ? '#DCE0DA' : '#C5CBC2')) + ';';\n    if (kind === 'door') return base + 'z-index:2;"]
];

const SCHEMA_A = "- `move_lane {room, lane, by}` moves a lane sideways by `by` cm (the corridors on both sides give and take; clamped at 0).";
const SCHEMA_B = SCHEMA_A + "\n- `move_run {room, lane, run, to}` puts a run at place `to` of its lane (0 is first). A gap stays with its place; runs of one type that meet join. info `{lane, name, run}` (where the run is now).\n- `push: true` on an op that makes an open room grow (and on `set_room_size` with `clear`): the rooms in the way move over by as much as it grew on that side, and the rooms beyond them too, so the gaps stay. Refused, with nothing moved, when a moved room would stand on another. Without it a room still never grows into another.";

dirs.forEach((dir) => {
  const done = [];
  const ef = path.join(dir, 'layout.engine.js');
  if (fs.existsSync(ef)) { fs.writeFileSync(ef, engine(fs.readFileSync(ef, 'utf8'), ef)); done.push('layout.engine.js'); }
  const sf = path.join(dir, 'layout.schema.md');
  if (fs.existsSync(sf)) { fs.writeFileSync(sf, rep(fs.readFileSync(sf, 'utf8'), SCHEMA_A, SCHEMA_B, sf)); done.push('layout.schema.md'); }
  const bf = path.join(dir, 'ActLayout3JS.dc.html');
  if (fs.existsSync(bf)) {
    let t = fs.readFileSync(bf, 'utf8');
    if (t.indexOf('this.flGrpDown && this.flGrpDown(hit, e)') >= 0) throw new Error(bf + ': already patched');
    const a = t.indexOf('const LAYOUT_ENGINE = (function () {'), b = t.indexOf('const PIGS_MODULE = (function () {');
    if (a < 0 || b < 0) throw new Error(bf + ': engine block not found');
    // the engine copy inside the page
    t = t.slice(0, a) + engine(t.slice(a, b), bf + ' (engine block)') + t.slice(b);
    // the board, outside the FLOW-UI block
    const f0 = t.indexOf('// FLOW-UI-BEGIN'), f1 = t.indexOf('// FLOW-UI-END');
    if (f0 < 0 || f1 < 0) throw new Error(bf + ': FLOW-UI block not found');
    BOARD.forEach(([x, y], i) => {
      const n = t.split(x).length - 1;
      if (n !== 1) throw new Error(bf + ' board ' + i + ': expected 1 match, found ' + n + ' for: ' + x.slice(0, 90));
      const at = t.indexOf(x), g0 = t.indexOf('// FLOW-UI-BEGIN'), g1 = t.indexOf('// FLOW-UI-END');
      if (at > g0 && at < g1) throw new Error(bf + ' board ' + i + ': the match is inside the FLOW-UI block');
      t = t.slice(0, at) + y + t.slice(at + x.length);
    });
    fs.writeFileSync(bf, t); done.push('ActLayout3JS.dc.html (engine block + ' + BOARD.length + ' board hooks)');
  }
  console.log(dir + ': ' + (done.join(', ') || 'nothing to patch'));
});
