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

// body length, snout to rump, in metres. Measured: sows of 240 kg 1.71 (McGlone 2004); piglets and weaners from 1 to 10 kg 0.28 to 0.60 (Frontiers in Animal
// Science 2021); the others from their weight. A pig is 0.235 of her length wide and half of it high
export const CLASSES = { sow: 1.72, gilt: 1.42, boar: 1.86, finisher: 1.3, grower: 0.95, weaner: 0.6, piglet: 0.36 };
// every pig is drawn at its real size (the pens are real size as well)
export const PIG_SCALE = 1;

const COL = { skin: '#F0C6BA', belly: '#EDB9AD', ear: '#E9B0A3', snout: '#E3A195', nose: '#B9766D', leg: '#DDAEA2', hoof: '#B99A8E', eye: '#1F1A18', teat: '#E0A094' };

// ---- the pig's body -------------------------------------------------------------------------
// A pig is a handful of simple shapes (rump, barrel, chest, hams, shoulders, neck, jowl, legs) that melt into each other. The surface is
// read off a grid (surface nets) and shaded with the true slope of the shapes, so few triangles look smooth.
//   ['e', x, y, z, rx, ry, rz]              an ellipsoid
//   ['c', x, y, z, r, x2, y2, z2, r2]       a rounded cone from one point to another
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
function shapeDist(s, x, y, z) {
  if (s[0] === 'e') {
    const a = (x - s[1]) / s[4], b = (y - s[2]) / s[5], c = (z - s[3]) / s[6], k0 = Math.sqrt(a * a + b * b + c * c), k1 = Math.sqrt((a / s[4]) ** 2 + (b / s[5]) ** 2 + (c / s[6]) ** 2);
    return k1 < 1e-6 ? -Math.min(s[4], s[5], s[6]) : k0 * (k0 - 1) / k1;
  }
  const px = x - s[1], py = y - s[2], pz = z - s[3], bx = s[5] - s[1], by = s[6] - s[2], bz = s[7] - s[3], h = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1)));
  return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (s[4] + (s[8] - s[4]) * h);
}
// shapes in groups, each melted with its own softness k; the groups melt softly into the body. floor: nothing goes below y = 0
function fieldOf(groups, soft, from) {
  return (x, y, z) => { const q = from(x, y, z); let d = 1e9; for (const g of groups) { let e = 1e9; for (const s of g.s) e = smin(e, g.own ? shapeDist(s, q[0], q[1], q[2]) : shapeDist(s, x, y, z), g.k); if (g.cut) e = Math.max(e, (q[0] - g.cut[0]) * g.cut[3] + (q[1] - g.cut[1]) * g.cut[4] + (q[2] - g.cut[2]) * g.cut[5]); d = d > 1e8 ? e : smin(d, e, g.j || soft); } return Math.max(d, -y); };
}
function surface(f, box, h) {
  const n = [0, 1, 2].map((i) => Math.ceil((box[i + 3] - box[i]) / h) + 1), at = (i, j, k) => i + n[0] * (j + n[1] * k), V = new Float32Array(n[0] * n[1] * n[2]), id = new Int32Array(V.length).fill(-1), P = [], N = [], I = [];
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) V[at(i, j, k)] = f(box[0] + i * h, box[1] + j * h, box[2] + k * h);
  const E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]], c = [];
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    let m = 0; for (let q = 0; q < 8; q++) { c[q] = V[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (c[q] < 0) m |= 1 << q; }
    if (!m || m === 255) continue; let x = 0, y = 0, z = 0, t = 0;
    E.forEach(([a, b]) => { if ((c[a] < 0) === (c[b] < 0)) return; const u = c[a] / (c[a] - c[b]); x += (a & 1) + ((b & 1) - (a & 1)) * u; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * u; z += (a >> 2) + ((b >> 2) - (a >> 2)) * u; t++; });
    x = box[0] + (i + x / t) * h; y = box[1] + (j + y / t) * h; z = box[2] + (k + z / t) * h;
    const e = h * 0.35, gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e), gl = Math.hypot(gx, gy, gz) || 1;
    // (one step onto the surface itself: thin legs keep their width on a coarse grid)
    const d = f(x, y, z) * 0.8; id[at(i, j, k)] = P.length / 3; P.push(x - gx / gl * d, Math.max(0, y - gy / gl * d), z - gz / gl * d); N.push(gx / gl, gy / gl, gz / gl);
  }
  const quad = (a, b, d, e, flip) => { if (a < 0 || b < 0 || d < 0 || e < 0) return; if (flip) I.push(a, d, b, a, e, d); else I.push(a, b, d, a, d, e); };
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const s = V[at(i, j, k)] < 0;
    if (s !== V[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !s);
    if (s !== V[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !s);
    if (s !== V[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !s);
  }
  return { P, N, I };
}

// what a pig is made of, in the size of a sow (snout +x, metres); every other pig is this one with other proportions.
// b: how its class differs. pose: stand walk eat look | sit | belly bellyB (lying on the belly, hind legs to one side) | side sideB (flat on the side) and sideT sideTB (legs drawn in)
function pigShapes(b, pose, fat) {
  const side = /^side/.test(pose), belly = /^belly/.test(pose), sit = pose === 'sit', tuck = /T/.test(pose), g = b.girth, hd = b.head, lg = b.leg;
  const H = 0.385 * lg + 0.222 * g, cap = Math.cos, sin = Math.sin;                       // height of the middle of the body when she stands
  const tilt = sit ? 0.62 : 0, Y0 = side ? 0.165 * g : belly ? 0.2 * g : sit ? 0.42 * g + 0.08 : H;
  // from the pig's own frame (0 = middle of the body) to the world, and back
  const px = -0.55, to = (x, y, z) => { if (side) return [x, Y0 + z, -y]; if (!tilt) return [x, y + Y0, z]; const u = x - px, c = cap(tilt), s = sin(tilt); return [px + u * c - y * s, 0.27 * g + u * s + y * c, z]; };
  const from = (x, y, z) => { if (side) return [x, -z, y - Y0]; if (!tilt) return [x, y - Y0, z]; const u = x - px, v = y - 0.27 * g, c = cap(tilt), s = sin(tilt); return [px + u * c + v * s, -u * s + v * c, z]; };
  // the head: from the poll down to the snout, at an angle
  const [ex, ey, ep] = side ? [0.545, 0.01, -0.1] : belly ? [0.55, -0.01, -0.3] : sit ? [0.53, 0.0, -0.95] : pose === 'eat' ? [0.52, -0.17, -0.95] : pose === 'look' ? [0.53, 0.035, -0.25] : [0.545, 0.01, -0.42];
  const hz = side ? -0.05 * g : pose === 'look' ? 0.075 : 0, HL = 0.3 * (1 + (hd - 1) * 0.35) * b.snout, tw = pose === 'look' ? 0.68 : 0, ha = (d, u, w) => { const x = ex + d * cap(ep) * cap(tw) - u * sin(ep), y = ey + d * sin(ep) + u * cap(ep), z = hz + (w || 0) * cap(tw) + d * sin(tw) * cap(ep); return [x, y, z]; };
  const R = hd, W = belly ? 0.8 : 0.72 /* (the shapes swell where they melt together: with this a sow is 42 cm wide) */, S = (p, r, q, r2) => ['c', p[0], p[1], p[2], r, q[0], q[1], q[2], r2];
  const torso = [
    ['e', -0.585, 0.0, 0, 0.21, 0.188 * g, 0.142 * g * W], ['e', -0.2, -0.006, 0, 0.56, 0.206 * g, 0.146 * g * W], ['e', -0.13, -0.045 * b.sag, 0, 0.4, 0.188 * g * b.sag, 0.15 * g * b.sag * W], ['e', 0.2, -0.018, 0, 0.27, 0.198 * g, 0.142 * g * b.front * W],
    S([0.3, 0.035, hz * 0.3], 0.124 * g, ha(0, 0, 0), 0.128 * R),
    // the loin as wide as the shoulder and a little higher; the neck filled from the brisket to the jaw
    ['e', -0.33, 0.012, 0, 0.36, 0.198 * g, 0.166 * g * W], ['e', 0.03, 0.004, 0, 0.36, 0.2 * g, 0.163 * g * W], S([0.3, -0.09, hz * 0.3], 0.106 * g * b.front, ha(-0.05, -0.075 * R, 0), 0.105 * R)
  ];
  if (belly) torso.push(['e', -0.18, -0.1 * g, 0, 0.55, 0.1, 0.15 * g]);
  if (b.udder) [1, -1].forEach((s) => torso.push(['c', -0.42, -0.19 * g, s * 0.07, 0.058, 0.18, -0.185 * g, s * 0.07, 0.045]));
  // a sow with a litter: two rows of full glands
  const glands = []; if (/N/.test(pose)) [1, -1].forEach((s) => { for (let i = 0; i < 6; i++) glands.push(['e', -0.43 + i * 0.118, -0.27 * g + (i > 4 ? 0.022 : i ? 0 : 0.012), s * 0.078, 0.06, 0.066, 0.056]); });
  const head = [S(ha(0.0, 0, 0), 0.125 * R, ha(HL * 0.45, -0.004, 0), 0.093 * R), S(ha(HL * 0.42, -0.006, 0), 0.084 * R, ha(HL, -0.012, 0), 0.056 * R), S(ha(-0.045, -0.112 * R, 0.036), 0.084 * R, ha(-0.045, -0.112 * R, -0.036), 0.084 * R), S(ha(-0.02, -0.09 * R, 0), 0.088 * R, ha(HL * 0.55, -0.045 * R, 0), 0.062 * R)];
  // hams and shoulders move with the body
  const hams = [], legs = [], feet = [];
  [1, -1].forEach((s) => { hams.push(['e', -0.575, -0.06, s * 0.079 * g * b.ham, 0.17, 0.185 * g, 0.07 * g * b.ham]); if (!side && !belly) hams.push(['e', -0.645, -0.15 * g, s * 0.074 * g * b.ham, 0.125, 0.125 * g, 0.06 * g * b.ham]); hams.push(['e', 0.235, -0.055, s * 0.08 * g * b.front, 0.135, 0.18 * g, 0.068 * g * b.front]); });
  const leg = (pts, rs) => { for (let i = 0; i + 1 < pts.length; i++) legs.push(S(pts[i], rs[i], pts[i + 1], rs[i + 1])); const a = pts[pts.length - 2], z = pts[pts.length - 1]; feet.push([a, z, rs[rs.length - 1]]); };
  const t = b.bone * (fat || 1);
  if (side) {
    const k = tuck ? 0.62 : 1, y1 = Y0 - 0.085 * g, y2 = Y0 + 0.085 * g, r = [0.078 * t, 0.055 * t, 0.038 * t, 0.036 * t];
    // (each pair side by side, the upper leg a hand ahead of the lower one; the thigh grows out of the ham)
    leg([[0.24, y1, 0.1], [0.26, 0.066, 0.1 + 0.2 * k], [0.22, 0.045, 0.1 + 0.35 * k], [0.25, 0.038, 0.1 + 0.46 * k]], r);
    leg([[0.25, y2, 0.09], [0.35, 0.2 * g, 0.1 + 0.18 * k], [0.33, 0.12, 0.1 + 0.34 * k], [0.365, 0.055, 0.1 + 0.43 * k]], r);
    leg([[-0.56, y1, 0.06], [-0.5, 0.072, 0.1 + 0.19 * k], [-0.58, 0.048, 0.1 + 0.34 * k], [-0.55, 0.038, 0.1 + 0.46 * k]], [0.11 * t, 0.075 * t, 0.044 * t, 0.037 * t]);
    leg([[-0.57, y2 - 0.02, 0.05], [-0.41, 0.2 * g, 0.09 + 0.16 * k], [-0.48, 0.125, 0.1 + 0.33 * k], [-0.44, 0.055, 0.1 + 0.42 * k]], [0.125 * t, 0.088 * t, 0.045 * t, 0.037 * t]);
  } else if (belly || sit) {
    if (belly) [1, -1].forEach((s) => leg([[0.24, 0.13, s * 0.15 * g], [0.3, 0.062, s * 0.175 * g], [0.45, 0.044, s * (s > 0 ? 0.185 : 0.12) * g], [0.54, 0.038, s * (s > 0 ? 0.195 : 0.105) * g]], [0.07 * t, 0.056 * t, 0.04 * t, 0.036 * t]));
    else { const f = to(0.235, -0.12, 0); [1, -1].forEach((s) => leg([[f[0], f[1], s * 0.1 * g], [f[0] + 0.05, f[1] * 0.5, s * 0.105 * g], [f[0] + 0.07, 0.045, s * 0.105 * g], [f[0] + 0.1, 0.036, s * 0.105 * g]], [0.075 * t, 0.05 * t, 0.038 * t, 0.038 * t])); }
    // both hind legs lie to one side: the near one shows beside the flank
    leg([[-0.58, 0.15, 0.115 * g], [-0.29, 0.1, 0.195 * g], [-0.43, 0.05, 0.245 * g], [-0.3, 0.037, 0.265 * g]], [0.13 * t, 0.085 * t, 0.045 * t, 0.036 * t]);
    leg([[-0.56, 0.12, -0.12 * g], [-0.4, 0.07, -0.18 * g], [-0.32, 0.045, -0.16 * g], [-0.26, 0.036, -0.14 * g]], [0.1 * t, 0.065 * t, 0.042 * t, 0.036 * t]);
  } else {
    const w = pose === 'walk' ? [0.09, -0.07, -0.09, 0.08] : pose === 'eat' ? [0.05, -0.04, 0, 0.03] : [0.012, -0.012, -0.02, 0.02], kn = H - 0.18 * g;
    [1, -1].forEach((s, i) => {
      leg([[0.245, kn, s * 0.1 * g], [0.255 + w[i] * 0.4, kn * 0.58, s * 0.1 * g], [0.25 + w[i] * 0.85, 0.075, s * 0.097 * g], [0.275 + w[i], 0.034, s * 0.097 * g]], [0.082 * t, 0.052 * t, 0.037 * t, 0.042 * t]);
      leg([[-0.585, kn + 0.02, s * 0.098 * g], [-0.575 + w[i + 2] * 0.35, kn * 0.8, s * 0.101 * g], [-0.675 + w[i + 2] * 0.8, 0.2 * lg, s * 0.1 * g], [-0.67 + w[i + 2], 0.075, s * 0.099 * g], [-0.65 + w[i + 2], 0.034, s * 0.099 * g]], [0.12 * t, 0.098 * t, 0.05 * t, 0.038 * t, 0.043 * t]);
    });
  }
  const own = (l, k, j) => ({ s: l, k: k, j: j, own: true }), hg = own(head, 0.05, 0.05), c0 = ha(HL + 0.026 * R, -0.012, 0), c1 = ha(HL + 1.026 * R, -0.012, 0), cl = Math.hypot(c1[0] - c0[0], c1[1] - c0[1], c1[2] - c0[2]);
  hg.cut = c0.concat([(c1[0] - c0[0]) / cl, (c1[1] - c0[1]) / cl, (c1[2] - c0[2]) / cl]);
  return { groups: [own(torso, 0.2), own(hams, 0.05, 0.13), hg, own(glands, 0.02, 0.03), own(b.male ? [1, -1].map((s) => ['e', -0.755, -0.115, s * 0.048, 0.06, 0.075, 0.05]) : [], 0.02, 0.04), { s: legs, k: 0.02, j: 0.045 }], to: to, from: from, ha: ha, HL: HL, R: R, feet: feet, side: side, tail: to(-0.8, 0.07 * g, 0), tilt: tilt, Y0: Y0 };
}

// every variety: its class and its pose. girth, sag: how round; front: shoulders against hams; head, snout, leg, bone, ear: against the sow's
const CLS = {
  sow: { len: CLASSES.sow, girth: 1, sag: 1.06, front: 0.97, ham: 1, head: 1, snout: 1, leg: 1, bone: 1, ear: 0.96, lop: 0.72, udder: true },
  gilt: { len: CLASSES.gilt, girth: 0.93, sag: 1, front: 0.98, ham: 1, head: 1.02, snout: 0.98, leg: 1.04, bone: 0.96, ear: 0.95, lop: 0.55 },
  boar: { len: CLASSES.boar, girth: 0.98, sag: 0.95, front: 1.24, ham: 0.92, head: 1.14, snout: 1.05, leg: 1.04, bone: 1.12, ear: 0.9, lop: 0.45, male: true },
  finisher: { len: CLASSES.finisher, girth: 0.95, sag: 1, front: 0.98, ham: 1.03, head: 1.06, snout: 0.94, leg: 1.0, bone: 0.98, ear: 0.97, lop: 0.42 },
  grower: { len: CLASSES.grower, girth: 0.93, sag: 1, front: 0.99, ham: 1, head: 1.16, snout: 0.9, leg: 1.0, bone: 1.0, ear: 0.97, lop: 0.3 },
  weaner: { len: CLASSES.weaner, girth: 0.93, sag: 1, front: 1.0, ham: 1, head: 1.32, snout: 0.82, leg: 0.96, bone: 1.0, ear: 0.92, lop: 0.12 },
  piglet: { len: CLASSES.piglet, girth: 0.92, sag: 1, front: 1.02, ham: 1, head: 1.42, snout: 0.74, leg: 0.9, bone: 1.05, ear: 0.85, lop: 0.08 }
};
const SOW_L = 1.65;
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// an ear: a soft leaf with some thickness, a little cupped, its root in the head and its tip bending down. col: how far along the ear a point is
function earGeo(T, len, wid, bend, fine) {
  const n = fine ? 5 : 3, m = fine ? 4 : 2, W = (a) => 0.5 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (a - 0.35) / 0.65), 2.2))) * (0.8 + 0.2 * Math.min(1, a / 0.3)), p = [], a01 = [], ix = [], th = 0.02;
  for (const f of [1, -1]) for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const a = i / n, s = j / m * 2 - 1, t = a * bend, w = W(a) * wid, y = (bend > 0.01 ? (Math.cos(t) - 1) / bend : 0) * len + s * s * wid * 0.1 + f * th * 0.5 * (1 - 0.92 * s * s) * (1 - 0.75 * a * a); p.push((bend > 0.01 ? Math.sin(t) / bend : a) * len, y, s * w); a01.push(a); }
  const q = (n + 1) * (m + 1), at = (f, i, j) => f * q + i * (m + 1) + j; for (const f of [0, 1]) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const A = at(f, i, j), B = at(f, i + 1, j), C = at(f, i + 1, j + 1), D = at(f, i, j + 1); if (f) ix.push(A, B, C, A, C, D); else ix.push(A, C, B, A, D, C); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); { const N = g.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, N.getX(i) * 0.45, 0.8 + N.getY(i) * 0.15, N.getZ(i) * 0.45); } /* (one light over both faces) */ g.userData.along = a01; return g;
}
function buildGeo(T, spec, lod) {
  const hi = lod === 'hi', xs = lod === 'xs', b = CLS[spec.cls], k = b.len / SOW_L, B = pigShapes(b, spec.pose.replace(/B$/, ''), hi ? 1 : 1.3), flip = /B$/.test(spec.pose), big = b.len > 1;
  const soft = 0.08, F = fieldOf(B.groups.map((g) => (xs && !g.own ? { s: [], k: 1 } : g)).filter((g) => g.s.length), soft, B.from), box = [1e9, 0, 1e9, -1e9, -1e9, -1e9];
  B.groups.forEach((g) => g.s.forEach((s) => { const ps = s[0] === 'e' ? [[s[1], s[2], s[3], s[4], s[5], s[6]]] : [[s[1], s[2], s[3], s[4], s[4], s[4]], [s[5], s[6], s[7], s[8], s[8], s[8]]]; ps.forEach((q) => { [-1, 1].forEach((i) => [-1, 1].forEach((j) => [-1, 1].forEach((l) => { const a = [q[0] + i * q[3], q[1] + j * q[4], q[2] + l * q[5]], w = g.own ? B.to(a[0], a[1], a[2]) : a; for (let c = 0; c < 3; c++) { box[c] = Math.min(box[c], w[c]); box[c + 3] = Math.max(box[c + 3], w[c]); } }))); }); }));
  const h = hi ? (big ? 0.047 : b.len > 0.5 ? 0.058 : 0.078) : xs ? 0.13 : (big ? 0.078 : 0.09); for (let c = 0; c < 3; c++) { box[c] = (c === 1 ? 0 : box[c] - 0.05) - h * 1.6; box[c + 3] += 0.05 + h * 1.6; }
  const P = [], N = [], C = [], I = [], col = new T.Color(), c2 = new T.Color(), M = new T.Matrix4(), v = new T.Vector3(), nm = new T.Matrix3();
  const push = (p, n, c) => { P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); C.push(c.r, c.g, c.b); return P.length / 3 - 1; };
  const S = surface(F, box, h), o = B.ha(0, 0, 0), tip = B.ha(B.HL + 0.026 * B.R, -0.012, 0), hd = [tip[0] - o[0], tip[1] - o[1], tip[2] - o[2]], hl = Math.hypot(...hd), skin = new T.Color(COL.skin), pink = new T.Color(COL.belly), snout = new T.Color(COL.snout), leg = new T.Color(COL.leg), hoof = new T.Color(COL.hoof);
  for (let i = 0; i < S.P.length; i += 3) {
    const p = [S.P[i], S.P[i + 1], S.P[i + 2]], n = [S.N[i], S.N[i + 1], S.N[i + 2]], q = B.from(p[0], p[1], p[2]); col.copy(skin);
    // the underside, the flanks and the udder are pinker, the lower legs a little darker, the hooves dark
    col.lerp(pink, sm(-0.06, -0.2, q[1]) * 0.75);
    const d = ((q[0] - o[0]) * hd[0] + (q[1] - o[1]) * hd[1] + (q[2] - o[2]) * hd[2]) / hl; if (Math.hypot(q[0] - o[0] - hd[0] * d / hl, q[1] - o[1] - hd[1] * d / hl, q[2] - o[2] - hd[2] * d / hl) < 0.14) col.lerp(snout, sm(hl * 0.62, hl * 0.95, d) * 0.5);
    let ft = 9; if (!xs) B.feet.forEach((f) => { ft = Math.min(ft, Math.hypot(p[0] - f[1][0], p[1] - f[1][1], p[2] - f[1][2])); }); if (ft < 0.2) col.lerp(leg, sm(0.2, 0.06, ft) * 0.55); if (ft < 0.056) col.lerp(hoof, sm(0.056, 0.04, ft) * (hi ? 1 : 0.35));
    push(p, n, col);
  }
  S.I.forEach((i) => I.push(i));
  // small parts made of plain shapes; m: where, in the pig's own frame
  const add = (g, m, c) => { const a = g.attributes.position, nn = g.attributes.normal, at = P.length / 3; nm.getNormalMatrix(m); const al = g.userData.along; for (let i = 0; i < a.count; i++) { c2.set(c); if (al) c2.lerp(skin, 0.75 * (1 - sm(0.05, 0.5, al[i]))); v.fromBufferAttribute(a, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(nn, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); C.push(c2.r, c2.g, c2.b); } if (g.index) for (let i = 0; i < g.index.count; i++) I.push(at + g.index.array[i]); else for (let i = 0; i < a.count; i++) I.push(at + i); g.dispose(); };
  // a frame with x along d and y as near to up as it goes
  const X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), frame = (p, d, up) => { X.set(d[0], d[1], d[2]).normalize(); Y.set(up[0], up[1], up[2]).addScaledVector(X, -X.dot(Y.set(up[0], up[1], up[2]))).normalize(); Z.crossVectors(X, Y); return new T.Matrix4().makeBasis(X, Y, Z).setPosition(p[0], p[1], p[2]); };
  const w = (a) => B.to(a[0], a[1], a[2]), dir = (a, c) => { const A = w(a), D = w(c); return [D[0] - A[0], D[1] - A[1], D[2] - A[2]]; }, O0 = B.ha(0, 0, 0), up = dir(O0, B.ha(0, 1, 0)), fw = dir(O0, B.ha(1, 0, 0)), rt = dir(O0, B.ha(0, 0, 1)), R = B.R;
  const mix = (a, i, c, j, e, l) => [a[0] * i + c[0] * j + (e ? e[0] * l : 0), a[1] * i + c[1] * j + (e ? e[1] * l : 0), a[2] * i + c[2] * j + (e ? e[2] * l : 0)];
  if (!xs) {
    const st = w(B.ha(B.HL + 0.029 * R, -0.012, 0)); add(new T.CircleGeometry(0.041 * R, hi ? 14 : 6), frame(st, fw, up).multiply(M.makeRotationY(Math.PI / 2)), COL.snout);
    if (hi && b.len > 0.5) [1, -1].forEach((s) => add(new T.CircleGeometry(0.008 * R, 6), frame(mix(st, 1, fw, 0.0025, rt, s * 0.017 * R), fw, up).multiply(M.makeRotationY(Math.PI / 2)), COL.nose));
  }
  const el = 0.215 * b.ear * (0.6 + 0.4 * R), ew = 0.165 * b.ear * (0.6 + 0.4 * R);
  [1, -1].forEach((s) => {
    const low = B.side && s < 0; if (low && xs) return; // (flat on the side: the ear underneath lies under the head)
    const p = w(B.ha(0.035, 0.088 * R, s * 0.074 * R)), d = low ? mix(fw, 0.9, up, 0.35, rt, s * 0.12) : mix(fw, 1.2 * b.lop - 0.2, up, 0.62 - 0.45 * b.lop, rt, s * (0.66 - 0.18 * b.lop)); add(earGeo(T, el, ew, 0.35 + b.lop, hi), frame(p, d, mix(up, 1, fw, 0.75 - 1.6 * b.lop, rt, s * 0.4 * b.lop)), COL.ear);
  });
  if (hi && b.len > 0.5) {
    [1, -1].forEach((s) => { if (B.side && s < 0) return; let r = 0.05; const q = () => w(B.ha(B.HL * 0.42, 0.02 + r * 0.42, s * r * 0.9)); while (r < 0.2 && F(...q()) < 0) r += 0.003; r -= 0.004; add(new T.SphereGeometry(0.0135 * (0.7 + 0.3 * R), 7, 5), frame(q(), fw, up), COL.eye); });
    const tl = B.tail, tm = new T.TorusGeometry(0.028, 0.0105, 5, 9, Math.PI * 1.7); add(tm, M.makeTranslation(tl[0] - 0.018, tl[1], tl[2]).multiply(new T.Matrix4().makeRotationZ(2.1)).multiply(new T.Matrix4().makeRotationY(0.5)), COL.skin);
  }
  // size, a soft shade under the body, and the mirror image for the other side
  let low = 1e9; for (let i = 1; i < P.length; i += 3) low = Math.min(low, P[i]);
  for (let i = 0; i < P.length; i += 3) { const y = P[i + 1] - low, ao = (0.8 + 0.2 * Math.max(0, Math.min(1, N[i + 1] * 0.5 + 0.55))) * (0.84 + 0.16 * Math.min(1, y / 0.3)); C[i] *= ao; C[i + 1] *= ao; C[i + 2] *= ao; P[i] *= k; P[i + 1] = y * k; P[i + 2] *= flip ? -k : k; if (flip) N[i + 2] *= -1; }
  if (flip) for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeBoundingSphere(); g.userData.body = S.I.length; /* (the body without ears and tail: for the line round a picked pig) */ return g;
}
const POSES = ['stand', 'walk', 'eat', 'look', 'lookB', 'sit', 'sitB', 'belly', 'bellyB', 'side', 'sideB', 'sideT', 'sideTB', 'sideN', 'sideNB'];
const SPECS = {}; Object.keys(CLS).forEach((c) => POSES.forEach((p) => { SPECS[c + '-' + p] = { cls: c, pose: p, len: CLS[c].len }; }));
export const KEYS = Object.keys(SPECS);
// how many triangles a variety has at a detail level (for the tests and the frame budget)
export function triCount(T, key, lod) { const g = buildGeo(T, SPECS[key], lod); const n = g.index.count / 3; g.dispose(); return n; }
// how big a variety is, metres: [length, width, height] (for the tests)
export function sizeOf(T, key) { const g = buildGeo(T, SPECS[key], 'hi'); g.computeBoundingBox(); const b = g.boundingBox, s = [b.max.x - b.min.x, b.max.z - b.min.z, b.max.y - b.min.y]; g.dispose(); return s; }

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
  const shadowTex = radial([[0, 'rgba(40,30,28,0.46)'], [0.45, 'rgba(40,30,28,0.25)'], [1, 'rgba(40,30,28,0)']]);
  const glowTex = radial([[0, 'rgba(255,170,70,0.62)'], [0.35, 'rgba(255,184,96,0.34)'], [1, 'rgba(255,200,120,0)']]);
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0, emissive: '#FFFFFF', emissiveIntensity: 0 });
  // (what light she gives back at night has her own colours)
  // dim: how far the pigs step back towards the colour of the floor (the ones of the other pens while one is open); matOn never does
  const dim = { value: 0 }, own = (k) => (s) => { s.uniforms.uDim = k; s.fragmentShader = 'uniform float uDim;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.57, 0.5), uDim);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor.rgb;'); };
  mat.onBeforeCompile = own(dim); const matOn = mat.clone(); matOn.onBeforeCompile = own({ value: 0 });
  const shadowMat = new T.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const glowMat = new T.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const hoodMat = new T.MeshStandardMaterial({ color: '#D9D6CE', roughness: 0.5, metalness: 0.1, emissive: '#FF8A2A', emissiveIntensity: 0.0 });
  const hoodOnMat = new T.MeshStandardMaterial({ color: '#E9E4DA', roughness: 0.5, metalness: 0.1, emissive: '#FF8B2B', emissiveIntensity: 0.55 });
  const bulbMat = new T.MeshBasicMaterial({ color: '#FFD08A' });
  const unitPlane = new T.PlaneGeometry(1, 1); unitPlane.rotateX(-Math.PI / 2);
  const hoodGeo = new T.ConeGeometry(0.15, 0.13, 14, 1, true); hoodGeo.translate(0, 0.065, 0);
  const bulbGeo = new T.SphereGeometry(0.045, 8, 6);

  // soft contact shadow footprint (length, width) per variety, metres
  const foot = (key) => { const s = SPECS[key], L = s.len; return /^side/.test(s.pose) ? [L * 1.02, L * 0.5] : /^(belly|sit)/.test(s.pose) ? [L * 1.06, L * 0.4] : [L * 1.04, L * 0.34]; };

  const kit = {
    THREE: T, mat: mat, matOn: matOn, dim: dim, geo: geoFor, specs: SPECS, plane: unitPlane, shadowMat: shadowMat, glowMat: glowMat, hoodMat: hoodMat, hoodOnMat: hoodOnMat, bulbMat: bulbMat,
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
    dispose() { Object.keys(geos).forEach((k) => geos[k].dispose()); mat.dispose(); matOn.dispose(); shadowTex.dispose(); glowTex.dispose(); }
  };
  return kit;
}

