// pigs.module.js: the pigs of the Sentri 3D farm view. Round 9: one simple, clean model at real size, cheap to draw in numbers.
// ES module, and inlined into ActLayout3JS.dc.html as PIGS_MODULE (tools/r9_view_patch.cjs keeps the two the same).
//   const kit = pigKit(THREE);
//   const field = kit.field();                       // one InstancedMesh per variety, per detail level
//   field.add('sow-stand', { x, y, z, yaw, s, sx, sz, tone });
//   const g = field.build();                         // { hi, lo, xs, base, fix } groups (base = soft shadows, lamp glow)
// Metres, +x is the way a pig faces, +y up, +z its right side. Real sizes, snout to rump:
// a sow 1.65 m, a finisher 1.15 m, a weaner 0.62 m, a suckling piglet 0.32 m. Pens are real size too, so a pig fills its stall.

export function makeRng(seed) {
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.n = (lo, hi) => lo + (hi - lo) * f();
  f.i = (lo, hi) => Math.floor(lo + (hi - lo + 1) * f());
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  f.chance = (p) => f() < p;
  f.sgn = () => (f() < 0.5 ? -1 : 1);
  return f;
}

// body length, snout to rump, in metres
export const CLASSES = { sow: 1.65, finisher: 1.15, weaner: 0.62, piglet: 0.32 };
// every pig is drawn at its real size (the pens are real size as well)
export const PIG_SCALE = 1;

// the varieties, in the order of the pig sheet
export const VARIETIES = [
  { key: 'sow-stand', name: 'Sow, standing', cm: 165 },
  { key: 'sow-sternal', name: 'Sow, lying on her belly', cm: 165 },
  { key: 'sow-side', name: 'Sow, lying on her side', cm: 165 },
  { key: 'piglet-suckle', name: 'Piglets, suckling', cm: 32, group: true },
  { key: 'piglet-sternal', name: 'Piglets, sleeping', cm: 32, group: true },
  { key: 'weaner-stand', name: 'Weaner, standing', cm: 62 },
  { key: 'weaner-sternal', name: 'Weaners, lying in a huddle', cm: 62, group: true },
  { key: 'finisher-stand', name: 'Finisher, standing', cm: 115 },
  { key: 'finisher-sternal', name: 'Finisher, lying', cm: 115 }
];

const COL = { skin: '#F1C9BE', belly: '#F6DAD1', ear: '#E6ABA0', snout: '#DD978E', nose: '#9C5B57', hoof: '#6E615C', eye: '#211C1A', teat: '#DB958C' };

