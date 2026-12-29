// the pen editor without a screen: opens a pen of the list, takes random steps as a hand would, and measures on the drawn model alone (the corners of its meshes) what stands in what. The measure does not ask the editor's own check
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = (f) => fs.readFileSync(path.join(DIR, f), 'utf8'), HTML = src('ActLayout3JS.dc.html');
export const PEN_KIT = (0, eval)(HTML.slice(HTML.indexOf('const PEN_KIT = (function () {'), HTML.indexOf('class Component extends DCLogic')) + ';PEN_KIT');
export const T = await import(pathToFileURL(path.join(DIR, 'vendor', 'three.module.min.js')).href), kit = PEN_KIT.PenKit(T);
class Component {}
const NUM = /const NUM_U = [\s\S]*?\n}\n/.exec(src('flow.ui.js'))[0];
new Function('Component', 'PEN_KIT', NUM + src('flow.ed.js') + '\n' + src('flow.deco.js'))(Component, PEN_KIT);
export const C = Component; const { nameKey } = await import(pathToFileURL(path.join(DIR, 'layout.engine.js')).href);
export const open = (base) => { const p = PEN_KIT.PRESETS.find((q) => q.id === base), c = Object.create(Component.prototype), said = [];
  c.M = () => ({ types: [] }); c.E = { nameKey }; c.FL = { ed: null, rev: 0 }; c.kit2 = kit; c.T = T; c.flEdMsg = (t) => { if (!c.flEdTrying) said.push(t); }; c.flRm = () => null; c.flEdEnter = () => {}; c.flEdCardFor = () => {}; c.flEdHlUpdate = () => {}; c.flEdBump = () => {};
  c.flEdOpen({ mode: 'new', base, instant: true }); const ed = c.FL.ed;
  // what the page draws, without a screen: the model of the pen as it is
  c.flE = { group: new T.Group(), key: '' };
  c.flEdBuild = () => { const E = c.flE; E.b = kit.buildPen(c.flEdSpec(ed)); E.pen = new T.Group(); E.pen.add(E.b.root); E.pen.scale.setScalar(0.01); E.group.clear(); E.group.add(E.pen); };
  c.flEdAfter = () => { c.flEdBuild(); }; c.flEdBuild();
  return { c, ed, said }; };