// ---- arranging pigs ----------------------------------------------------------------------------
const vary = (rng, o) => Object.assign({ tone: 1 + rng.n(-0.05, 0.04) }, o);
const sizeJ = (rng) => 1 + rng.n(-0.045, 0.045);
const TAU = Math.PI * 2;
// the yaw of a pig that faces (dx, dz)
export const yawTo = (dx, dz) => Math.atan2(-dz, dx);

// one sow in a stall or crate at (x, z) facing yaw. pose: stand | belly | side | eat; belly +1: her udder to her right. tuck: legs drawn in
export function sowAt(field, rng, o) {
  const fx = Math.cos(o.yaw), fz = -Math.sin(o.yaw), up = o.pose === 'stand' || o.pose === 'eat', back = up ? rng.n(-0.03, 0.03) : rng.n(-0.07, 0.0), right = (o.belly || 1) > 0;
  const key = (o.cls || 'sow') + '-' + (up ? o.pose : o.pose === 'belly' ? (rng() < 0.5 ? 'belly' : 'bellyB') : (o.nurse ? 'sideN' : o.tuck ? 'sideT' : 'side') + (right ? '' : 'B'));
  field.add(key, vary(rng, { x: o.x + fx * back, y: o.y, z: o.z + fz * back, yaw: o.yaw + rng.n(-0.04, 0.04), s: (o.s || 1) * sizeJ(rng) }));
}
// piglets asleep in a heap: close together, one or two on top
export function pigletHeap(field, rng, cx, cz, y, n, r0) {
  const R = r0 || 0.1; for (let i = 0; i < n; i++) { const up = i >= 9, a = i * 2.39996 + rng.n(-0.3, 0.3), r = up ? rng.n(0, 0.07) : R * (0.35 + 0.62 * Math.sqrt(i)) + rng.n(0, 0.02), p = rng() < 0.45 ? 'side' : 'belly'; field.add('piglet-' + p + (rng() < 0.5 ? 'B' : ''), vary(rng, { x: cx + Math.cos(a) * r, y: y + (up ? 0.075 : 0), z: cz + Math.sin(a) * r * 0.85, yaw: rng() < 0.6 ? a + Math.PI / 2 + rng.n(-0.5, 0.5) : rng.n(0, TAU), s: sizeJ(rng), shadow: !up })); }
}
// a sow on her side with her litter: suck (all at the udder), heap (all asleep in the warm) or mixed. o: { x, z, y, yaw, belly, litter, mode, heat }
export function litterAt(field, rng, o) {
  const n = o.litter || 0, belly = o.belly || 1; sowAt(field, rng, { x: o.x, z: o.z, y: o.y, yaw: o.yaw, pose: 'side', belly: belly, nurse: true });
  const nS = o.mode === 'suck' ? n : o.mode === 'mixed' ? Math.round(n * 0.6) : 0, nH = n - nS, fx = Math.cos(o.yaw), fz = -Math.sin(o.yaw), rx = belly * -fz, rz = belly * fx;
  // the udder runs along her belly, between her legs; the piglets lie side by side with their heads in to her, in two layers when there are many
  const sp = Math.max(0.062, Math.min(0.095, 0.62 / Math.max(1, nS - 1)));
  for (let i = 0; i < nS; i++) { const u = (i - (nS - 1) / 2) * sp - 0.13, d = 0.44 + rng.n(-0.02, 0.035) + (nS > 9 && i % 2 ? 0.045 : 0); field.add(rng() < 0.7 ? 'piglet-belly' : rng() < 0.5 ? 'piglet-side' : 'piglet-sideB', vary(rng, { x: o.x + fx * u + rx * d, y: o.y, z: o.z + fz * u + rz * d, yaw: yawTo(-rx, -rz) + rng.n(-0.3, 0.3), s: 1 + rng.n(-0.09, 0.07) })); }
  if (nH > 0) { const h = o.heat || { x: o.x + rx * 0.62, z: o.z + rz * 0.62 }; pigletHeap(field, rng, h.x, h.z, o.y, nH, 0.11); }
}