// ---- geometry helpers ----------------------------------------------------------------------
// every piece is merged into one geometry per variety and detail level, coloured by vertex; a soft shade darkens the underside
function accum(T) {
  const P = [], N = [], C = [];
  const v = new T.Vector3(), c = new T.Color(), nm = new T.Matrix3();
  return {
    // color: a colour, or a function (x, y, z, nx, ny, nz) -> colour, of the piece before it is placed
    add(geo, m, color) {
      const g = geo.index ? geo.toNonIndexed() : geo.clone();
      const p0 = g.attributes.position.array.slice(), n0 = g.attributes.normal.array.slice();
      g.applyMatrix4(m);
      const p = g.attributes.position.array, n = g.attributes.normal.array;
      const fn = typeof color === 'function' ? color : null;
      if (!fn) c.set(color);
      for (let i = 0; i < p.length; i += 3) {
        P.push(p[i], p[i + 1], p[i + 2]); v.set(n[i], n[i + 1], n[i + 2]).normalize(); N.push(v.x, v.y, v.z);
        if (fn) c.set(fn(p0[i], p0[i + 1], p0[i + 2], n0[i], n0[i + 1], n0[i + 2]));
        C.push(c.r, c.g, c.b);
      }
      void nm;
      g.dispose();
    },
    count() { return P.length / 9; },
    // turn everything about the x axis (a pig lying on her side), or mirror it across z (her other side)
    apply(m4, flip) {
      const a = new T.Vector3(), nmat = new T.Matrix3().getNormalMatrix(m4);
      for (let i = 0; i < P.length; i += 3) { a.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(m4); P[i] = a.x; P[i + 1] = a.y; P[i + 2] = a.z; a.set(N[i], N[i + 1], N[i + 2]).applyMatrix3(nmat).normalize(); N[i] = a.x; N[i + 1] = a.y; N[i + 2] = a.z; }
      if (flip) for (let t = 0; t < P.length; t += 9) for (let k = 0; k < 3; k++) { const i = t + 3 + k, j = t + 6 + k; [P[i], P[j]] = [P[j], P[i]]; [N[i], N[j]] = [N[j], N[i]]; [C[i], C[j]] = [C[j], C[i]]; }
    },
    finish(ground) {
      let minY = 0;
      if (ground) { minY = 1e9; for (let i = 1; i < P.length; i += 3) minY = Math.min(minY, P[i]); }
      const col = new Float32Array(C.length);
      for (let i = 0; i < P.length; i += 3) {
        P[i + 1] -= minY;
        const ny = N[i + 1], y = P[i + 1];
        const down = Math.max(0, Math.min(1, ny * 0.5 + 0.5));
        const ao = (0.78 + 0.22 * down) * (0.88 + 0.12 * Math.max(0, Math.min(1, y / 0.12)));
        col[i] = C[i] * ao; col[i + 1] = C[i + 1] * ao; col[i + 2] = C[i + 2] * ao;
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
      g.setAttribute('color', new T.BufferAttribute(col, 3));
      g.computeBoundingSphere();
      return g;
    }
  };
}

// a smooth body: stations [x, centreY, halfHeight, halfWidth], Catmull-Rom between them; the rump closes on a point, the snout is flat
function loft(T, st, nA, nR) {
  const N = st.length;
  const cr = (p0, p1, p2, p3, t) => 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
  const g = (k) => st[Math.max(0, Math.min(N - 1, k))];
  const rows = [];
  for (let a = 0; a <= nA; a++) {
    const u = a / nA * (N - 1), i = Math.min(N - 2, Math.floor(u)), t = u - i;
    const r = [0, 1, 2, 3].map((c) => cr(g(i - 1)[c], g(i)[c], g(i + 1)[c], g(i + 2)[c], t));
    r[2] = Math.max(0.008, r[2]); r[3] = Math.max(0.008, r[3]);
    rows.push(r);
  }
  const pos = [], idx = [];
  // a slightly squared section (a pig is broad backed, not round): superellipse, power 2.4
  const sq = (an) => { const c = Math.cos(an), s = Math.sin(an); const k = 2 / 2.4; return [Math.sign(s) * Math.pow(Math.abs(s), k), Math.sign(c) * Math.pow(Math.abs(c), k)]; };
  rows.forEach((r) => { for (let j = 0; j < nR; j++) { const q = sq(j / nR * Math.PI * 2); pos.push(r[0], r[1] + r[2] * q[0], r[3] * q[1]); } });
  for (let a = 0; a < nA; a++) for (let j = 0; j < nR; j++) {
    const j2 = (j + 1) % nR, p = a * nR, q = (a + 1) * nR;
    idx.push(p + j, q + j, q + j2, p + j, q + j2, p + j2);
  }
  const f0 = pos.length / 3; pos.push(rows[0][0] - 0.012, rows[0][1], 0);
  const f1 = pos.length / 3; pos.push(rows[nA][0], rows[nA][1], 0);
  for (let j = 0; j < nR; j++) { const j2 = (j + 1) % nR; idx.push(f0, j2, j); idx.push(f1, nA * nR + j, nA * nR + j2); }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// the sow standing, the shape every pig is drawn from: [x, centre height, half height, half width], metres, snout at +x
const BODY = [
  [-0.825, 0.690, 0.040, 0.040],
  [-0.792, 0.680, 0.150, 0.140],
  [-0.715, 0.664, 0.205, 0.208],
  [-0.560, 0.654, 0.226, 0.234],
  [-0.300, 0.646, 0.232, 0.244],
  [-0.050, 0.640, 0.236, 0.248],
  [0.200, 0.646, 0.226, 0.238],
  [0.360, 0.656, 0.212, 0.230],
  [0.480, 0.640, 0.178, 0.168],
  [0.580, 0.606, 0.148, 0.134],
  [0.670, 0.572, 0.118, 0.108],
  [0.750, 0.538, 0.086, 0.086],
  [0.805, 0.521, 0.066, 0.068],
  [0.830, 0.517, 0.061, 0.064]
];
const SOW_L = 1.655;
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function stationsFor(spec) {
  const kid = spec.kid || 0, lying = spec.pose !== 'stand';
  return BODY.map((s) => {
    let [x, cy, ry, rz] = s;
    const head = sm(0.44, 0.62, x);
    // young pigs: a bigger head on a shorter snout, a rounder body
    ry *= (1 + 0.30 * head * kid) * (1 + 0.05 * kid * (1 - head)); rz *= 1 + 0.34 * head * kid;
    if (x > 0.6) x = 0.6 + (x - 0.6) * (1 - 0.30 * kid);
    if (spec.slim) { const b = 1 - head; ry *= 1 - 0.05 * b * spec.slim; rz *= 1 - 0.09 * b * spec.slim; }
    if (spec.headDrop) cy -= spec.headDrop * sm(0.40, 0.85, x);
    if (!lying) cy -= 0.03;
    if (lying) {
      // lying: the body rests on the floor, flatter and wider; the chin rests lower than the back
      const ry2 = ry * 0.9, rz2 = rz * 1.05;
      cy = (ry2 + 0.012) * (1 - head) + (ry2 + 0.03 + (spec.headUp || 0)) * head;
      ry = ry2; rz = rz2;
    }
    return [x, cy, ry, rz];
  });
}
function interp(st, x) {
  for (let i = 0; i < st.length - 1; i++) if (x >= st[i][0] && x <= st[i + 1][0]) { const t = (x - st[i][0]) / (st[i + 1][0] - st[i][0]); return [1, 2, 3].map((c) => st[i][c] + (st[i + 1][c] - st[i][c]) * t); }
  return x < st[0][0] ? st[0].slice(1) : st[st.length - 1].slice(1);
}
// a flat ear: a thin triangle, its base on the head and its tip pointing forward, up and out
function earGeo(T, len, wid, th) {
  const p = [], tri = (a, b, c) => p.push(...a, ...b, ...c);
  const A = [0, th / 2, -wid / 2], B = [0, th / 2, wid / 2], C = [len, th / 2, 0], a = [0, -th / 2, -wid / 2], b = [0, -th / 2, wid / 2], c = [len * 0.96, -th / 2, 0];
  tri(A, B, C); tri(a, c, b); tri(A, a, b); tri(A, b, B); tri(B, b, c); tri(B, c, C); tri(C, c, a); tri(C, a, A);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}

function buildGeo(T, spec, lod) {
  const hi = lod === 'hi', xs = lod === 'xs';
  const acc = accum(T);
  const k = spec.len / SOW_L;
  const st = stationsFor(spec);
  const M = new T.Matrix4(), B = new T.Matrix4(), E = new T.Euler();
  const lateral = spec.pose === 'side' || spec.pose === 'sideB';
  const scale = new T.Matrix4().makeScale(k, k, k);
  const put = (geo, local, color) => { M.copy(scale).multiply(local); acc.add(geo, M, color); };
  const rot = (rx, ry, rz) => B.clone().makeRotationFromEuler(E.set(rx, ry, rz, 'XYZ'));
  const tr = (x, y, z) => new T.Matrix4().makeTranslation(x, y, z);
  const sc = (x, y, z) => new T.Matrix4().makeScale(x, y, z);
  const tip = st[st.length - 1], tipX = tip[0];
  const cs = { skin: new T.Color(COL.skin), belly: new T.Color(COL.belly), snout: new T.Color(COL.snout) }, mix = new T.Color();
  // the body: skin, paler underneath, the snout end darker
  const bodyCol = (x, y, z, nx, ny) => {
    mix.copy(cs.skin);
    if (ny < -0.2) mix.lerp(cs.belly, Math.min(1, (-ny - 0.2) * 1.4) * 0.8);
    const sn = sm(tipX - 0.07, tipX - 0.01, x); if (sn > 0) mix.lerp(cs.snout, sn);
    return mix.getHex();
  };
  // detail follows size: a piglet is a few pixels across even close up, a sow is the one you look at
  const big = spec.len > 1, mid = spec.len > 0.5, fine = hi && mid;
  const body = loft(T, st, hi ? (big ? 18 : mid ? 13 : 9) : xs ? (mid ? 6 : 4) : (mid ? 9 : 6), hi ? (big ? 11 : mid ? 9 : 7) : xs ? (mid ? 5 : 4) : (mid ? 7 : 5));
  put(body, new T.Matrix4(), bodyCol);
  body.dispose();

  // the snout: a flat disc on the end of the face, two nostrils
  const sn = new T.CircleGeometry(1, fine ? 12 : mid ? 7 : 5);
  put(sn, tr(tipX + 0.0015, tip[1], 0).multiply(rot(0, Math.PI / 2, 0)).multiply(sc(tip[3] * 0.96, tip[2] * 0.96, 1)), COL.snout);
  sn.dispose();
  if (fine) {
    const ns = new T.CircleGeometry(1, 6);
    [1, -1].forEach((sd) => put(ns, tr(tipX + 0.003, tip[1] + tip[2] * 0.1, sd * tip[3] * 0.38).multiply(rot(0, Math.PI / 2, 0)).multiply(sc(tip[3] * 0.17, tip[2] * 0.26, 1)), COL.nose));
    ns.dispose();
  }
  // ears: flat triangles, the pig's clearest sign from above
  const kid = spec.kid || 0;
  const eg = earGeo(T, 0.2 * (1 + 0.15 * kid), 0.14 * (1 + 0.2 * kid), 0.016);
  const ex = 0.565, he = interp(st, ex);
  [1, -1].forEach((sd) => {
    // lying on her side, the upper ear (+z before she turns) lies flat along her cheek and the lower one is under her head
    if (lateral && sd < 0) return;
    const m = lateral ? tr(ex + 0.02, he[0] + he[1] * 0.42, he[2] * 0.9).multiply(rot(1.25, -0.22, 0.08)) : tr(ex, he[0] + he[1] * 0.66, sd * he[2] * 0.62).multiply(rot(sd * 0.25, -sd * 0.85, 0.2));
    put(eg, m, COL.ear);
  });
  eg.dispose();
  if (fine) {
    const eye = new T.SphereGeometry(1, 5, 3);
    const exx = 0.62 + (0.07) * (1 - 0.30 * kid), ep = interp(st, exx);
    [1, -1].forEach((sd) => put(eye, tr(exx, ep[0] + ep[1] * 0.32, sd * ep[2] * 0.86).multiply(sc(0.016, 0.016, 0.016)), COL.eye));
    eye.dispose();
    const tail = new T.TorusGeometry(0.03, 0.009, 3, 7, Math.PI * 1.6);
    const tp = interp(st, -0.80);
    put(tail, tr(-0.835, tp[0] + tp[1] * 0.45, 0).multiply(rot(0, 0, 2.3)), COL.skin);
    tail.dispose();
  }

  // legs: a tapered post, a dark hoof (standing); folded under the chest (lying on the belly)
  const legSeg = fine ? 6 : 4;
  const post = (x, z, top, rT, rB) => {
    if (xs) return;
    const g = new T.CylinderGeometry(rT, rB, top, legSeg, 1, !hi);
    put(g, tr(x, top / 2, z), COL.skin); g.dispose();
    if (fine) { const h = new T.CylinderGeometry(rB * 1.02, rB * 1.08, 0.045, legSeg, 1, true); put(h, tr(x, 0.0225, z), COL.hoof); h.dispose(); }
  };
  if (spec.pose === 'stand') {
    const bf = interp(st, 0.3), br = interp(st, -0.55);
    post(0.3, 0.12, bf[0] - bf[1] * 0.4, 0.08, 0.05);
    post(0.3, -0.12, bf[0] - bf[1] * 0.4, 0.08, 0.05);
    post(-0.55, 0.13, br[0] - br[1] * 0.4, 0.09, 0.052);
    post(-0.55, -0.13, br[0] - br[1] * 0.4, 0.09, 0.052);
  } else if (spec.pose === 'sternal' && !xs) {
    // forelegs folded forward under the chest, hind feet tucked at the flanks
    const tube = new T.CylinderGeometry(0.04, 0.045, 1, legSeg);
    [1, -1].forEach((sd) => {
      put(tube, tr(0.42, 0.04, sd * 0.1).multiply(rot(0, 0, -Math.PI / 2)).multiply(sc(1, 0.16, 1)), COL.skin);
    });
    tube.dispose();
    if (fine) { const h = new T.CylinderGeometry(0.042, 0.046, 0.04, legSeg, 1, true); [1, -1].forEach((sd) => put(h, tr(0.51, 0.04, sd * 0.1).multiply(rot(0, 0, -Math.PI / 2)), COL.hoof)); h.dispose(); }
  }

  if (lateral) {
    // lying on her side: the whole body turns onto its left side (the belly faces +z), the legs reach out from the belly
    const lift = Math.max.apply(null, st.map((s) => s[3]));
    const cyB = interp(st, -0.1)[0];
    acc.apply(new T.Matrix4().makeTranslation(0, lift * 0.97 * k, cyB * k).multiply(new T.Matrix4().makeRotationX(-Math.PI / 2)), false);
    const S = 1, tk = spec.tuck ? 0.5 : 1;
    const Z = new T.Vector3(0, 1, 0), qq = new T.Quaternion();
    const tube = (a, b, r0, r1, color) => {
      if (xs) return;
      const d = b.clone().sub(a), len = d.length();
      qq.setFromUnitVectors(Z, d.clone().normalize());
      const g = new T.CylinderGeometry(r1, r0, len, legSeg, 1, !hi);
      M.copy(scale).multiply(new T.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), qq, new T.Vector3(1, 1, 1)));
      acc.add(g, M, color); g.dispose();
    };
    const hoofAt = (a, b, r) => {
      if (!fine) return;
      const d = b.clone().sub(a).normalize(); qq.setFromUnitVectors(Z, d);
      const g = new T.CylinderGeometry(r * 0.98, r * 1.06, 0.045, legSeg);
      M.copy(scale).multiply(new T.Matrix4().compose(b.clone().addScaledVector(d, 0.012), qq, new T.Vector3(1, 1, 1)));
      acc.add(g, M, COL.hoof); g.dispose();
    };
    const h = lift * 0.97, out = 0.2 + 0.2 * tk, V = (x, y, z) => new T.Vector3(x, y, S * z);
    // [shoulder or hip, knee, foot]: the upper legs reach further, the lower ones rest on the floor
    [[0.30, h + 0.09, 0.16], [0.30, h - 0.11, 0.08], [-0.52, h + 0.10, -0.14], [-0.52, h - 0.11, -0.06]].forEach((l, i) => {
      const r0 = i < 2 ? 0.075 : 0.085, r1 = 0.05, top = l[1];
      const a = V(l[0], top, 0.12), kn = V(l[0] + l[2] * 0.5, Math.max(0.05, top - 0.06), 0.12 + out * 0.55), f = V(l[0] + l[2], Math.max(0.045, top - 0.1), 0.12 + out);
      tube(a, kn, r0, (r0 + r1) / 2, COL.skin); tube(kn, f, (r0 + r1) / 2, r1, COL.skin); hoofAt(kn, f, r1);
    });
    if (spec.pose === 'sideB') acc.apply(new T.Matrix4().makeScale(1, 1, -1), true);
  }
  return acc.finish(true);
}