const hull = (ps) => { ps = ps.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (l) => { const h = []; l.forEach((p) => { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); }); h.pop(); return h; }; return half(ps).concat(half(ps.slice().reverse())); };
export const deep = (A, B) => { let m = 1e9; for (const P of [A, B]) for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], nx = b[1] - a[1], nz = a[0] - b[0], n = Math.hypot(nx, nz); if (n < 0.01) continue; const s = (Q) => { let lo = 1e9, hi = -1e9; Q.forEach((q) => { const v = (q[0] * nx + q[1] * nz) / n; lo = Math.min(lo, v); hi = Math.max(hi, v); }); return [lo, hi]; }, [a0, a1] = s(A), [b0, b1] = s(B); m = Math.min(m, a1 - b0, b1 - a0); if (m <= 0) return 0; } return m; };
const V = new T.Vector3(), M4 = new T.Matrix4();
export const outlines = (c, ed) => {
  const b = kit.buildPen(c.flEdSpec(ed)), T0 = b.T0 || 0; b.root.updateMatrixWorld(true); const kind = c.flEdKind(ed);
  const fit = (p, i) => (p.kind === 'crate' ? b.fits.crate : c.flEdObj(i, b) );
  return ed.parts.map((p, i) => {
    const o = p.opt || {}, R = { p, i, u: [] }; if (p.kind === 'thing' || p.kind === 'lamp' || p.kind === 'mat') return R;
    if (p.kind === 'stalls') { R.u = c.flEdBankRects(p, ed.w, ed.l).map((r) => ({ h: [[r.x0, r.z0], [r.x1, r.z0], [r.x1, r.z1], [r.x0, r.z1]], y0: 0, y1: 100 })); return R; }
    if (p.kind === 'area') { const q = PEN_KIT.areaParts(o, ed.w, ed.l), a = (o.slant || 0) * Math.PI / 180, turn = (x, z) => { const dx = x - q.x, dz = z - q.z; return [q.x + dx * Math.cos(a) + dz * Math.sin(a), q.z - dx * Math.sin(a) + dz * Math.cos(a)]; }, rc = (x, z, w, d) => [turn(x - w / 2, z - d / 2), turn(x + w / 2, z - d / 2), turn(x + w / 2, z + d / 2), turn(x - w / 2, z + d / 2)]; R.u = o.floor === 'out' ? [{ h: rc(q.x, q.z, q.w, q.l), y0: 0, y1: 999 }] : q.fences.map((f) => ({ h: rc(f.x, f.z, f.w, f.d), y0: T0, y1: T0 + (o.up || 0) + Math.min(100, (ed.wallH || 90) - 4) })); return R; }
    const f = p.kind === 'crate' ? b.fits.crate : p.kind === 'box' ? c.flEdHeatFit(b.fits, ed.parts, p) : b.fits['p' + i]; if (!f) { R.none = p.kind !== 'crate'; return R; }
    // (a twin crate is two crates with the box between them: each measured by itself)
    const units = p.kind === 'crate' && f.children.length > 1 && o.twin ? f.children : p.kind === 'crate' || p.kind === 'box' || p.kind === 'gate' ? [f] : f.children.some((k) => !k.isMesh) ? f.children : [f];
    units.forEach((un) => { const pts = []; let y0 = 1e9, y1 = -1e9; un.traverse((m) => { if (!m.isMesh) return; const pa = m.geometry.attributes.position, n = m.isInstancedMesh ? m.count : 1, loc = []; let a0 = 1e9, a1 = -1e9; for (let k = 0; k < n; k++) { if (m.isInstancedMesh) m.getMatrixAt(k, M4); for (let j = 0; j < pa.count; j++) { V.fromBufferAttribute(pa, j); if (m.isInstancedMesh) V.applyMatrix4(M4); V.applyMatrix4(m.matrixWorld); loc.push([V.x, V.z]); a0 = Math.min(a0, V.y); a1 = Math.max(a1, V.y); } } if (a1 < T0 + 8 || a0 > T0 + 175) return; y0 = Math.min(y0, a0); y1 = Math.max(y1, a1); pts.push(...loc); }); if (pts.length > 2) R.u.push({ h: hull(pts), y0, y1 }); });
    return R;
  });
};
const skip = (c, ed, a, b) => { const k = [a.kind, b.kind], is = (x) => k.indexOf(x) >= 0, both = (l) => k.every((x) => l.indexOf(x) >= 0); if (both(['wall', 'area', 'gate']) && !(is('gate') && is('wall') && [a, b].some((p) => p.kind === 'gate' && p.at !== 'middle'))) return true; if (is('crate') && [a, b].some((p) => (p.kind === 'feeder' || p.kind === 'drinker') && c.flEdHead(ed, p))) return true; if (is('feeder') && [a, b].some((p) => p.kind === 'drinker' && ((p.opt || {}).type === 'infeed'))) return true; if ([a, b].every((p) => (p.kind === 'feeder' || p.kind === 'drinker') && c.flEdHead(ed, p))) return true; if (is('crate') && [a, b].some((p) => c.flEdTwin(ed, p))) return true; if (is('crate') && is('box')) return true; if ([a, b].some((p) => p.kind === 'gate' && p.at !== 'middle') && (is('stalls') || is('crate') || is('box'))) return true; if ([a, b].some((p) => (p.opt || {}).type === 'drop')) return true; return false; };
export const clashes = (c, ed, tol = 4) => {
  if (c.flEdKind(ed) === 'stall') return {}; const L = outlines(c, ed), out = {}, W = ed.w / 2, D = ed.l / 2;
  L.forEach((a) => { if (a.none) out['none ' + a.p.kind] = 1; if (a.p.kind !== 'crate' && !(a.p.opt || {}).outside) a.u.forEach((q) => { const o = a.p.opt || {}, two = (o.shared || (a.p.at === 'middle' && false)) ; let m = 0; q.h.forEach((v) => { const x = Math.abs(v[0]) - W, z = Math.abs(v[1]) - D; if (!(two && ((v[0] < 0) === (a.p.at === 'left')))) m = Math.max(m, x); m = Math.max(m, z); }); if (m > tol) { const k = a.p.uid + ' ' + a.p.kind + ' ' + (o.type || '') + ' ' + a.p.at + ' | pen'; out[k] = Math.max(out[k] || 0, Math.round(m)); } });
    L.forEach((b) => { if (b.i <= a.i || skip(c, ed, a.p, b.p)) return; let m = 0; a.u.forEach((p) => b.u.forEach((q) => { if (Math.min(p.y1, q.y1) - Math.max(p.y0, q.y0) < 3) return; const g = a.p.kind === 'gate' ? [a.p, p, q] : b.p.kind === 'gate' ? [b.p, q, p] : null; if (g && g[0].at !== 'middle' && (a.p.kind === 'wall' || b.p.kind === 'wall')) { const c = /left|right/.test(g[0].at) ? 1 : 0, r = (u) => { const v = u.h.map((t) => t[c]); return [Math.min(...v), Math.max(...v)]; }, x = r(g[1]), y = r(g[2]); if (Math.min(x[1], y[1]) - Math.max(x[0], y[0]) < 16) return; } m = Math.max(m, deep(p.h, q.h)); })); if (m > tol) out[a.p.uid + ' ' + a.p.kind + ' ' + ((a.p.opt || {}).type || '') + ' ' + a.p.at + ' | ' + b.p.uid + ' ' + b.p.kind + ' ' + ((b.p.opt || {}).type || '') + ' ' + b.p.at] = Math.round(m); }); });
  return out;
};
const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const put = (c, ed, kind, x, z, idx) => { // as a drag does: boxes, snap, place, commit
  ed.drag = idx >= 0 ? { x0: 0, y0: 0, gx: 0, gz: 0, gu: 0 } : { x0: 0, y0: 0 }; c.flEdPt = () => null;
  const s = c.flEdSnap(kind, x, z, ed, idx, c.flEdBoxes(ed, idx, kind)); ed.drag = null; if (!s || s.full) return 'refused: ' + (s && s.full);
  const part = Object.assign({ kind }, idx >= 0 ? ed.parts[idx] : c.flEdDefaults(ed, kind), s); if (kind === 'stalls' && s.n == null) part.n = c.flEdBankN(ed, s.at, idx);
  const r = c.flEdPlace(ed, part, idx); if (!r.parts) return 'refused: ' + r.err; if (kind === 'stalls') { const e = c.flEdGateErr(r.parts, r.w, r.l); if (e) return 'refused: ' + e; }
  c.flEdCommit(r.parts, r.w, r.l, r.parts.length - 1); return 'put'; };