// ---- where pigs stand in a pen --------------------------------------------------------------------
// Pure, in the pen's own frame: metres from its middle, x across, z toward its front. G is the pen's floor: { w, l, st, nx, nz, d } with d[i + nx * j]
// how far that spot is from the nearest wall, trough or bar (0 in it, and 0 where no pig can get to). A pig is a few circles along her back.
export const WIDE = 0.235;                                                                            // how wide a pig is, against her length
// (measured on the models: tests/r33.test.mjs holds every point of them, but for the ears, against these)
const RND = { stand: [[-0.68, 0, 0.175], [-0.5, 0, 0.215], [-0.25, 0, 0.215], [0, 0, 0.215], [0.24, 0, 0.215], [0.46, 0, 0.18], [0.66, 0, 0.125]] };
RND.walk = RND.stand; RND.look = RND.stand.slice(0, 5).concat([[0.46, 0.04, 0.185], [0.64, 0.12, 0.14]]); RND.eat = RND.stand.slice(0, 6).concat([[0.6, 0, 0.125]]);
RND.belly = [[-0.68, 0, 0.19], [-0.5, 0.01, 0.23], [-0.25, 0.01, 0.235], [0, 0, 0.225], [0.24, 0, 0.225], [0.46, 0.01, 0.19], [0.66, 0, 0.125], [-0.38, 0.23, 0.07]];
RND.side = [[-0.68, 0, 0.195], [-0.5, 0.01, 0.25], [-0.25, 0.03, 0.275], [0, 0.03, 0.275], [0.24, 0.02, 0.255], [0.46, 0.03, 0.2], [0.66, 0.02, 0.13], [-0.56, 0.4, 0.09], [-0.44, 0.38, 0.09], [0.24, 0.4, 0.09], [0.36, 0.38, 0.09]];
RND.sit = RND.stand;
// what may lie under or over a neighbour but never go through a wall: snout, tail, feet
const TIPS = { stand: [[0.84, 0, 0.05], [-0.82, 0, 0.04]] }; TIPS.walk = TIPS.belly = TIPS.sit = TIPS.stand; TIPS.eat = TIPS.stand.slice(1); TIPS.look = [[0.78, 0.22, 0.09], [-0.82, 0, 0.04]];
TIPS.side = TIPS.stand.concat([[-0.55, 0.53, 0.07], [-0.44, 0.5, 0.07], [0.25, 0.53, 0.07], [0.37, 0.5, 0.07]]);
const BODY = {}, TIP = {}; ['stand', 'walk', 'eat', 'look', 'lookB', 'sit', 'sitB', 'belly', 'bellyB', 'side', 'sideB', 'sideT', 'sideTB'].forEach((p) => { const q = p.replace(/T?B?$/, ''), m = /B$/.test(p) ? -1 : 1, t = /T/.test(p) ? 0.78 : 1, turn = (l) => l.map((c) => [c[0], c[1] * m * (c[1] > 0.3 ? t : 1), c[2]]); BODY[p] = turn(RND[q]); TIP[p] = turn(TIPS[q]); });
export const bodyOf = (pose) => BODY[pose] || BODY.stand, tipOf = (pose) => TIP[pose] || TIP.stand;
// how far a point is from the nearest obstacle
export function clearAt(G, x, z) { const i = Math.floor((x + G.w / 2) / G.st), j = Math.floor((z + G.l / 2) / G.st); return i < 0 || j < 0 || i >= G.nx || j >= G.nz ? 0 : G.d[i + G.nx * j]; }
const cellAt = (G, x, z) => { const i = Math.floor((x + G.w / 2) / G.st), j = Math.floor((z + G.l / 2) / G.st); return i < 0 || j < 0 || i >= G.nx || j >= G.nz ? -1 : i + G.nx * j; };
// a pig has her whole body on one level: not half on a step
const levelOf = (G, C) => { if (!G.up) return true; const a = G.up[cellAt(G, C[1][0], C[1][1])] || 0; return C.every((c) => Math.abs((G.up[cellAt(G, c[0], c[1])] || 0) - a) < 5); };
// how much of a pig's trunk stands behind something, seen from where the farm is looked at (G.hide: 1 where the floor is out of sight)
const hidden = (G, C) => (G.hide ? (G.hide[cellAt(G, C[1][0], C[1][1])] || 0) + (G.hide[cellAt(G, C[2][0], C[2][1])] || 0) + (G.hide[cellAt(G, C[4][0], C[4][1])] || 0) : 0);
// the floor from a map of what is blocked: distances, and only what one can walk to (the largest piece, others that are a fifth of it, and wide ones that are a tenth: no strip behind the troughs)
export function penFloor(w, l, st, blocked, r, up) {
  const nx = Math.max(1, Math.round(w / st)), nz = Math.max(1, Math.round(l / st)), d = new Float32Array(nx * nz), D = Math.SQRT2;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) d[i + nx * j] = blocked[i + nx * j] ? 0 : Math.min(1e6, i + 0.5, j + 0.5, nx - i - 0.5, nz - j - 0.5);
  const lo = (a, b) => (a < b ? a : b), at = (i, j) => (i < 0 || j < 0 || i >= nx || j >= nz ? 1e6 : d[i + nx * j]);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = i + nx * j; d[k] = lo(lo(d[k], at(i - 1, j) + 1), lo(at(i, j - 1) + 1, lo(at(i - 1, j - 1) + D, at(i + 1, j - 1) + D))); }
  for (let j = nz - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) { const k = i + nx * j; d[k] = lo(lo(d[k], at(i + 1, j) + 1), lo(at(i, j + 1) + 1, lo(at(i + 1, j + 1) + D, at(i - 1, j + 1) + D))); }
  for (let k = 0; k < d.length; k++) d[k] = d[k] * st;
  const id = new Int32Array(d.length), sz = [0]; let n = 0;
  for (let k = 0; k < d.length; k++) { if (id[k] || d[k] < r) continue; n++; sz[n] = 0; const q = [k]; id[k] = n; while (q.length) { const c = q.pop(), i = c % nx, j = (c - i) / nx; sz[n]++; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => { const x = i + a, z = j + b; if (x < 0 || z < 0 || x >= nx || z >= nz) return; const m = x + nx * z; if (!id[m] && d[m] >= r) { id[m] = n; q.push(m); } }); } }
  const top = Math.max(0, ...sz), wd = sz.map(() => 0), _w = id.forEach((q, k) => { if (q && d[k] > wd[q]) wd[q] = d[k]; }), ok = sz.map((s, i) => i > 0 && (s >= top * 0.2 || (s >= top * 0.1 && wd[i] > r * 5))), G = { w: w, l: l, st: st, nx: nx, nz: nz, d: d, up: up || null, area: 0, packs: {} };
  // (a spot nearer to a wall than half a pig still belongs to the floor beside it)
  const near = Math.ceil(r / st) + 1, keep = new Uint8Array(d.length); for (let k = 0; k < d.length; k++) if (ok[id[k]]) { const i = k % nx, j = (k - i) / nx; if ([[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => ok[id[Math.min(nx - 1, Math.max(0, i + a)) + nx * Math.min(nz - 1, Math.max(0, j + b))]])) { keep[k] = 1; continue; } for (let b = -near; b <= near; b++) for (let a = -near; a <= near; a++) { const x = i + a, z = j + b; if (x >= 0 && z >= 0 && x < nx && z < nz && a * a + b * b <= near * near) keep[x + nx * z] = 1; } }
  for (let k = 0; k < d.length; k++) { if (!keep[k]) d[k] = 0; else if (d[k] > 0) G.area += st * st; }
  return G;
}
// pigs that are placed, quick to look up
function herd(cell) {
  const M = new Map(), key = (x, z) => Math.floor(x / cell) * 4096 + Math.floor(z / cell), L = [];
  return { all: L, add(p) { L.push(p); const k = key(p.x, p.z); (M.get(k) || M.set(k, []).get(k)).push(p); }, del(p) { const l = M.get(key(p.x, p.z)); l.splice(l.indexOf(p), 1); L.splice(L.indexOf(p), 1); }, near(x, z, f) { const a = Math.floor(x / cell), b = Math.floor(z / cell); for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) { const l = M.get(i * 4096 + j); if (l) for (const p of l) if (f(p)) return true; } return false; } };
}
const setPig = (p, k) => { const c = Math.cos(p.yaw), s = Math.sin(p.yaw), at = (q) => [p.x + (q[0] * c + q[1] * s) * k, p.z + (-q[0] * s + q[1] * c) * k, q[2] * k]; p.far = k; p.c = bodyOf(p.pose).map(at); p.t = (TIP[p.pose] || TIP.stand).map(at); return p; };
// does she stand free: of walls and troughs, and of every other pig (soft: how much two bodies may press into each other)
// p and o stand so that the one in front hides most of the one behind, seen along view ([dx, dz] on the floor, away from the eye); one who lies hides less
const under = (q, f, view, i, j) => { const up = /^(belly|side)/.test(f.pose) ? 0.72 : i > 4 && view[2] ? 0.52 : 0.6, F = f.c.slice(0, 6); return q.c.slice(i, j).filter((b) => F.some((a) => { const x = b[0] - a[0], z = b[1] - a[1], on = x * view[0] + z * view[1]; return on > 0 && on * up < (a[2] + b[2]) * 0.9 && Math.abs(x * -view[1] + z * view[0]) < (i > 4 && view[2] ? a[2] + b[2] * 0.4 : a[2] * 0.85); })).length; };
const covers = (p, o, view) => { const f = (p.x - o.x) * view[0] + (p.z - o.z) * view[1] > 0 ? o : p, q = f === p ? o : p; return under(q, f, view, 1, 5) > 2 || (!/^(belly|side)/.test(f.pose) && under(q, f, view, 5, 7) > (view[2] ? 0 : 1)); };
// the pigs of a pen, the n that are seen best and do not eat first: they are the ones a sign is about
export function foremost(G, l, len, n) { if (!G.view || !n) return l; const P = l.map((q) => setPig({ x: q.x, z: q.z, yaw: q.yaw, pose: q.pose }, len / 1.65)), v = P.map((p, i) => [i, i > 70 ? 99 : (p.pose === 'eat' ? 6 : 0) + hidden(G, p.c) * 2 + P.reduce((a, o) => (o !== p && Math.hypot(o.x - p.x, o.z - p.z) < len * 1.3 ? Math.max(a, under(p, o, G.view, 0, 7)) : a), 0)]).sort((a, b) => a[1] - b[1] || a[0] - b[0]).slice(0, n).map((q) => q[0]); return v.map((i) => l[i]).concat(l.filter((q, i) => v.indexOf(i) < 0)); }
export const hides = (G, l, len) => { const P = l.map((q) => setPig({ x: q.x, z: q.z, yaw: q.yaw, pose: q.pose }, len / 1.65)); let n = 0; P.forEach((p) => { if (!/^(belly|side)/.test(p.pose) && P.some((o) => o !== p && Math.hypot(o.x - p.x, o.z - p.z) < len * 1.2 && (o.x - p.x) * G.view[0] + (o.z - p.z) * G.view[1] > 0 && covers(p, o, G.view))) n++; }); return n; };
// (o: the pig whose body B is. What is further from her middle than she is long is not compared bit by bit)
const hit = (A, B, k, o) => { for (const a of A) { const x = a[0] - o.x, z = a[1] - o.z, f = o.far + a[2] * k; if (x * x + z * z < f * f) for (const b of B) { const r = (a[2] + b[2]) * k, x = a[0] - b[0], z = a[1] - b[1]; if (x * x + z * z < r * r) return true; } } return false; };
const freeOf = (G, H, p, soft, wall, view) => { const e = G.st * 0.35; for (const q of p.c) if (clearAt(G, q[0], q[1]) < q[2] * (wall || 1) + (wall < 0.95 ? 0 : e)) return false; for (const q of p.t) if (clearAt(G, q[0], q[1]) < q[2] + (wall < 0.95 ? 0 : e)) return false; if (!levelOf(G, p.c)) return false; const me = view && p.c.slice(5, 7).concat(p.t); return !H.near(p.x, p.z, (o) => o !== p && (hit(p.c, o.c, soft, o) || (soft > 0.94 && (hit(p.t, o.c, 0.9, o) || hit(o.t, p.c, 0.9, p))) || (view && (hit(me, o.c, 1.17, o) || hit(o.c.slice(5, 7).concat(o.t), p.c, 1.17, p) || covers(p, o, view))))); };