const SPECS = (() => {
  const KID = { sow: 0, finisher: 0.18, weaner: 0.5, piglet: 0.9 };
  const mk = (cls, pose, o) => Object.assign({ cls: cls, pose: pose, len: CLASSES[cls], kid: KID[cls], slim: cls === 'finisher' ? 1 : cls === 'weaner' ? 0.5 : 0 }, o || {});
  const out = {};
  ['sow', 'finisher', 'weaner', 'piglet'].forEach((c) => { ['stand', 'sternal', 'side', 'sideB'].forEach((p) => { out[c + '-' + p] = mk(c, p); }); });
  out['piglet-suckle'] = mk('piglet', 'sternal', { headUp: -0.01 });
  out['weaner-suckle'] = mk('weaner', 'stand', { headDrop: 0.12 });
  out['sow-sideT'] = mk('sow', 'side', { tuck: true });
  out['sow-sideTB'] = mk('sow', 'sideB', { tuck: true });
  return out;
})();
export const KEYS = Object.keys(SPECS);
// how many triangles a variety has at a detail level (for the tests and the frame budget)
export function triCount(T, key, lod) { const g = buildGeo(T, SPECS[key], lod); const n = g.attributes.position.count / 3; g.dispose(); return n; }
// how big a variety is, metres: [length, width, height] (for the tests)
export function sizeOf(T, key) { const g = buildGeo(T, SPECS[key], 'hi'); g.computeBoundingBox(); const b = g.boundingBox, s = [b.max.x - b.min.x, b.max.z - b.min.z, b.max.y - b.min.y]; g.dispose(); return s; }