export const step = (c, ed, R) => {
  const pick = (a) => a[Math.floor(R() * a.length)], i = Math.floor(R() * ed.parts.length), p = ed.parts[i], x = Math.round((R() - 0.5) * ed.w), z = Math.round((R() - 0.5) * ed.l), k = pick(['add', 'add', 'drag', 'drag', 'drag', 'size', 'size', 'at', 'turn', 'wall', 'mirror', 'quarter', 'pen', 'pen', 'pen', 'dn', 'dn', 'kind', 'kind', ...(ed.parts.some((q) => q.kind === 'area') ? ['kind', 'area'] : ['area']), 'bank', 'rows', 'copy', 'remove', 'one', 'pull']);
  if (k === 'add') { const kind = pick(c.flEdParts(ed)).k; return [k, kind, x, z, put(c, ed, kind, x, z, -1)]; }
  if (k === 'area') { const i2 = ed.parts.findIndex((q) => q.kind === 'area'); if (i2 < 0) return [k, x, z, put(c, ed, 'area', x, z, -1)]; ed.sel = i2; const u = pick(['out', 'bed']); c.flEdAct('afloor', u); return [k, u]; }
  if (k === 'pen') { const a = pick(['w', 'l']), v = Math.round(ed[a] * (0.35 + R() * 0.9)); c.flEdSize(a, v - ed[a]); return [k, a, v]; }
  if (k === 'mirror') { c.flEdMirror(); return [k]; } if (k === 'quarter') { if (c.flEdTurnable(ed)) c.flEdTurnPen(); return [k]; }
  if (!p) return ['-']; ed.sel = i; c.flEdCardFor && 0;
  if (k === 'pull') { const d = pick(c.flEdDots(ed).concat({ id: 'pen:' + pick(['l', 'r', 'f', 'b']) })), by = Math.round((R() - 0.6) * 300); if (/^pen/.test(d.id)) ed.sel = null; c.flEdPullTo(d.id, by); return [k, d.id, by]; }
  if (k === 'drag') return [k, p.kind, i, x, z, put(c, ed, p.kind, x, z, i)];
  if (k === 'size') { const r = pick(c.flEdSizes(ed, i).concat({ k: 0 })); if (!r.k) return ['-']; const v = Math.round(r.min + R() * (r.max - r.min)); c.flEdPartSize(r.k, v); return [k, p.kind, r.k, v]; }
  if (k === 'at') { const r = pick(c.flEdPlaceRows(ed, i).concat({ k: 0 })); if (!r.k) return ['-']; const v = Math.round(r.min + R() * (r.max - r.min)); c.flEdPartSize(r.k, v); return [k, p.kind, r.k, v]; }
  if (k === 'turn') { if (c.flEdCanTurn(p)) c.flEdTurn(i); return [k, p.kind, i]; }
  if (k === 'wall') { const at = pick(['left', 'right', 'front', 'back']); if (c.flEdWallable(ed, p)) c.flEdWall(i, at); return [k, p.kind, at]; }
  if (k === 'dn') { const d = pick([1, 1, 2, 3, -1]); c.flEdAct('dn', d); return [k, p.kind, (p.opt || {}).type, d]; }
  if (k === 'kind') { if (p.kind === 'feeder' || p.kind === 'drinker') { const t = pick(c.flEdKinds(ed, p))[0]; c.flEdAct('kind', t); return [k, p.kind, t]; } if (p.kind === 'area') { if (R() < 0.6) { const u = pick(['out', 'out', 'bed', '']); c.flEdAct('afloor', u); return [k, 'floor', u]; } const f = pick(['none', 'open', 'all']); c.flEdAct('fence', f); return [k, 'fence', f]; } if (p.kind === 'gate') { const g = pick(['bars', 'pop', 'open']); c.flEdAct('gate', g); return [k, 'gate', g]; } return ['-']; }
  if (k === 'bank') { const d = pick([1, 2, 3, -1]); if (p.kind === 'stalls') c.flEdBank(i, d); return [k, d]; }
  if (k === 'rows') { if (p.kind === 'stalls') c.flEdRowsSet(i, pick([1, 2, 3])); return [k]; }
  if (k === 'copy') { if (p.opt && p.at === 'middle' || c.flEdLoose && 0 || ['area', 'wall', 'thing'].indexOf(p.kind) >= 0) c.flEdCopy(i); return [k, p.kind]; }
  if (k === 'one') { if (p.kind === 'feeder') c.flEdAct(pick(['onesided', 'share'])); return [k, p.kind]; }
  if (k === 'remove') { if (R() < 0.4) c.flEdRemove(i); return [k, p.kind]; }
};
// n steps in one pen; gives what came to stand in something else (more than 6 cm, and more than before the step)
export const run = (id, seed, n) => {
  const { c, ed, said } = open(id), R = rng(seed * 7919 + id.length * 31 + id.charCodeAt(0)), bad = []; let was = clashes(c, ed, 6), done = 0;
  for (let s = 0; s < n; s++) {
    said.length = 0; const b0 = JSON.stringify(ed.parts), what = step(c, ed, R), now = clashes(c, ed, 6); if (JSON.stringify(ed.parts) !== b0) done++;
    Object.keys(now).forEach((k) => { if (!(now[k] <= (was[k] || 0) + 3)) bad.push(id + ' ' + seed + ' step ' + s + ' (' + what.join(' ') + '): ' + k + ' ' + now[k] + ' cm'); }); was = now;
    if (ed.w > 3000 || ed.l > 3000 || ed.parts.length > 14) break;
  }
  return { bad, done };
};