// rows of pigs side by side, heads one way: the place for n pigs that is nearest to square, near the front, clear of everything in the pen.
// o: { len, look: the ways the heads may point, best first ([dx, dz]), wide: how much wider than high the picture is, dense: start at tight }
// gives { pigs: [{ x, z, yaw, row }], tight: 0 (roomy) .. 1 (shoulder to shoulder), box } or null when they do not fit
export function lineUp(G, n, o) {
  // (first where every pig is in sight; behind a trough or a wall only when there is no other room)
  if (G.hide && o.seen == null) return lineUp(G, n, Object.assign({}, o, { seen: true })) || lineUp(G, n, Object.assign({}, o, { seen: false }));
  const L = o.len, W = L * WIDE, k = L / 1.65, looks = o.look || [[0, 1], [0, -1], [1, 0], [-1, 0]], free = o.dense || n > 16 ? [] : [-0.8, -0.4] /* (a few pigs in a large pen: room for an ID beside each other) */, steps = o.dense ? [0.85, 1, 1.15] : free.concat(o.seen ? [0, 0.25, 0.5, 0.75, 0.88] : [0, 0.25, 0.5, 0.75, 0.88, 1, 1.15]), parts = !o.dense && n <= 40 ? [1, 1.2, 1.4] : [1];
  // (every spacing up to a comfortable half is tried: a whole block a little closer together is easier to read than a roomy one in pieces)
  let best = null; for (const t of steps) {
    if (best && t > 0.5) break; for (const pt of parts) { const pa = W * (t > 1 ? 1.02 : 1.75 - 0.65 * t), ph = L * pt * (t > 1 ? 0.99 : 1.2 - 0.17 * Math.max(0, t));
    looks.forEach(([dx, dz, wd, mul], li) => {
      const yaw = Math.atan2(-dz, dx), A = dx ? G.l : G.w, B = dx ? G.w : G.l, na = Math.floor(A / pa) + 2, nb = Math.floor(B / ph) + 2, cs = Math.cos(yaw), sn = Math.sin(yaw), body = BODY.stand.concat(t < 1 ? TIP.stand : []);
      // a: across the row, b: along the pig, counted from the front
      const xz = (a, b) => (dx ? [dx * (G.w / 2 - b), a - G.l / 2] : [a - G.w / 2, dz * (G.l / 2 - b)]);
      for (let ob = 0; ob < 4; ob++) for (let oa = 0; oa < 3; oa++) {
        const ok = [], a0 = ((A / pa) % 1) * pa / 2 + (oa - 1) * pa / 3 + pa / 2, b0 = L * 0.5 + 0.06 + ob * ph / 4, S = new Int32Array((na + 1) * (nb + 1)), X = new Int32Array((na + 1) * (nb + 1)), N = new Int32Array((na + 1) * (nb + 1)); let any = 0;
        for (let r = 0; r < nb; r++) for (let c = 0; c < na; c++) {
          const [x, z] = xz(a0 + c * pa, b0 + r * ph); let f = x > -G.w / 2 && x < G.w / 2 && z > -G.l / 2 && z < G.l / 2; if (f) { const C = []; for (const q of body) { const X = x + (q[0] * cs + q[1] * sn) * k, Z = z + (-q[0] * sn + q[1] * cs) * k; if (clearAt(G, X, Z) < q[2] * k * (t < 0.7 ? 1.04 : 0.94) + (t < 0.7 ? G.st * 0.35 : 0)) { f = false; break; } C.push([X, Z]); } if (f && (G.up || G.hide)) f = levelOf(G, C) && !(o.seen && t < 1 && hidden(G, C) + (G.hide ? G.hide[cellAt(G, C[6][0], C[6][1])] || 0 : 0) > 0); }
          ok[r * na + c] = f; if (f) any++; S[(r + 1) * (na + 1) + c + 1] = (f ? 1 : 0) + S[r * (na + 1) + c + 1] + S[(r + 1) * (na + 1) + c] - S[r * (na + 1) + c];
        }
        if (any < n) continue;
        // (X: neighbours in a row with a wall between them; N: close to a wall, and much more in a lane between two)
        for (let r = 0; r < nb; r++) for (let c = 0; c < na; c++) { let w = 0; if (c + 1 < na && ok[r * na + c] && ok[r * na + c + 1]) for (const d of [-0.42, -0.2, 0, 0.2, 0.42]) { const [x, z] = xz(a0 + (c + 0.5) * pa, b0 + r * ph + d * L); if (clearAt(G, x, z) < pa * 0.38) w = 1; } X[(r + 1) * (na + 1) + c + 1] = w + X[r * (na + 1) + c + 1] + X[(r + 1) * (na + 1) + c] - X[r * (na + 1) + c]; let e = 0; if (n <= 60 && ok[r * na + c]) { const s = [-0.9, 0.9, -1.4, 1.4].map((q) => { const [x, z] = xz(a0 + c * pa + q * W, b0 + r * ph); return clearAt(G, x, z) < 0.05 ? 1 : 0; }); e = s[0] + s[1] + ((s[0] || s[2]) && (s[1] || s[3]) ? 12 : 0); } N[(r + 1) * (na + 1) + c + 1] = e + N[r * (na + 1) + c + 1] + N[(r + 1) * (na + 1) + c] - N[r * (na + 1) + c]; }
        const cnt = (r0, c0, r1, c1, T = S) => T[r1 * (na + 1) + c1] - T[r0 * (na + 1) + c1] - T[r1 * (na + 1) + c0] + T[r0 * (na + 1) + c0];
        for (let p = 1; p <= na; p++) {
          let rr = Math.ceil(n / p); if (rr > nb) continue; if (p > n) break;
          for (let more = 0; rr <= nb; rr++, more++) {
            if (more > 6 && rr < nb) rr = Math.min(nb, rr + Math.ceil(nb / 12)); let hit = false;
            for (let r0 = 0; r0 + rr <= nb; r0++) for (let c0 = 0; c0 + p <= na; c0++) {
              const m = cnt(r0, c0, r0 + rr, c0 + p); if (m < n) continue; hit = true;
              // as large as it can be on the screen; few holes; near the front and the middle
              const w = p * W * 1.75, h = rr * L * 1.2 /* (at the roomy spacing: closer together is no gain) */, v = Math.max(w / (wd || o.wide || 1.15), h) * (mul || 1) + (p * rr - m) * 0.55 * pa + (m - n) * 0.08 * pa + (o.dense ? 0 : t * L * 0.3) + (pt - 1) * L * 0.8 + (p > 1 ? cnt(r0, c0, r0 + rr, c0 + p - 1, X) * pa * (n > 60 ? 0.15 : 0.55) : 0) + cnt(r0, c0, r0 + rr, c0 + p, N) * pa * 0.1 + r0 * ph * 0.06 + Math.abs(a0 + (c0 + (p - 1) / 2) * pa - A / 2) * 0.12 + (mul ? 0 : li * 0.15 * L);
              if (!best || v < best.v) best = { v: v, t: t, yaw: yaw, ok: ok, na: na, r0: r0, c0: c0, rr: rr, p: p, pa: pa, wall: (c) => cnt(r0, c, r0 + rr, c + 1, X) > 0, a: (c) => a0 + c * pa, at: (a, r) => xz(a, b0 + r * ph) };
            }
            if (hit) break;
          }
        }
      }
    }); }
  }
  if (best) {
    // the rows fill from the front; the last one stands in the middle
    const rows = []; let left = n; for (let r = 0; r < best.rr && left > 0; r++) { const cs = []; for (let c = 0; c < best.p; c++) if (best.ok[(best.r0 + r) * best.na + best.c0 + c]) cs.push(c); const m = Math.min(left, cs.length), s = Math.floor((cs.length - m) / 2); if (m) rows.push(cs.slice(s, s + m).map((c) => [best.c0 + c, best.r0 + r])); left -= m; }
    // the same block again, a hand's width off a wall that runs through it and as loose as the pen lets it
    const sh = [], all = rows.flat(), mid = all.reduce((s, q) => s + best.a(q[0]), 0) / n; let walls = 0; for (let c = best.c0; c < best.c0 + best.p; c++) { sh[c] = walls; if (c + 1 < best.c0 + best.p && best.wall(c)) walls++; }
    const cs = Math.cos(best.yaw), sn = Math.sin(best.yaw), body = BODY.stand.concat(TIP.stand), place = (f, s, o) => rows.map((l) => l.map((q) => best.at(mid + (best.a(q[0]) - mid) * f + (sh[q[0]] - walls / 2) * s * W + o * W, q[1]))), fits = (R) => R.every((l) => l.every(([x, z]) => { const C = []; for (const q of body) { const X = x + (q[0] * cs + q[1] * sn) * k, Z = z + (-q[0] * sn + q[1] * cs) * k; if (clearAt(G, X, Z) < q[2] * k * 1.04 + G.st * 0.35) return false; C.push([X, Z]); } return levelOf(G, C) && !(o.seen && hidden(G, C) > 1); }));
    let R = null; if (!o.dense && n <= 200) for (const s of walls ? [0.6, 0.4, 0.2, 0] : [0]) for (let i = 8; i >= 0 && !R; i--) for (const q of [0, 0.25, -0.25, 0.5, -0.5]) { if (!s && !i) break; const l = place(1 + (Math.max(1, Math.min(1.5, W * 1.75 / best.pa)) - 1) * i / 8, s, q); if (fits(l)) { R = l; break; } }
    const pigs = []; (R || place(1, 0, 0)).forEach((q, r) => q.forEach(([x, z]) => pigs.push({ x: x, z: z, yaw: best.yaw, row: r }))); const e = [1e9, 1e9, -1e9, -1e9];
    pigs.forEach((q) => { [-1, 1].forEach((s) => { const x = q.x + Math.cos(q.yaw) * L * 0.5 * s, z = q.z - Math.sin(q.yaw) * L * 0.5 * s, m = W * 0.6; e[0] = Math.min(e[0], x - m); e[1] = Math.min(e[1], z - m); e[2] = Math.max(e[2], x + m); e[3] = Math.max(e[3], z + m); }); });
    return { pigs: pigs, tight: Math.min(1, best.t), box: { x0: e[0], z0: e[1], x1: e[2], z1: e[3] } };
  }
  return null;
}