// ---- rails and panels (barn furniture), one InstancedMesh each ------------------------------
export function railSet(T) {
  const bars = [], panels = [];
  return {
    bar(x0, y0, z0, x1, y1, z1, r) { bars.push([x0, y0, z0, x1, y1, z1, r || 0.018]); },
    panel(cx, cy, cz, sx, sy, sz) { panels.push([cx, cy, cz, sx, sy, sz]); },
    count() { return bars.length + panels.length; },
    build(matBar, matPanel, shadow) {
      const g = new T.Group();
      if (bars.length) {
        const geo = new T.CylinderGeometry(1, 1, 1, 6, 1);
        const im = new T.InstancedMesh(geo, matBar, bars.length);
        const m = new T.Matrix4(), q = new T.Quaternion(), a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3(), up = new T.Vector3(0, 1, 0), s = new T.Vector3(), p = new T.Vector3();
        bars.forEach((r, i) => {
          a.set(r[0], r[1], r[2]); b.set(r[3], r[4], r[5]); d.subVectors(b, a); const len = Math.max(0.001, d.length()); d.normalize();
          q.setFromUnitVectors(up, d); p.addVectors(a, b).multiplyScalar(0.5); s.set(r[6], len, r[6]);
          m.compose(p, q, s); im.setMatrixAt(i, m);
        });
        im.frustumCulled = false; im.castShadow = !!shadow; im.receiveShadow = false;
        g.add(im);
      }
      if (panels.length) {
        const geo = new T.BoxGeometry(1, 1, 1);
        const im = new T.InstancedMesh(geo, matPanel, panels.length);
        const m = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3(), p = new T.Vector3();
        panels.forEach((r, i) => { p.set(r[0], r[1], r[2]); s.set(r[3], r[4], r[5]); m.compose(p, q, s); im.setMatrixAt(i, m); });
        im.frustumCulled = false; im.castShadow = !!shadow; im.receiveShadow = true;
        g.add(im);
      }
      return g;
    },
    dispose() { }
  };
}

// ---- the kit ----------------------------------------------------------------------------------
export function pigKit(T) {
  const geos = {};
  const geoFor = (key, lod) => {
    const id = key + ':' + lod;
    if (!geos[id]) {
      if (!SPECS[key]) throw new Error('No pig variety ' + key);
      geos[id] = buildGeo(T, SPECS[key], lod);
    }
    return geos[id];
  };
  const radial = (stops, size) => {
    const c = document.createElement('canvas'); c.width = c.height = size || 128;
    const x = c.getContext('2d'); const g = x.createRadialGradient(c.width / 2, c.height / 2, 0, c.width / 2, c.height / 2, c.width / 2);
    stops.forEach((s) => g.addColorStop(s[0], s[1]));
    x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  };
  const shadowTex = radial([[0, 'rgba(40,30,28,0.58)'], [0.45, 'rgba(40,30,28,0.3)'], [1, 'rgba(40,30,28,0)']]);
  const glowTex = radial([[0, 'rgba(255,170,70,0.62)'], [0.35, 'rgba(255,184,96,0.34)'], [1, 'rgba(255,200,120,0)']]);
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0 });
  const shadowMat = new T.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const glowMat = new T.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const hoodMat = new T.MeshStandardMaterial({ color: '#D9D6CE', roughness: 0.5, metalness: 0.1, emissive: '#FF8A2A', emissiveIntensity: 0.0 });
  const hoodOnMat = new T.MeshStandardMaterial({ color: '#E9E4DA', roughness: 0.5, metalness: 0.1, emissive: '#FF8B2B', emissiveIntensity: 0.55 });
  const bulbMat = new T.MeshBasicMaterial({ color: '#FFD08A' });
  const unitPlane = new T.PlaneGeometry(1, 1); unitPlane.rotateX(-Math.PI / 2);
  const hoodGeo = new T.ConeGeometry(0.15, 0.13, 14, 1, true); hoodGeo.translate(0, 0.065, 0);
  const bulbGeo = new T.SphereGeometry(0.045, 8, 6);

  // soft contact shadow footprint (length, width) per variety, metres
  const foot = (key) => { const s = SPECS[key], L = s.len; const lat = s.pose === 'side' || s.pose === 'sideB'; return lat ? [L * 1.02, L * 0.5] : s.pose === 'sternal' ? [L * 1.06, L * 0.4] : [L * 1.04, L * 0.34]; };

  const kit = {
    THREE: T, mat: mat, geo: geoFor, specs: SPECS, shadowMat: shadowMat, glowMat: glowMat, hoodMat: hoodMat, hoodOnMat: hoodOnMat, bulbMat: bulbMat,
    rng: makeRng,
    field() {
      const list = {}, lamps = [];
      const f = {
        add(key, o) {
          (list[key] = list[key] || []).push(o);
        },
        // a heat lamp hood centred at (x, y, z); glow puts the warm light on the floor at (x, gy, z)
        lamp(x, y, z, on, gy) { lamps.push({ x: x, y: y, z: z, on: on, gy: gy }); },
        count() { let n = 0; Object.keys(list).forEach((k) => { n += list[k].length; }); return n; },
        build() {
          const hi = new T.Group(), lo = new T.Group(), xs = new T.Group(), base = new T.Group(), fix = new T.Group();
          const m = new T.Matrix4(), q = new T.Quaternion(), p = new T.Vector3(), s = new T.Vector3(), c = new T.Color(), Y = new T.Vector3(0, 1, 0);
          const shadowItems = [];
          Object.keys(list).forEach((key) => {
            const arr = list[key];
            ['hi', 'lo', 'xs'].forEach((lod) => {
              const im = new T.InstancedMesh(geoFor(key, lod), mat, arr.length);
              arr.forEach((o, i) => {
                const k = (o.s == null ? 1 : o.s) * PIG_SCALE;
                q.setFromAxisAngle(Y, o.yaw || 0); p.set(o.x, o.y || 0, o.z); s.set(k * (o.sx == null ? 1 : o.sx), k * (o.sy == null ? 1 : o.sy), k * (o.sz == null ? 1 : o.sz));
                m.compose(p, q, s); im.setMatrixAt(i, m);
                const t = o.tone == null ? 1 : o.tone; c.setRGB(t, t * 0.992, t * 0.985); im.setColorAt(i, c);
              });
              // each copy remembers its pig, and can be moved (a group pen opened lines its pigs up)
              im.userData.items = arr; im.userData.place = (i, o) => { const k = (o.s == null ? 1 : o.s) * PIG_SCALE; q.setFromAxisAngle(Y, o.yaw || 0); p.set(o.x, o.y || 0, o.z); s.set(k * (o.sx == null ? 1 : o.sx), k * (o.sy == null ? 1 : o.sy), k * (o.sz == null ? 1 : o.sz)); m.compose(p, q, s); im.setMatrixAt(i, m); im.instanceMatrix.needsUpdate = true; };
              im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true;
              (lod === 'hi' ? hi : lod === 'lo' ? lo : xs).add(im);
            });
            const fp = foot(key);
            arr.forEach((o) => { if (o.shadow !== false) shadowItems.push({ o: o, fp: fp, key: key }); });
          });
          if (shadowItems.length) {
            const im = new T.InstancedMesh(unitPlane, shadowMat, shadowItems.length);
            shadowItems.forEach((it, i) => {
              const o = it.o, k = (o.s == null ? 1 : o.s) * PIG_SCALE;
              q.setFromAxisAngle(Y, o.yaw || 0); p.set(o.x, (o.y || 0) + 0.012, o.z); s.set(it.fp[0] * k * (o.sx == null ? 1 : o.sx), 1, it.fp[1] * k * (o.sz == null ? 1 : o.sz));
              m.compose(p, q, s); im.setMatrixAt(i, m);
            });
            im.userData.items = shadowItems.map((it) => it.o); im.userData.place = (i, o) => { const it = shadowItems[i], k = (o.s == null ? 1 : o.s) * PIG_SCALE; q.setFromAxisAngle(Y, o.yaw || 0); p.set(o.x, (o.y || 0) + 0.012, o.z); s.set(it.fp[0] * k * (o.sx == null ? 1 : o.sx), 1, it.fp[1] * k * (o.sz == null ? 1 : o.sz)); m.compose(p, q, s); im.setMatrixAt(i, m); im.instanceMatrix.needsUpdate = true; };
            im.frustumCulled = false; im.renderOrder = 1; base.add(im);
          }
          if (lamps.length) {
            const on = lamps.filter((l) => l.on), off = lamps.filter((l) => !l.on);
            [[on, hoodOnMat], [off, hoodMat]].forEach((pair) => {
              const ls = pair[0]; if (!ls.length) return;
              const im = new T.InstancedMesh(hoodGeo, pair[1], ls.length);
              ls.forEach((l, i) => { p.set(l.x, l.y, l.z); q.identity(); s.set(1, 1, 1); m.compose(p, q, s); im.setMatrixAt(i, m); });
              im.frustumCulled = false; fix.add(im);
            });
            if (on.length) {
              const bi = new T.InstancedMesh(bulbGeo, bulbMat, on.length);
              const gi = new T.InstancedMesh(unitPlane, glowMat, on.length);
              on.forEach((l, i) => {
                p.set(l.x, l.y - 0.01, l.z); q.identity(); s.set(1, 1, 1); m.compose(p, q, s); bi.setMatrixAt(i, m);
                p.set(l.x, l.gy + 0.016, l.z); s.set(1.35, 1, 1.35); m.compose(p, q, s); gi.setMatrixAt(i, m);
              });
              bi.frustumCulled = false; gi.frustumCulled = false; gi.renderOrder = 2; fix.add(bi); base.add(gi);
            }
          }
          return { hi: hi, lo: lo, xs: xs, base: base, fix: fix };
        }
      };
      return f;
    },
    dispose() { Object.keys(geos).forEach((k) => geos[k].dispose()); mat.dispose(); shadowTex.dispose(); glowTex.dispose(); }
  };
  return kit;
}