// the same floor with pigs on it that stay where they are (the ones in the stalls of their pen): the others keep clear of them. pigs: [{ x, z, yaw, pose, k }]
export function hold(G, pigs, len) {
  if (!pigs.length) return G; const d = Float32Array.from(G.d), R = 0.6;
  pigs.forEach((p) => setPig({ x: p.x, z: p.z, yaw: p.yaw, pose: p.pose || 'stand' }, len / 1.65 * (p.k || 1)).c.forEach(([x, z, r]) => { const a = r + R; for (let j = Math.max(0, Math.floor((z - a + G.l / 2) / G.st)); j <= Math.min(G.nz - 1, Math.floor((z + a + G.l / 2) / G.st)); j++) for (let i = Math.max(0, Math.floor((x - a + G.w / 2) / G.st)); i <= Math.min(G.nx - 1, Math.floor((x + a + G.w / 2) / G.st)); i++) { const q = i + G.nx * j; if (d[q] > 0) d[q] = Math.max(0, Math.min(d[q], Math.hypot((i + 0.5) * G.st - G.w / 2 - x, (j + 0.5) * G.st - G.l / 2 - z) - r)); } }));
  return Object.assign({}, G, { d: d });
}
// everyone in her place for a look: in the stalls of the pen when it has one for each, else in rows on the floor, else (a small pen full of things)
// one by one along the walls, square to them. slots: [{ x, z, yaw }]. Gives { pigs: [{ x, z, yaw, row, slot }], box }: n pigs, or as many as stand without going through one another
export function lineAll(rng, G, n, o) {
  const L = o.len, W = L * WIDE, k = L / 1.65, slots = o.slots || [], S = (q) => ({ x: q.x, z: q.z, yaw: q.yaw, k: q.k || 1, row: 0, slot: true });
  const box = (l) => { const e = [1e9, 1e9, -1e9, -1e9]; l.forEach((q) => [-1, 1].forEach((s) => { const x = q.x + Math.cos(q.yaw) * L * 0.5 * s, z = q.z - Math.sin(q.yaw) * L * 0.5 * s; e[0] = Math.min(e[0], x - W * 0.6); e[1] = Math.min(e[1], z - W * 0.6); e[2] = Math.max(e[2], x + W * 0.6); e[3] = Math.max(e[3], z + W * 0.6); })); return { x0: e[0], z0: e[1], x1: e[2], z1: e[3] }; };
  // (a long bank of stalls is a thin strip on the screen: then rows on the floor, when they come out clearly larger)
  const big = (b) => Math.max((b.x1 - b.x0) / (o.wide || 1.15), b.z1 - b.z0);
  if (slots.length >= n) { const l = near(slots, n).map(S), b = box(l); const F = n > 16 && big(b) > L * 7 ? lineUp(G, n, { len: L, look: o.look, wide: o.wide }) : null; return F && big(F.box) < big(b) * 0.72 ? F : { pigs: l, box: b }; }
  const few = slots.length < n * 0.6; let R = null; for (const f of few ? [1, 0.94] : []) { R = lineUp(G, n, { len: L * f, look: o.look, wide: o.wide }); if (R) return R; }
  const inn = slots.map(S), rest = n - inn.length; // (some in the stalls, the others behind them)
  if (inn.length) { G = hold(G, inn, L); R = lineUp(G, rest, { len: L, look: o.look, wide: o.wide }) || lineUp(G, rest, { len: L * 0.94, look: o.look, wide: o.wide }); if (R) { const l = inn.concat(R.pigs.map((q) => Object.assign(q, { row: q.row + 1 }))); return { pigs: l, box: box(l) }; } }
  // one by one: every free spot, square to the walls, the next one as close to the others as it goes
  const H = herd(L * 1.02), st = Math.max(0.08, Math.sqrt(G.w * G.l) / 50), soft = [1, 0.92]; const l = [];
  for (const m of soft) for (const yaw of [Math.PI / 2, 0]) for (let z = -G.l / 2 + st / 2; z < G.l / 2; z += st) for (let x = -G.w / 2 + st / 2; x < G.w / 2 && l.length < rest; x += st) { const p = setPig({ pose: 'stand', x: x, z: z, yaw: yaw }, k); if (freeOf(G, H, p, m, m * 0.94)) { H.add(p); l.push({ x: x, z: z, yaw: yaw, row: 1 }); } }
  // (they do not all stand in line: as they lie in the pen, when more of them fit that way)
  if (l.length < rest) { const S = scatter(rng, G, rest, o); if (S.length > l.length) l.splice(0, l.length, ...S.map((q) => ({ x: q.x, z: q.z, yaw: q.yaw, row: 2, k: q.k }))); }
  const all = inn.concat(l); return { pigs: all, box: box(all) };
}
// n stalls that lie together, from the front
function near(slots, n) { if (slots.length === n) return slots; const c = slots.reduce((a, q) => [a[0] + q.x / slots.length, a[1] + q.z / slots.length], [0, 0]); return slots.map((q, i) => ({ q: q, i: i, d: Math.hypot(q.x - c[0], q.z - c[1]) })).sort((a, b) => a.d - b.d).slice(0, n).sort((a, b) => a.i - b.i).map((a) => a.q); }
// how many of n sows are in the stalls of their pen when they live in it: most, and more when there is little floor
export function inStalls(G, n, slots, len) { return Math.min(slots.length, n, Math.max(Math.round(n * 0.65), n - Math.floor(G.area / (len * len * WIDE * 2.8)))); }