// ---- arranging pigs ----------------------------------------------------------------------------
const vary = (rng, o) => Object.assign({ tone: 1 + rng.n(-0.035, 0.035) }, o);
const sizeJ = (rng) => 1 + rng.n(-0.05, 0.05);
const TAU = Math.PI * 2;
// the yaw of a pig that faces (dx, dz)
export const yawTo = (dx, dz) => Math.atan2(-dz, dx);

// poses for the stalls of one lane, filled[] says which stalls hold a sow
export function stallPoses(rng, filled) {
  const n = filled.length, out = [];
  for (let j = 0; j < n; j++) {
    if (!filled[j]) { out.push(null); continue; }
    const r = rng();
    out.push(r < 0.3 ? { pose: 'stand' } : r < 0.3 + 0.7 * 0.8 ? { pose: 'sternal' } : { pose: 'side', belly: rng() < 0.65 ? 1 : -1 });
  }
  // a sow on her side stretches her legs a little into the stall she faces: that stall may not hold a standing sow
  for (let j = 0; j < n; j++) {
    const p = out[j];
    if (p && p.pose === 'side') [j - 1, j + 1].forEach((q) => { if (out[q] && out[q].pose === 'stand') out[q] = { pose: 'sternal' }; });
  }
  return out;
}

// one sow in a stall or crate at (x, z) facing yaw. pose: stand | sternal | side; belly +1: to her right
export function sowAt(field, rng, o) {
  const k = (o.s || 1) * sizeJ(rng), tone = 1 + rng.n(-0.035, 0.035), fx = Math.cos(o.yaw), fz = -Math.sin(o.yaw);
  const back = o.pose === 'stand' ? rng.n(-0.02, 0.05) : rng.n(-0.06, 0.02);
  const x = o.x + fx * back, z = o.z + fz * back;
  if (o.pose === 'stand') field.add('sow-stand', { x: x, y: o.y, z: z, yaw: o.yaw + rng.n(-0.04, 0.04), s: k, tone: tone });
  else if (o.pose === 'sternal') field.add('sow-sternal', { x: x, y: o.y, z: z, yaw: o.yaw + rng.n(-0.05, 0.05), s: k * 0.98, tone: tone });
  else field.add((o.belly || 1) > 0 ? (o.tuck ? 'sow-sideT' : 'sow-side') : (o.tuck ? 'sow-sideTB' : 'sow-sideB'), { x: x, y: o.y, z: z, yaw: o.yaw, s: k * 0.98, tone: tone });
}

// piglets in a heap: piled two or three deep around (cx, cz)
export function pigletHeap(field, rng, cx, cz, y, n, r0) {
  const R = r0 || 0.1;
  for (let i = 0; i < n; i++) {
    const layer = i < 6 ? 0 : i < 10 ? 1 : 2;
    const a = i * 2.39996 + rng.n(-0.3, 0.3), r = layer === 0 ? R * (0.5 + 0.6 * Math.sqrt(i / 6)) + rng.n(0, 0.03) : layer === 1 ? R * 0.5 + rng.n(0, 0.04) : rng.n(0, 0.04);
    const side = rng() < 0.4;
    field.add(side ? (rng() < 0.5 ? 'piglet-side' : 'piglet-sideB') : 'piglet-sternal', vary(rng, { x: cx + Math.cos(a) * r, y: y + layer * 0.07, z: cz + Math.sin(a) * r * 0.9, yaw: rng.n(0, TAU), s: sizeJ(rng), shadow: layer === 0 }));
  }
}

// a sow on her side with her litter: n piglets, mode suck (all at the udder), heap (all asleep at the heat) or mixed.
// o: { x, z, y, yaw, belly (+1 right), litter, mode, heat: { x, z } }
export function litterAt(field, rng, o) {
  const n = o.litter || 0, belly = o.belly || 1;
  sowAt(field, rng, { x: o.x, z: o.z, y: o.y, yaw: o.yaw, pose: 'side', belly: belly });
  const nS = o.mode === 'suck' ? n : o.mode === 'mixed' ? Math.round(n * 0.6) : 0, nH = n - nS;
  // the udder runs along her belly; the piglets lie side by side, heads in to her
  const fx = Math.cos(o.yaw), fz = -Math.sin(o.yaw), rx = belly * -fz, rz = belly * fx;
  const sp = Math.max(0.075, Math.min(0.1, 0.8 / Math.max(1, nS - 1)));
  for (let i = 0; i < nS; i++) {
    const u = (i - (nS - 1) / 2) * sp - 0.1, d = 0.36 + rng.n(-0.015, 0.02) + (i % 2 ? 0.02 : 0);
    field.add('piglet-suckle', vary(rng, { x: o.x + fx * u + rx * d, y: o.y, z: o.z + fz * u + rz * d, yaw: yawTo(-rx, -rz) + rng.n(-0.15, 0.15), s: sizeJ(rng) }));
  }
  if (nH > 0 && o.heat) pigletHeap(field, rng, o.heat.x, o.heat.z, o.y, nH, 0.11);
  else if (nH > 0) pigletHeap(field, rng, o.x + rx * 0.5, o.z + rz * 0.5, o.y, nH, 0.11);
}

// pigs on open floor: up to two at each feeder, the rest lying close together away from the feed.
// o: { cls (sow | finisher | weaner), n, y, s, area {x0, x1, z0, z1}, feeds [{x, z}], blocks [{x0, x1, z0, z1}], stand (share standing) }
export function groupAt(field, rng, o) {
  const cls = o.cls || 'weaner', len = CLASSES[cls] * (o.s || 1), A = o.area, n = o.n || 0, blocks = o.blocks || [];
  const placed = [], R = Math.min(len * 0.3, Math.sqrt(Math.max(0.01, (A.x1 - A.x0) * (A.z1 - A.z0)) / Math.max(1, n)) * 0.5);
  const inA = (x, z, r) => x - r >= A.x0 && x + r <= A.x1 && z - r >= A.z0 && z + r <= A.z1;
  const inB = (x, z, r) => blocks.some((b) => x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1);
  const gap = (x, z) => { let d = 1e9; placed.forEach((p) => { d = Math.min(d, Math.hypot(p.x - x, p.z - z) - p.r); }); return d; };
  const cx = (A.x0 + A.x1) / 2, cz = (A.z0 + A.z1) / 2;
  let nStand = Math.min(n, Math.max(n > 2 ? 1 : 0, Math.round(n * (o.stand == null ? 0.3 : o.stand))));
  // standing at the feed, facing it
  (o.feeds || []).forEach((f) => {
    for (let k = 0; k < 2 && nStand > 0; k++) {
      let dx = cx - f.x, dz = cz - f.z; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
      const side = (k === 0 ? -1 : 1) * len * 0.22, d = len * 0.5 + 0.12;
      const x = f.x + dx * d - dz * side, z = f.z + dz * d + dx * side;
      if (!inA(x, z, R * 0.6) || inB(x, z, R * 0.6) || gap(x, z) < R * 0.7) continue;
      field.add(cls + '-stand', vary(rng, { x: x, y: o.y, z: z, yaw: yawTo(-dx, -dz) + rng.n(-0.2, 0.2), s: (o.s || 1) * sizeJ(rng) }));
      placed.push({ x: x, z: z, r: R }); nStand--;
    }
  });
  // the rest lie down where there is room, away from the feed; a few stand about
  let fx = 0, fz = 0; (o.feeds || []).forEach((f) => { fx += f.x; fz += f.z; });
  const far = (o.feeds || []).length ? { x: cx - (fx / o.feeds.length - cx), z: cz - (fz / o.feeds.length - cz) } : { x: cx, z: cz };
  const lie = n - placed.length;
  for (let i = 0; i < lie; i++) {
    let best = null, bs = -1e9;
    for (let t = 0; t < 36; t++) {
      const x = A.x0 + R + rng() * Math.max(0.01, A.x1 - A.x0 - 2 * R), z = A.z0 + R + rng() * Math.max(0.01, A.z1 - A.z0 - 2 * R);
      if (inB(x, z, R * 0.7)) continue;
      // never on top of another pig; close to the others and away from the feed
      const g = gap(x, z), score = (g < R ? (g - R) * 12 : -Math.min(g - R, 0.6) * 0.6) - Math.hypot(x - far.x, z - far.z) * 0.5;
      if (score > bs) { bs = score; best = { x: x, z: z, g: g }; }
    }
    if (!best) break;
    const standing = nStand > 0 && rng() < 0.5;
    const key = standing ? cls + '-stand' : rng() < 0.45 ? (rng() < 0.5 ? cls + '-side' : cls + '-sideB') : cls + '-sternal';
    if (standing) nStand--;
    // lying pigs lie side by side: most turn the same way as their neighbours
    const yaw = placed.length && rng() < 0.6 ? (placed[placed.length - 1].yaw || 0) + rng.n(-0.35, 0.35) + (rng() < 0.3 ? Math.PI : 0) : rng.n(0, TAU);
    field.add(key, vary(rng, { x: best.x, y: o.y, z: best.z, yaw: yaw, s: (o.s || 1) * sizeJ(rng) }));
    placed.push({ x: best.x, z: best.z, r: R, yaw: yaw });
  }
  return placed.length;
}