// a full pen, not all one way: the floor in squares as long as a pig, four abreast in each, some this way and some that. null when n do not fit so
// (most: then as many as do, in the best of the ways that are tried)
function weave(rng, G, n, L, bed, most) {
  let top = []; const W = L * WIDE, k = L / 1.65; for (const gap of [1.1, 1.05, 1.01]) { const a = L * (gap > 1.06 ? 1.07 : 1.02), m = Math.max(1, Math.floor(a / (W * gap)));
    for (let o = 0; o < 4; o++) { const out = [], x0 = -G.w / 2 + (o & 1 ? (G.w % a) / 2 : 0.02), z0 = -G.l / 2 + (o & 2 ? (G.l % a) / 2 : 0.02), H = herd(L * 1.02); for (let z = z0; z + a * 0.6 < G.l / 2; z += a) for (let x = x0; x + a * 0.6 < G.w / 2; x += a) { let best = []; for (const lie of rng() < 0.5 ? [0, 1] : [1, 0]) { const l = []; for (let i = 0; i < m; i++) { const b = (i + 0.5) * a / m, p = setPig({ pose: 'stand', x: x + (lie ? b : a / 2), z: z + (lie ? a / 2 : b), yaw: lie ? Math.PI / 2 : 0 }, k); if (freeOf(G, H, p, 0.97)) l.push(p); } if (l.length > best.length) best = l; } best.forEach((p) => { H.add(p); out.push(p); }); }
      if (out.length >= n) { while (out.length > n) { const off = out.filter((p) => !bed(p.x, p.z)), l = off.length ? off : out; out.splice(out.indexOf(l[Math.floor(rng() * l.length)]), 1); } return out; } if (out.length > top.length) top = out; } }
  return most ? top : null;
}
// a pen with more pigs than its floor holds: as many as stand on it side by side, n at the most. The same ones every time: what is drawn of a pen does not change by itself.
// (kept with the floor: a room of fifty equal pens works it out once)
function packed(G, n, L, bed) {
  const sum = G.d.reduce((a, v) => a + v, 0), key = [n, L, G.st, Math.round(sum * 100)].join(), K = G.packs || (G.packs = {}); if (K[key]) return K[key].map((q) => Object.assign({}, q));
  let list = weave(makeRng(11), G, n, L, bed, true);
  // (rows shoulder to shoulder over the whole pen, in the direction and from the corner that hold most)
  for (const f of [1, 0.93]) { if (list.length >= n) break; const l = L * f, k = l / 1.65, pa = l * WIDE * 1.02, ph = l * 0.99, body = BODY.stand; for (const yaw of [0, Math.PI / 2]) { const A = yaw ? G.w : G.l, B = yaw ? G.l : G.w, cs = Math.cos(yaw), sn = Math.sin(yaw);
    for (let ob = 0; ob < 4; ob++) for (let oa = 0; oa < 3; oa++) { const ok = []; for (let b = l * 0.5 + 0.04 + ob * ph / 4; b < B; b += ph) for (let a = ((A / pa) % 1) * pa / 2 + (oa - 1) * pa / 3 + pa / 2; a < A; a += pa) { const x = yaw ? a - G.w / 2 : G.w / 2 - b, z = yaw ? G.l / 2 - b : a - G.l / 2, C = []; if (body.every((q) => { const X = x + (q[0] * cs + q[1] * sn) * k, Z = z + (-q[0] * sn + q[1] * cs) * k; C.push([X, Z]); return clearAt(G, X, Z) >= q[2] * k * 0.94; }) && levelOf(G, C)) ok.push({ x: x, z: z, yaw: yaw }); } if (ok.length > list.length) list = ok; } } }
  if (list.length > n) list = list.slice(0, n);
  K[key] = list.map((q) => ({ x: q.x, z: q.z, yaw: q.yaw })); return list;
}
// how a class spends the day: shares lying flat, on the belly, on their feet; the rest eats (studies of pigs by day, a little livelier)
const DAY = { sow: [0.44, 0.32, 0.17], gilt: [0.4, 0.3, 0.2], boar: [0.3, 0.4, 0.3], finisher: [0.44, 0.27, 0.17], weaner: [0.34, 0.27, 0.24] };
// n pigs about their pen as they live in it: a few at the feed and the water, most lying together along the walls and away from the feed, some about.
// o: { cls, len, quick (a hall with very many pigs: less time for each pen), feeds: [{ x, z }], drinks, soft: [{ x0, z0, x1, z1 }] (bedding, mats, solid lying floor) }. Gives n pigs, none on another; as many as the floor holds when there are more
// (from which side she comes to a place at the feed; f.a: the way it is open to, in degrees)
const from = (f, rng) => (f.a == null ? rng() * Math.PI * 2 : f.a * Math.PI / 180 + (rng() - 0.5) * 0.6);
export function scatter(rng, G, n, o) {
  const go = o.go || 0; if (G.view) G.view[2] = go < 2 ? 1 : 0;
  const L = o.len, k = L / 1.65, W = L * WIDE, day = DAY[o.cls] || DAY.finisher, H = herd(L * 1.02), cells = [], feeds = o.feeds || [], TAU = Math.PI * 2;
  for (let q = 0; q < G.d.length; q += 1) if (G.d[q] > W * 0.5) cells.push(q); if (!cells.length) return [];
  const made = cells.filter((q) => { const x = ((q % G.nx) + 0.5) * G.st - G.w / 2, z = (Math.floor(q / G.nx) + 0.5) * G.st - G.l / 2; return (o.soft || []).some((r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1); });
  const spot = (b) => { const from = b && made.length ? made : cells, q = from[Math.floor(rng() * from.length)]; return [((q % G.nx) + rng()) * G.st - G.w / 2, (Math.floor(q / G.nx) + rng()) * G.st - G.l / 2]; };
  const fd = (x, z) => { let m = 9; feeds.concat(o.drinks || []).forEach((f) => { m = Math.min(m, Math.hypot(f.x - x, f.z - z)); }); return m; };
  const bed = (x, z) => (o.soft || []).some((r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1);
  const put = (pose, x, z, yaw, soft, seen) => { const p = setPig({ pose: pose, x: x, z: z, yaw: yaw }, k); if (!freeOf(G, H, p, soft, 1, seen ? G.view : null)) return null; return p; };
  const mir = (p) => (rng() < 0.5 ? p : p + 'B');
  // nobody on her feet right in front of another one: she lies down, turns, or goes where there is room
  const apart = (D, all) => { if (G.view) for (let it = 0; it < 3; it++) { let bad = 0; all.forEach((p) => { if (/^(belly|side|eat)/.test(p.pose)) return; const front = () => D.near(p.x, p.z, (o) => o !== p && (o.x - p.x) * G.view[0] + (o.z - p.z) * G.view[1] > 0 && covers(p, o, G.view)); if (!front()) return; const o0 = [p.x, p.z, p.yaw, p.pose]; let ok = false; D.del(p);
    for (const q of ['belly', 'bellyB']) { if (ok) break; p.pose = q; setPig(p, k); ok = freeOf(G, D, p, 0.91, 0.89); } for (let t = 0; t < 40 && !ok; t++) { const s = 0.04 + t * 0.006; p.pose = t % 2 ? 'belly' : 'bellyB'; p.x = o0[0] + rng.n(-s, s) * L; p.z = o0[1] + rng.n(-s, s) * L; p.yaw = o0[2] + rng.n(-0.3, 0.3); setPig(p, k); ok = freeOf(G, D, p, 0.92, 0.89); } for (let t = 0; t < 60 && !ok; t++) { const s = t * 0.004; p.pose = t % 2 ? 'belly' : 'bellyB'; p.x = o0[0] + rng.n(-s, s) * L; p.z = o0[1] + rng.n(-s, s) * L; p.yaw = o0[2] + rng.n(-0.12, 0.12); setPig(p, k); ok = freeOf(G, D, p, 0.903, 0.86); } if (!ok) { [p.x, p.z, p.yaw, p.pose] = o0; setPig(p, k); bad++; } D.add(p); }); if (!bad) break; } };
  const full = n * L * W * 1.12 / Math.max(0.01, G.area), dense = full > (o.quick ? 0.55 : 0.62);
  if (!dense) {
    // at the feed and the water, heads to it
    const eat = (f, pose) => { for (let t = 0; t < (H.all.length ? 160 : 240); t++) { const a = from(f, rng), r = (pose === 'eat' ? 0.74 : 0.86) * k + 0.03 + Math.floor(t / 24) * 0.05 /* (a wide trough: as near as it lets her) */; if (clearAt(G, f.x + Math.cos(a) * r, f.z + Math.sin(a) * r) < W * 0.45) continue; const p = put(pose, f.x + Math.cos(a) * r, f.z + Math.sin(a) * r, Math.atan2(Math.sin(a), -Math.cos(a)) + rng.n(-0.12, 0.12), t < 160 ? 1.12 : 0.97, t < 160); if (p && (t > 160 || !hidden(G, p.c))) { H.add(p); return true; } } return false; };
    let e = Math.max(n > 2 ? 1 : 0, Math.round(n * (1 - day[0] - day[1] - day[2]))); { const F = feeds.map((f) => [rng(), f]).sort((a, b) => a[0] - b[0]); for (let t = 0; t < F.length * 2 && e > 0; t++) if (eat(F[t % F.length][1], 'eat')) e--; }
    if (n > 5 && (o.drinks || []).length) eat(o.drinks[Math.floor(rng() * o.drinks.length)], 'stand');
    const up = Math.round(n * day[2]); let lie = Math.max(0, n - H.all.length - up), stuck = 0;
    // lying: against a wall, or against one that lies already. The ones that move in together lie together
    const lying = [], heads = Math.max(1, Math.round(lie / 7)), firm = [], most = () => 4 + Math.floor(rng() * (n > 60 ? 9 : 5));
    while (lie > 0 && stuck < 6) {
      let b = null; const flat = rng() < day[0] / (day[0] + day[1]);
      for (let t = 0; t < 40; t++) {
        let x, z, yaw; const pose = mir(flat && t < 24 ? 'side' : 'belly'), open = lying.length >= heads && t % 6 ? lying.filter((q) => firm[q.firm].n < firm[q.firm].most) : [], friend = open.length ? open[Math.floor(rng() * open.length)] : null;
        if (friend) { const s = rng() < 0.5 ? 1 : -1, turn = rng() < 0.3 ? Math.PI : 0, off = (W * (1.08 + rng() * 0.16) + (/side/.test(pose) || /side/.test(friend.pose) ? W * 0.75 * (rng() < 0.7 ? 1 : 0) : 0)) * s, al = rng.n(-0.16, 0.16) * L; yaw = friend.yaw + turn + rng.n(-0.17, 0.17); x = friend.x + Math.cos(friend.yaw) * al + Math.sin(friend.yaw) * off; z = friend.z - Math.sin(friend.yaw) * al + Math.cos(friend.yaw) * off; }
        else { [x, z] = spot(t % 18 > 0); const c = clearAt(G, x, z), gx = clearAt(G, x + 0.1, z) - clearAt(G, x - 0.1, z), gz = clearAt(G, x, z + 0.1) - clearAt(G, x, z - 0.1), g = Math.hypot(gx, gz); if (g < 0.02) yaw = rng() * TAU; else { const flank = rng() < 0.7, lat = /side/.test(pose), want = flank ? (lat ? 0.25 : 0.232) * k + G.st * 0.5 + 0.005 : L * 0.58; x += gx / g * (want - c); z += gz / g * (want - c); yaw = flank ? Math.atan2(-gx, -gz) + (lat ? (/B$/.test(pose) ? 0 : Math.PI) : rng() < 0.5 ? 0 : Math.PI) : Math.atan2(-gz, gx); yaw += rng.n(-0.05, 0.05); } /* (on her side with her back to the wall) */ }
        const p = put(pose, x, z, yaw, 0.99, stuck < 2); if (!p) continue; const hid = hidden(G, p.c); if (hid && t < 34) continue; p.firm = friend ? friend.firm : -1;
        const v = Math.min(fd(x, z), 1.6) * 0.7 + (friend ? 0.7 : 0) - Math.min(1.2, Math.max(0, clearAt(G, x, z) - W * 0.6)) * 1.1 + (bed(x, z) ? 2.8 : 0) - hid * 1.1 + (lying.length < heads ? Math.min(6, ...lying.map((q) => Math.hypot(q.x - x, q.z - z)), 6) * 0.4 : 0) + rng() * 0.5;
        if (!b || v > b.v) { b = p; b.v = v; }
      }
      if (b) { if (b.firm < 0) { b.firm = firm.length; firm.push({ n: 0, most: most() }); } firm[b.firm].n++; H.add(b); lying.push(b); lie--; stuck = 0; } else stuck++;
    }
    // on their feet, and a few that sit
    let left = n - H.all.length; for (let t = 0; t < left * 40 && H.all.length < n - lie; t++) { const [x, z] = spot(), p = put(rng() < 0.45 ? 'walk' : rng() < 0.4 ? mir('look') : 'stand', x, z, rng() * TAU, t < left * 25 ? 1.1 : 0.99, t < left * 25); if (p && !(t < left * 22 && hidden(G, p.c))) H.add(p); }
    // (the last few: any free spot, on bedding first, with her side to a wall or to a neighbour)
    for (let c = 0; c < 6000 && H.all.length < n; c++) { const late = c > 3600, pal = c % 4 && !late && lying.length ? lying[Math.floor(rng() * lying.length)] : null, off = pal && W * (1.1 + rng() * 0.2) * (rng() < 0.5 ? 1 : -1), [x, z] = pal ? [pal.x + Math.sin(pal.yaw) * off, pal.z + Math.cos(pal.yaw) * off] : spot(c % 3 > 0 && !late); if (clearAt(G, x, z) < W * 0.42 || H.near(x, z, (b) => (b.x - x) * (b.x - x) + (b.z - z) * (b.z - z) < W * W * 0.8)) continue; const gx = clearAt(G, x + 0.15, z) - clearAt(G, x - 0.15, z), gz = clearAt(G, x, z + 0.15) - clearAt(G, x, z - 0.15), by = pal ? pal.yaw : H.all.length ? H.all[Math.floor(rng() * H.all.length)].yaw : 0; const p = put(late && c % 2 ? 'stand' : mir('belly'), x, z, (pal || c % 2 ? by : Math.atan2(-gx, -gz)) + (rng() < 0.5 ? Math.PI : 0) + rng.n(-0.2, 0.2), late ? 0.93 : 0.97, !late); if (p && (late || !hidden(G, p.c))) { H.add(p); if (p.pose[0] === 'b') lying.push(p); } }
    if (H.all.length === n) { apart(H, H.all.slice()); return H.all.map(clean); }
    let best = o.best && o.best.length >= H.all.length ? o.best : H.all.map(clean); if (o.once) return best; if (go < (o.quick ? 1 : 3)) return scatter(rng, G, n, Object.assign({}, o, { go: go + 1, best: best }));
    // (a small pen: a few pigs find a place one by one that rows do not have)
    const P0 = packed(G, n, L, bed); if (P0.length < n) { for (let s = 1; n <= 12 && s < 13 && best.length < n; s++) { const l = scatter(makeRng(s * 97), G, n, Object.assign({}, o, { go: 2, once: true })); if (l.length > best.length) best = l; } if (best.length > P0.length) return best; }
  }
  // full pens: rows first, then everyone shifts, turns and lies down as far as the others let her
  const D = herd(L * 1.02), ate = []; let list = null;
  // (who eats comes first, and the rows leave her place out; without her when they do not fit then)
  const over = n * L * W * 0.8 > G.area; // (no use to try: more than any way of standing holds)
  if (feeds.length && !over) { const F = feeds.map((f) => [rng(), f]).sort((a, b) => a[0] - b[0]), most = Math.max(1, Math.round(n * 0.07)); for (const [, f] of F) for (let q = 0; q < 160 && ate.length < most; q++) { const a = from(f, rng), r = 0.74 * k + 0.03 + Math.floor(q / 20) * 0.05, x = f.x + Math.cos(a) * r, z = f.z + Math.sin(a) * r; if (clearAt(G, x, z) < W * 0.45) continue; const p = setPig({ pose: 'eat', x: x, z: z, yaw: Math.atan2(Math.sin(a), -Math.cos(a)) + rng.n(-0.1, 0.1) }, k); if (freeOf(G, D, p, 1.1)) { D.add(p); ate.push(p); break; } }
    while (ate.length && !list) { list = weave(rng, hold(G, ate, L), n - ate.length, L, bed); if (!list) D.del(ate.pop()); } }
  if (!list && !over) list = weave(rng, G, n, L, bed); if (!list && !over) { const R = lineUp(G, n, { len: L, dense: true, seen: false }) || lineUp(G, n, { len: L * 0.93, dense: true, seen: false }); list = R ? R.pigs : null; }
  if (!list) list = packed(G, n, L, bed); // (they used to stand closer than bodies can, one through the other)
  list.forEach((q) => D.add(setPig({ pose: 'stand', x: q.x, z: q.z, yaw: q.yaw + (rng() < 0.4 ? Math.PI : 0) }, k)));
  const all = D.all.filter((p) => p.pose !== 'eat'); const its = o.quick || n > 80 ? 26 : 160; for (let it = 0; it < its; it++) all.forEach((p) => { const o0 = [p.x, p.z, p.yaw, p.pose], big = it < its * 0.7 ? 1 : 0.4; D.del(p); p.x += rng.n(-0.2, 0.2) * L * big; p.z += rng.n(-0.2, 0.2) * L * big; p.yaw += rng.n(-0.7, 0.7) * big; if (it > 6 && p.pose === 'stand' && rng() < 0.3) p.pose = mir(rng() < 0.55 ? 'side' : 'belly'); setPig(p, k); if (!freeOf(G, D, p, 0.97)) { [p.x, p.z, p.yaw, p.pose] = o0; setPig(p, k); } D.add(p); });
  all.forEach((p) => { if (p.pose === 'stand' && rng() < 0.75) { const was = p.pose; D.del(p); p.pose = 'belly'; setPig(p, k); if (!freeOf(G, D, p, 0.93, 0.89)) { p.pose = 'bellyB'; setPig(p, k); if (!freeOf(G, D, p, 0.93, 0.89)) { p.pose = was; setPig(p, k); } } D.add(p); } });
  // some eat, when the others leave room at the feed
  let e = feeds.length && !ate.length ? Math.max(1, Math.round(n * (1 - day[0] - day[1] - day[2]))) : 0; for (let t = 0; t < feeds.length * 3 && e > 0; t++) { const f = feeds[Math.floor(rng() * feeds.length)], by = all.filter((p) => p.pose !== 'eat').map((p) => [Math.hypot(p.x - f.x, p.z - f.z), p]).sort((a, b) => a[0] - b[0]).slice(0, 5);
    for (const [, p] of by) { const o0 = [p.x, p.z, p.yaw, p.pose]; let ok = false; D.del(p); p.pose = 'eat'; for (let q = 0; q < 200 && !ok; q++) { const a = from(f, rng), r = 0.74 * k + 0.03 + Math.floor(q / 20) * 0.05; if (clearAt(G, f.x + Math.cos(a) * r, f.z + Math.sin(a) * r) < W * 0.45) continue; p.x = f.x + Math.cos(a) * r; p.z = f.z + Math.sin(a) * r; p.yaw = Math.atan2(Math.sin(a), -Math.cos(a)) + rng.n(-0.12, 0.12); setPig(p, k); ok = freeOf(G, D, p, 0.95); } if (!ok) { [p.x, p.z, p.yaw, p.pose] = o0; setPig(p, k); } D.add(p); if (ok) { e--; break; } } }
  apart(D, D.all.slice());
  return D.all.map(clean);
}
const clean = (p) => ({ pose: p.pose, x: p.x, z: p.z, yaw: p.yaw });