// what is in one pen of the pen kit. L is the pen in its own frame, metres: w across (x), l along (z, the feed side +z),
// y the floor top, slots [{ x, z, yaw }] (a stall or crate each), heat { x, z } (the heat spot), feeds [{ x, z }],
// blocks [{ x0, x1, z0, z1 }]. c is what lives there (the farm's cell). o: { pose } for a sow in a stall.
export function penFill(field, rng, L, c, o) {
  o = o || {};
  if (!c || !c.kind) return 0;
  const y = L.y, slot = L.slots && L.slots[0];
  const area = L.area || { x0: -L.w / 2 + 0.08, x1: L.w / 2 - 0.08, z0: -L.l / 2 + 0.08, z1: L.l / 2 - 0.08 };
  if (c.kind === 'litter' || c.kind === 'dry') {
    const s = slot || { x: 0, z: 0, yaw: yawTo(0, 1) };
    if (c.kind === 'dry') { sowAt(field, rng, { x: s.x, z: s.z, y: y, yaw: s.yaw, pose: rng() < 0.4 ? 'stand' : 'sternal' }); return 1; }
    // her belly to the heat, so the piglets have it close
    const h = L.heat || { x: s.x + 1, z: s.z }, rx = Math.sin(s.yaw), rz = Math.cos(s.yaw), belly = (h.x - s.x) * rx + (h.z - s.z) * rz >= 0 ? 1 : -1;
    litterAt(field, rng, { x: s.x, z: s.z, y: y, yaw: s.yaw, belly: belly, litter: c.litter, mode: c.mode, heat: L.heat });
    return 1 + (c.litter || 0);
  }
  const big = c.kind === 'boar' ? 1.06 : c.kind === 'gilts' ? 0.88 : 1;
  const one = c.kind === 'sow' || c.kind === 'boar' || c.kind === 'sick';
  if (one && slot) { sowAt(field, rng, { x: slot.x, z: slot.z, y: y, yaw: slot.yaw, pose: o.pose || (rng() < 0.3 ? 'stand' : rng() < 0.82 ? 'sternal' : 'side'), belly: o.belly || 1, tuck: true, s: big }); return 1; }
  const cls = c.kind === 'weaners' ? 'weaner' : c.kind === 'growers' || c.kind === 'finishers' ? 'finisher' : 'sow';
  let n = one ? 1 : (c.n || 1), done = 0;
  // a group pen with stalls: the stalls fill first
  (L.slots || []).forEach((s) => { if (n <= 0 || cls !== 'sow') return; sowAt(field, rng, { x: s.x, z: s.z, y: y, yaw: s.yaw, pose: rng() < 0.5 ? 'stand' : 'sternal', tuck: true, s: big }); n--; done++; });
  if (n > 0) done += groupAt(field, rng, { cls: cls, n: n, y: y, s: big, area: area, feeds: L.feeds || [], blocks: L.blocks || [], stand: one ? 0.5 : cls === 'sow' ? 0.35 : 0.25 });
  return done;
}

// ---- the earlier arrangements, for boards that still draw the old rails ------------------------
// Every helper works in the pen's own frame: (x, z) is the pen centre, y the floor top, head = +1 or -1 is
// the side of the feeder (x), and +z is toward the door. rng is a makeRng() function.
export function stallSow(field, rng, o) {
  sowAt(field, rng, { x: o.x, z: o.z, y: o.y, yaw: o.head > 0 ? 0 : Math.PI, pose: o.pose, belly: (o.head > 0) === (o.belly > 0) ? 1 : -1, tuck: true });
}
export function crateFill(field, rails, rng, o) {
  const h = o.head, y = o.y, hx = o.x - h * 1.14, hz = o.z + 0.63;
  if (o.sow !== false && (o.pose === 'stand' || o.pose === 'sternal')) sowAt(field, rng, { x: o.x, z: o.z, y: y, yaw: h > 0 ? 0 : Math.PI, pose: o.pose });
  else if (o.sow !== false) litterAt(field, rng, { x: o.x, z: o.z, y: y, yaw: h > 0 ? 0 : Math.PI, belly: h > 0 ? 1 : -1, litter: o.litter, mode: o.mode, heat: { x: hx, z: hz } });
  if (o.lamp !== false && (o.litter || 0) > 0) heatLamp(field, rails, y, hx, hz, o.x - h * 1.3, o.z + 0.88);
}
export function crateRails(rails, o) {
  const h = o.head, y = o.y, x0 = o.x - 0.94, x1 = o.x + 0.94;
  [-0.45, 0.45].forEach((dz) => {
    rails.bar(x0, y + 0.96, o.z + dz, x1, y + 0.96, o.z + dz, 0.02);
    rails.bar(x0, y + 0.64, o.z + dz, x1, y + 0.64, o.z + dz, 0.016);
    [x0, x1].forEach((px) => rails.bar(px, y, o.z + dz, px, y + 0.96, o.z + dz, 0.02));
  });
  [x0, x1].forEach((px) => rails.bar(px, y + 0.96, o.z - 0.45, px, y + 0.96, o.z + 0.45, 0.02));
  rails.panel(o.x + h * 1.2, y + 0.07, o.z, 0.3, 0.14, 0.52);
}
export function groupPenFill(field, rails, rng, o) {
  const h = o.head, y = o.y;
  rails.panel(o.x + h * (o.sx / 2 - 0.17), y + 0.27, o.z, 0.27, 0.54, Math.min(0.6, o.sz * 0.4));
  rails.panel(o.x + h * (o.sx / 2 - 0.2), y + 0.05, o.z, 0.46, 0.1, Math.min(1.0, o.sz * 0.66));
  groupAt(field, rng, { cls: o.cls || 'weaner', n: o.n, y: y, area: { x0: o.x - o.sx / 2 + 0.05, x1: o.x + o.sx / 2 - 0.05, z0: o.z - o.sz / 2 + 0.05, z1: o.z + o.sz / 2 - 0.05 }, feeds: [{ x: o.x + h * (o.sx / 2 - 0.34), z: o.z }] });
}
export function huddle(field, rng, cls, cx, cz, y, n) {
  groupAt(field, rng, { cls: cls, n: n, y: y, stand: 0, area: { x0: cx - 0.8, x1: cx + 0.8, z0: cz - 0.6, z1: cz + 0.6 } });
}
// a heat lamp hung over (hx, hz) from a pole standing at (px, pz)
export function heatLamp(field, rails, y, hx, hz, px, pz) {
  rails.bar(px, y, pz, px, y + 1.3, pz, 0.016);
  rails.bar(px, y + 1.3, pz, hx, y + 1.3, hz, 0.014);
  rails.bar(hx, y + 1.3, hz, hx, y + 0.76, hz, 0.006);
  field.lamp(hx, y + 0.62, hz, true, y);
}
export function openPenFill(field, rng, o) {
  groupAt(field, rng, { cls: 'sow', n: o.n, y: o.y, s: (o.scale || 1) * (o.n > 1 ? 0.88 : 1), stand: 0.4, area: { x0: o.x - o.sx / 2 + 0.1, x1: o.x + o.sx / 2 - 0.1, z0: o.z - o.sz / 2 + 0.1, z1: o.z + o.sz / 2 - 0.1 } });
}
