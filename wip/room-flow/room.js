/* =====================================================================
   Sentri room walk, workflow study. Built from round 13; the round itself is kept in old/round13.html.
   ONE MAP, ONE SCALE. The room is drawn once (floorFor) and never changes size by itself. Every pen says who stands there and how she is; the walk's marks stand next to the code.
   ONE CARD. What is open on a pig stands side by side in its first line (thingsOf), one of it open at a time (tabOn). The card adds to the pen and never repeats it.
   ONE FILLED KEY: the usual next thing. When there is nothing to answer it is the arrow on.
   The arrows move what stands between them: from pen to pen, or from pig to pig. They record nothing.
   A CHECK BY EXCEPTION (heat, return) says nothing about a sow that shows nothing: only what is seen is tapped, and Finish records the rest.
   BREEDING is a task of its own; a sow found in heat is bred on the card that is open. Doses only; a dose has its batch number, a boar his ear tag.
   PIGLET PROCESSING is one task with the jobs a litter is due for by its age. FEED: one change is one step on a feed curve and one tick, whatever number of pens it has.
   STATE (one object): room, view (walk | prod), task, kind, why, flip, w, z, open (a pen, or pen#tag, or pen#=place), tab ('j:' + job | 'feed' | 't:' + task), listed, last, fresh, pos, end ({ at }), inp, look, mini, seen, walked,
     rec[key], added[key], dose[key], off[job], lastDose, used, labels, ask ({ s, id, why }), back, lastJob, fin[task], fed[change], feedx[key], pick, sheet, req, asks, clock, toast.
   EVENTS: reduce(st, type, a) has one case for each.
   PURE LOGIC has no DOM: everything above "render". Then one render function per part, each a string of HTML.
   mountRoom(host) is the phone; mountPart(host) one part alone, for the sheets of components.
   C = numbers, IC = icons, TYPES = pen types, ROOMS = fixtures shaped like the app's data.
   ===================================================================== */
const C = { STEP_GUARD_MS: 160, SHEET_GUARD_MS: 500, CARD_GUARD_MS: 500, TOAST_MS: 2400, TOAST_UNDO_MS: 5000, DUE_GRACE_MIN: 60, HOLD_MS: 850, ARM_MIN_MS: 400, ARM_MS: 5000, SLOP: 12, SWIPE: 56, BOUNCE_PX: 36, GLIDE_MS: 520,
  TAP: 45, SIDE_PX: 7, FADE: 24, PEN_PX: 130, TILE_PX: 66, CARD_PX: 244, TALL_PX: { heat: 290 }, BAND_PX: 52, LAB_PX: 24, MINI: [25, 26], MINI_BIG: [72, 112], KIND_CM: 12, WALL_CM: 10, CROSS_CM: 120, STAND: .58 };   // TAP = a stall with its wall, so that 44 px can be hit; CARD_PX = the card as it usually is: the map comes to rest above it, so a card that grows by a line leaves the pens where they are; STAND = how far down the open part of the map the open pen comes to rest, so that more of the way ahead shows
const IC = {
  left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', up: 'M5 15l7-7 7 7', down: 'M5 9l7 7 7-7', close: 'M6 6l12 12M18 6L6 18', 
  tick: 'M5 12.5l4.5 4.5L19 7', turn: 'M4 9a8 8 0 0 1 14-3l2 2M20 4v4h-4M20 15a8 8 0 0 1-14 3l-2-2M4 20v-4h4', aUp: 'M12 19V5M6 11l6-6 6 6',
  door: 'M6 21V4h12v17M4 21h16M14.5 12.5h.01', clock: 'M12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16zM12 8v4l3 2', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14',
  aDown: 'M12 5v14M6 13l6 6 6-6', hold: 'M9 6v12M15 6v12', Snip: 'M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM20 4L8.1 15.9M14.5 14.5L20 20M8.1 8.1L12 12',
  
  
  Tasks: 'M4 6.5l1.5 1.5L8 5.5M11.5 7H20M4 12.5l1.5 1.5L8 11.5M11.5 13H20M4 18.5l1.5 1.5L8 17.5M11.5 19H20', bksp: 'M9 6h11v12H9l-5-6zM12.5 9.5l5 5M17.5 9.5l-5 5',
  Heat: 'M12 3c1 3.5 5 5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-3.5 2-5 .8 1.5 1.6 2 2.5 2.3C11.2 8 11.3 5.5 12 3z',
  Tube: 'M9 3h6M10 3v12a2 2 0 0 0 4 0V3M10 10h4M12 19v2', Return: 'M4 12a8 8 0 1 0 3-6.2M4 4v4.5h4.5', Preg: 'M12 4L4.5 16.5c4.8 2.6 10.2 2.6 15 0zM8.7 11.4c2.1 1 4.5 1 6.6 0',
  Syringe: 'M18 2l4 4M17 7l3-3M19 9L8.7 19.3c-1 1-2.5 1-3.4 0l-.6-.6c-1-1-1-2.5 0-3.4L15 5M9 11l4 4M5 19l-3 3M14 4l6 6',
  Treat: 'M18 2l4 4M17 7l3-3M19 9L8.7 19.3c-1 1-2.5 1-3.4 0l-.6-.6c-1-1-1-2.5 0-3.4L15 5M9 11l4 4M5 19l-3 3M14 4l6 6', Eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6z',
  Tool: 'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z',
  Feed: 'M3 11h18a9 9 0 0 1-18 0zM8 7c0-1.5 1-2 1-3.5M12 7c0-1.5 1-2 1-3.5M16 7c0-1.5 1-2 1-3.5', Note: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6',
  Ruler: 'M3.5 16.5l13-13 4 4-13 13zM7.5 12.5l2 2M10.5 9.5l2 2M13.5 6.5l2 2', Thermo: 'M10 13.5V5a2 2 0 0 1 4 0v8.5a4 4 0 1 1-4 0zM12 9v8', Scale: 'M5 7h14l1.5 13h-17zM9 7a3 3 0 0 1 6 0M12 12l2-2',
  Move: 'M4 8h13M13 4l4 4-4 4M20 16H7M11 12l-4 4 4 4', Cross: 'M12 4v16M6 9h12', Chat: 'M4 5h16v11H10l-5 4v-4H4z', Pig: 'M4.5 13a7 6 0 0 1 12.2-4.2L20 8l-.6 3.4c.4.5.6 1 .6 1.6h1v3h-2.2a7 7 0 0 1-1.8 1.5V20h-3v-1.2h-3V20H8v-2.3A6 6 0 0 1 4.5 13zM4.5 13c-1.2 0-2-.8-2-2M15.5 12h.01',
  scan: 'M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16M8 8.5v7M11 8.5v7M13.5 8.5v7M16.5 8.5v7', search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16.2 16.2L20.5 20.5', bang: 'M12 6.5v7M12 17.4v.2', out: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16.2 16.2L20.5 20.5M8 11h6', 
  half: 'M8 20V5M4.5 8.5L8 5l3.5 3.5M16 4v15M12.5 15.5L16 19l3.5-3.5',
  Drop: 'M12 3.5s6 6.3 6 10.5a6 6 0 0 1-12 0c0-4.2 6-10.5 6-10.5z',
};
const ic = (n, s, w, f) => `<svg${f ? ' class="f"' : ''} width="${s || 20}" height="${s || 20}" viewBox="0 0 24 24" stroke-width="${w || 1.8}" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
/* one mark per status, one meaning each: the job's own icon is to do now, a clock is later, a tick is a good result, a filled cross is a result that is a no, a bang is late */
const noX = (z) => `<svg width="${z}" height="${z}" viewBox="0 0 15 15" class="f" aria-hidden="true"><path fill-rule="evenodd" d="M7.5 0a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15zM4.5 5.6l1.1-1.1 1.9 1.9 1.9-1.9 1.1 1.1-1.9 1.9 1.9 1.9-1.1 1.1-1.9-1.9-1.9 1.9-1.1-1.1 1.9-1.9z"/></svg>`;
const MARK = { wait: ic('clock', 17, 2.2), done: ic('tick', 17, 2.8), seen: ic('tick', 17, 2.2), no: noX(17), late: '<svg width="17" height="17" viewBox="0 0 14 14" aria-hidden="true" stroke-width="2.6"><path d="M7 2.5v6M7 11.5h.01"/></svg>' };
const JOBIC = { heat: 'Heat', mate: 'Tube', ret: 'Return', preg: 'Preg', far: 'Pig' };
const markOf = (ps) => ps.c === 'due' ? ic(ps.ic || JOBIC[ps.job] || 'Heat', 17, 2.2) : MARK[ps.c] || '';
/* walk jobs by kind: family tint, icon, key name; ends = has an end the worker ticks; rec = a record made today, shown only */
const KIND = { far: { f: 'prod', i: 'Pig', n: 'Farrowing' }, fault: { f: 'routine', i: 'Tool', n: 'Fix', ends: 1, must: 1 }, watch: { f: 'health', i: 'Eye', n: 'Watch' }, feed: { f: 'routine', i: 'Feed', n: 'Feed', ends: 1 }, dose: { f: 'health', i: 'Treat', n: 'Dose', ends: 1, must: 1 }, note: { f: 'routine', i: 'Note', n: 'Note', ends: 1 },
  backfat: { f: 'measure', i: 'Ruler', n: 'Backfat', rec: 1 }, temp: { f: 'measure', i: 'Thermo', n: 'Temperature', rec: 1 }, treat: { f: 'health', i: 'Treat', n: 'Treatment', rec: 1 }, weigh: { f: 'measure', i: 'Scale', n: 'Weight', rec: 1 }, other: { f: 'routine', i: 'Note', n: 'Record', rec: 1 } };
const URG = ['far', 'dose', 'fault', 'watch', 'note', 'feed'];
const MED = { Amoxicillin: 10, Meloxicam: 5, Oxytocin: 2 };             // the usual dose comes with the medicine                 // the order jobs are shown in: what cannot wait comes first
const T = (hm) => { const [h, m] = hm.split(':').map(Number); return h * 60 + m; };
const HM = (min) => String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0');
const pad = (n) => String(n).padStart(2, '0');
const last4 = (tag) => String(tag).slice(-4);
const penOf = (key) => String(key).split('#')[0];                        // a pig in a group pen is pen#tag; a stall or a whole pen is its code
const same = (list) => list.length && list.every((x) => x === list[0]) ? list[0] : '';   // what a whole pen shares, or nothing

/* ---------- pen types and room shapes: lanes and order as the console's farm layout gives them (20 Dec 2026); sizes as published housing guides give them, each with its source in notes/ROUND10.md ----------
   h = what the pen holds; w = its length along the aisle and d = its depth, a = the aisle in front of it, all in cm; stalls = stalls inside the pen */
const TYPES = {
  gest: { n: 'Gestation stall', h: 'one', w: 65, d: 220, a: 100 }, boar: { n: 'Boar pen', h: 'one', w: 240, d: 300, a: 100 }, crate: { n: 'Farrowing crate', h: 'litter', w: 180, d: 260, a: 120 }, nurs: { n: 'Nursery pen', h: 'many', w: 180, d: 300, a: 80 },
  group: { n: 'Group pen', h: 'group', w: 300, d: 500, a: 120 }, group14: { n: 'Group pen', h: 'group', w: 420, d: 720, a: 120 }, fstalls: { n: 'Pen with stalls', h: 'group', w: 760, d: 350, a: 100, stalls: 10 }, sick: { n: 'Sick pen', h: 'group', w: 240, d: 350, a: 120 }, sicklg: { n: 'Sick pen, large', h: 'group', w: 700, d: 480, a: 120 },
};
const INNER = { w: 70, d: 230 };                                         // a stall inside a pen; the open floor between the two rows is what is left, 300 cm
function shape(R) {                                  // the room as it is built: every pen with its place, and the alleys. An alley is an aisle and the lanes that face it
  R.pens = {}; R.where = {}; R.rows = {};
  const run = (l, runs, end) => { let i = 0, cm = 0; const out = []; runs.forEach(([t, n], k) => { if (k) cm += C.KIND_CM; for (let j = 0; j < n; j++) { const code = l + pad(++i); R.pens[code] = { code, lane: l, i, t: TYPES[t], a: cm, b: cm + TYPES[t].w, end: end || '' }; out.push(code); cm += TYPES[t].w; } }); R.rows[l] = out; return out; };
  const lanes = R.lanes.map(([l, runs]) => [l, run(l, runs)]), back = R.back || []; R.alleys = [];       // back = the lanes that stand back to back with the one after them
  for (let i = 0; i < lanes.length; i++) { const two = lanes[i + 1] && !back.includes(i); R.alleys.push(two ? { left: lanes[i][0], right: lanes[i + 1][0], L: lanes[i][1], R: lanes[i + 1][1] } : { left: '', right: lanes[i][0], L: [], R: lanes[i][1] }); if (two) i++; }   // a lane with no lane across from it has the aisle on its left
  (R.ends || []).forEach(([l, at, runs]) => { const ss = run(l, runs, at), n = R.alleys.length; ss.forEach((s, k) => { const al = R.alleys[Math.floor(k / ss.length * n)]; (al[at] = al[at] || []).push(s); }); });   // a row across the room: each aisle has the part that stands at its own end
  R.alleys.forEach((al, ai) => { al.L.concat(al.R, al.far || [], al.near || []).forEach((s) => { R.where[s] = ai; }); });
  R.plan = plan(R); return R;
}
function plan(R) {                                   // the room from above, in cm and to scale: y runs from the far wall (0) to the near door. Nothing here knows about the phone
  const A = R.alleys, P = R.pens, dep = (ss) => Math.max(0, ...ss.map((s) => P[s].t.d)), len = (ss) => Math.max(0, ...ss.map((s) => P[s].b)), wide = (ss) => ss.reduce((a, s) => a + P[s].t.w, 0), at = {}, aisles = [];
  let x = 0; const cols = A.map((al) => { const dl = dep(al.L), dr = dep(al.R), aw = P[(al.R[0] || al.L[0])].t.a, c = { ax: x + dl, aw }; x += dl + aw + dr + C.WALL_CM; return c; });
  const L = Math.max(...A.map((al) => Math.max(len(al.L), len(al.R)))), row = (e) => A.flatMap((al) => al[e] || []), far = row('far'), near = row('near'), top = far.length ? dep(far) : 0, bot = near.length ? dep(near) : 0, lanes = x - C.WALL_CM, W = Math.max(lanes, wide(far), wide(near)), off = (W - lanes) / 2, yb = top + (R.walkway||C.CROSS_CM) + L, H = yb + (R.walkway||C.CROSS_CM) + bot;
  A.forEach((al, i) => { const c = cols[i]; aisles.push({ x: c.ax + off, y: top + (R.walkway||C.CROSS_CM), w: c.aw, h: L });
    al.L.forEach((s) => { const p = P[s]; at[s] = { x: c.ax + off - p.t.d, y: yb - p.b, w: p.t.d, h: p.t.w, side: 'l' }; }); al.R.forEach((s) => { const p = P[s]; at[s] = { x: c.ax + off + c.aw, y: yb - p.b, w: p.t.d, h: p.t.w, side: 'r' }; }); });
  [[far, 't', 0], [near, 'b', H - bot]].forEach(([ss, side, y]) => { let x2 = (W - wide(ss)) / 2; ss.forEach((s) => { const t = P[s].t; at[s] = { x: x2, y: side === 't' ? y + top - t.d : y, w: t.w, h: t.d, side }; x2 += t.w; }); });
  return { W, H, at, aisles, cross: [{ x: 0, y: top, w: W, h: (R.walkway||C.CROSS_CM) }, { x: 0, y: yb, w: W, h: (R.walkway||C.CROSS_CM) }] };
}
const turned = (R, b, flip) => flip ? Object.assign({}, b, { x: R.plan.W - b.x - b.w, y: R.plan.H - b.y - b.h, side: { l: 'r', r: 'l', t: 'b', b: 't' }[b.side] }) : b;   // the map turned round is the room turned by half a turn
const boxOf = (R, s, flip) => { const b = R.plan.at[penOf(s)], n = slotOf(R, s); return turned(R, n ? innerBox(R, penOf(s), n) : b, flip); };   // where a pen, or a stall inside one, stands on the map as it is drawn
function innerBox(R, pen, n) {                       // the stalls inside a pen stand upright along its two side walls: 1 at the gate in the row nearer the door, out along it, and back along the other
  const b = R.plan.at[pen], N = R.pens[pen].t.stalls, per = N / 2, first = n <= per, k = first ? n - 1 : N - n, rest = b.w - per * INNER.w;
  return { x: b.side === 'l' ? b.x + b.w - rest - (k + 1) * INNER.w : b.x + rest + k * INNER.w, y: first ? b.y + b.h - (R.drawing?110:INNER.d) : b.y, w: INNER.w, h: (R.drawing?110:INNER.d), side: b.side, row: first ? 'b' : 't' };
}
const slotOf = (R, s) => { const i = String(s).indexOf('#='); return i > 0 ? +s.slice(i + 2) : ((R.pigs[s] || {}).slot || 0); };   // the stall a pig stands in inside her pen. An empty one is pen#=number
function scaleOf(R, w) { if (R.drawing) return displayScale(R,w);                             // px to a cm, the same for the whole room. One aisle with its two lanes fills the phone, as long as the smallest pen can be hit; a room of big pens is drawn smaller as a whole, so that a few of them never fill the glass
  const P = R.alleys.flatMap((al) => al.L.concat(al.R)).map((s) => R.pens[s].t), block = Math.max(...R.alleys.map((al) => Math.max(0, ...al.L.map((s) => R.pens[s].t.d)) + R.pens[al.R[0]].t.a + Math.max(...al.R.map((s) => R.pens[s].t.d))));
  return Math.max(C.TAP / Math.min(...P.map((t) => Math.min(t.w, t.d))), Math.min((w - 2 * C.SIDE_PX) / block, C.PEN_PX / Math.max(...P.map((t) => t.w))));
}
function gridIn(n, w, h) {                           // pigs that move about are tiles on the floor of their pen: { c, r, w, h } for the layout with the roomiest tiles, or null when none can be hit
  const g = 5, p = 8; let best = null; for (let c = 1; c <= n; c++) { const r = Math.ceil(n / c), tw = Math.min(150, (w - 2 * p - (c - 1) * g) / c), th = Math.min(62, (h - 2 * p - (r - 1) * g) / r), z = Math.min(tw / 2, th); if (tw >= C.TILE_PX && th >= 44 && (!best || z > best.z + .5)) best = { c, r, w: tw, h: th, g, z }; }
  return best;
}
const floorOf = (R, pen) => { const b = R.plan.at[pen]; return R.pens[pen].t.stalls ? { x: b.x, y: b.y + (R.drawing?110:INNER.d), w: b.w, h: b.h - 2 * (R.drawing?110:INNER.d) } : b; };   // the open floor of a pen
const looseIn = (R, pen) => (R.in[pen] || []).filter((k) => !R.pigs[k].slot);
function fits(R, pen, k) { const f = floorOf(R, pen), n = looseIn(R, pen).length; return (!R.in[pen] || Math.min(f.w, f.h) * k >= C.TAP - 1) && (!n || !!gridIn(n, Math.floor(f.w * k), Math.floor(f.h * k) - C.LAB_PX)); }   // can everything in this pen be hit at this scale?
function nearOf(R, s, w, manual) {                           // the closer scale a pen is opened at, when what is in it is too small on the map of the room; else 0
  const k = scaleOf(R, w), pen = penOf(s), b = R.plan.at[pen], row = Math.min(b.w, b.h) * k < C.TAP - 1; if (!row && fits(R, pen, k)) return manual && R.in[pen] && !fits(R, pen, manual) ? k : 0; let zoom = row ? C.TAP / Math.min(b.w, b.h) : (w - 2 * C.SIDE_PX) / b.w;
  // On a narrow phone the whole pen can fit across the screen while its pigs still cannot be tapped.
  if (R.in[pen] && !fits(R, pen, zoom)) {
    let lo = Math.max(1, Math.ceil(zoom * b.w)), hi = lo;
    while (!fits(R, pen, hi / b.w)) hi *= 2;
    while (lo < hi) { const mid = Math.floor((lo + hi) / 2); if (fits(R, pen, mid / b.w)) hi = mid; else lo = mid + 1; }
    zoom = hi / b.w;
  }
  return zoom;
}
const step1 = (batch, stage, from, to, at, ex, o) => Object.assign({ id: 'b' + batch, batch, stage, from, to, at, ex: ex || {} }, o);   // one step on a feed curve today: kg a pig a day before and from now on, the pens on it, and `ex`, the pigs on it that get something else: { pct | hold (kg a day) | stay (a diet), why, days }

/* ---------- fixtures: rooms shaped like the app's data. Lanes are listed as built, left to right, pen 1 at the near door. `back` names the lanes that stand back to back with the next one ---------- */
function mkTags(n, base, mul, add, fixed) { const used = new Set(Object.values(fixed)), out = []; let i = 0; while (out.length < n) { const v = String(base + ((i * mul + add) % 200)); i++; if (!used.has(v)) { used.add(v); out.push(v); } } return out; }
const HEATT = (o) => Object.assign({ id: 'heat', name: 'Heat check', short: 'Heat', oth: 'heat checks', when: 'Morning', ic: 'Heat', kinds: ['heat'], ask: 'Finish heat check?', said: 'Heat check finished', next: '15:30', none: 'in heat' }, o);
const BREED = (o) => Object.assign({ id: 'breed', name: 'Breeding', unit: 'mating', oth: 'to breed', ic: 'Tube', kinds: ['m1', 'm2', 'm3'], ask: 'Finish breeding?', said: 'Breeding finished', left: 'to breed' }, o);   // every mating, and every sow found in heat today
/* the doses in the cooler: the batch number on the label, the boar by the last four digits of his ear tag, doses left, days until the use-by date */
const DOSES = [{ id: 'JY001', boar: '2051', breed: 'Duroc', left: 14, use: 3 }, { id: 'JY002', boar: '2063', breed: 'Landrace', left: 16, use: 2 }, { id: 'JY003', boar: '2047', breed: 'Duroc', left: 9, use: 1 }, { id: 'JY004', boar: '2038', breed: 'Landrace', left: 4, use: -1 }];
function mkService1() {
  const fixed = { A01: '4812', A02: '4835', A03: '4851', A04: '4790', A05: '4866', A06: '4803', B01: '4877', B02: '4829', B03: '4840', B04: '4858', C04: '4884' };
  const m2 = { A01: '08:20', A04: '08:31', A07: '06:55', A10: '09:02', A13: '09:10', B02: '08:44', B05: '07:05', B08: '08:50', B12: '09:15', C03: '09:20', C07: '09:26', C11: '05:10', D03: '09:31', D06: '09:40' };
  const m3 = { C13: '09:45', D08: '06:50' }, plan3 = { A13: 1, B08: 1 };                     // a third mating is planned for a few
  const later = { A06: 2, A11: 2, B14: 3, C09: 2, C14: 3, D02: 2, D05: 2 };
  const stalls = []; ['A', 'B', 'C'].forEach((r) => { for (let i = 1; i <= 15; i++) stalls.push(r + pad(i)); }); for (let i = 1; i <= 9; i++) stalls.push('D' + pad(i));
  const spare = mkTags(stalls.length, 4700, 37, 11, fixed); const pigs = {}, walk = {};
  const dose = ['JY001', 'JY002', 'JY001', 'JY003', ''];   // the dose planned for a sow; some have none
  stalls.forEach((s, i) => { const p = { tag: '10' + (fixed[s] || spare[i]), batch: '48', parity: (i * 7) % 6 + 1 };
    if (m2[s]) { p.prod = { k: 'm2', at: m2[s], plan: plan3[s] ? 3 : 2 }; p.facts = 'Bred 1 d'; p.was = i % 3 ? 'JY001' : 'JY002'; }
    else if (m3[s]) { p.prod = { k: 'm3', at: m3[s], plan: 3 }; p.facts = 'Bred 2 d'; p.was = 'JY001'; }
    else { const d = later[s]; p.prod = { k: 'heat', in: d || 0 }; p.facts = 'Weaned ' + (d ? 5 - d : 5) + ' d'; p.plan = dose[(i + 4) % 5]; }
    p.fact = p.facts; pigs[s] = p; });
  pigs.A02.plan = 'JY001'; pigs.A03.plan = 'JY001'; pigs.A03.kin = ['2063']; pigs.A03.last = 'Signs yesterday';
  (walk.A05 = walk.A05 || []).push({ id: 'w1', k: 'watch', title: 'Lame · day 3', desc: 'Left hind · no treatment' });
  (walk.B09 = walk.B09 || []).push({ id: 'f1', k: 'fault', title: 'Drinker not working', desc: 'Reported yesterday · Lena' });
  (walk.B02 = walk.B02 || []).push({ id: 'n1', k: 'note', title: 'Ear tag torn. Check it holds.', pig: 1, desc: 'Marta · Mon', ini: 'M' }, { id: 'w4', k: 'watch', title: 'Off feed · day 1', desc: 'Left half her feed yesterday' });
  return { id: 's1', name: 'Service 1', time: '07:10', near: 'Corridor', far: 'Service 2',
    lanes: [['A', [['gest', 15]]], ['B', [['gest', 15]]], ['C', [['gest', 15]]], ['D', [['gest', 9]]]],
    tasks: [HEATT({ batch: '48', day: 'Day 5 of 7', exp: 9 }), BREED({ batch: '48' })],
    doses: DOSES, stage: 'In service',
    feed: [step1('48', 'bred 1–2 d', 3.6, 2.4, Object.keys(m2).concat(Object.keys(m3)), { A10: { pct: 15, why: 'Thin at weaning', days: 5 }, C07: { pct: -15, why: 'Body score 4', days: 7 } })], ration: 1.8, to: ['Service 2', 'Gestation 1', 'Hospital pen'],
    reqs: [{ id: 'bf', act: 'backfat', name: 'Backfat sample', batch: '48', desc: 'target 16–19 mm', n: 5 }], asks: [{ id: 'a1', who: 'Marta', ini: 'M', when: '06:40', text: 'Count the spare drinker nipples in the cupboard by the door.' }],
    pigs, walk };
}
function mkService2() {
  const stalls = []; ['A', 'B'].forEach((r) => { for (let i = 1; i <= 14; i++) if (r + pad(i) !== 'A09') stalls.push(r + pad(i)); });
  const spare = mkTags(stalls.length, 4500, 53, 7, {}); const pigs = {}, walk = {};
  stalls.forEach((s, i) => { const b46 = s[0] === 'A' || +s.slice(1) <= 3; const p = { tag: '10' + spare[i], batch: b46 ? '46' : '45', parity: (i * 5) % 6 + 1 };
    if (b46) { p.bred = 20; p.prod = { k: 'ret' }; } else { p.bred = 28; p.prod = { k: 'preg' }; }
    pigs[s] = p; });
  pigs.B12.bred = 26; pigs.B12.prod.in = 2; pigs.B13.bred = 30; pigs.B13.prod.late = 2; pigs.A07.tag = '104702';
  pigs.B14.bred = 41; pigs.B14.batch = '44'; pigs.B14.prod = { k: 'none', w: 'Pregnant 41 d' };
  Object.values(pigs).forEach((p) => { p.facts = (p.prod.k === 'none' ? 'Pregnant ' : 'Bred ') + p.bred + ' d'; p.fact = p.facts; });
  walk.A07 = [{ id: 'd1', k: 'dose', title: 'Amoxicillin 10 mL', desc: 'Dose 2 of 3 · injection' }, { id: 'w2', k: 'watch', title: 'Lame · day 2', desc: 'Right front · on treatment' }];
  walk.B06 = [{ id: 'w3', k: 'watch', title: 'Thin · day 6', desc: 'Feed +15% · 5 days left' }];
  walk.B11 = [{ id: 'f2', k: 'fault', title: 'Feeder blocked', desc: 'Reported 08:10 · Tom' }];
  walk.A12 = [{ id: 'd2', k: 'dose', title: 'Meloxicam 5 mL', desc: 'Dose 1 of 2 · injection' }];
  return { id: 's2', name: 'Service 2', time: '09:05', near: 'Service 1', far: 'Gestation 1',
    lanes: [['A', [['gest', 14]]], ['B', [['gest', 14]]]],
    tasks: [RETT({ batch: '46', day: 'Day 3 of 7' }), PREGT({ batch: '45', day: 'Day 1 of 3' })],
    doses: DOSES, stage: 'In gestation', ration: 1.2, to: ['Gestation 1', 'Service 1', 'Hospital pen'], reqs: [], asks: [], pigs, walk };
}
/* the console's own rooms, with pigs in them. A group pen's pigs are pen#tag; a pen without tags is one entry with a head count (n) */
const tagAt = (i, base) => '10' + String(1000 + ((i * 7919 + base) % 9000));
function fill(codes, base, f) { const out = {}; codes.forEach((s, i) => { const p = f(s, i); if (p) out[s] = Object.assign({ tag: tagAt(i, base), parity: (i * 7) % 6 + 1 }, p); }); return out; }
const seq = (l, a, b) => Array.from({ length: b - a + 1 }, (_, i) => l + pad(a + i));
const VAC = (o) => Object.assign({ id: 'vac', name: 'Vaccination', ic: 'Syringe', kinds: ['once'], ask: 'Finish vaccination?', said: 'Vaccination finished', todo: 'Vaccination due', did: 'Vaccinated', rec: 'Record vaccination', left: 'to vaccinate', oth: 'to vaccinate', open: 'not vaccinated' }, o);
const RETT = (o) => Object.assign({ id: 'ret', name: 'Return check', short: 'Return', oth: 'return checks', ic: 'Return', kinds: ['ret'], ask: 'Finish return check?', said: 'Return check finished', next: 'in 1 d', none: 'returned' }, o);
const PREGT = (o) => Object.assign({ id: 'preg', name: 'Pregnancy check', short: 'Pregnancy', oth: 'preg checks', ic: 'Preg', kinds: ['preg'], ask: 'Finish pregnancy check?', said: 'Pregnancy check finished' }, o);
const preg = (d, b) => ({ batch: b, bred: d, prod: { k: 'none', w: 'Pregnant ' + d + ' d' }, facts: 'Pregnant ' + d + ' d', fact: 'Pregnant ' + d + ' d' });
function mkGestation1() {                            // console: Gestation 1, four lanes of 50 stalls and a lane of six boar pens
  const all = ['A', 'B', 'C', 'D'].flatMap((l) => seq(l, 1, 50)), boars = ['2051', '2063', '2047', '2038', '', '2072'];   // a boar has an ear tag like every pig, and no name
  const pigs = fill(all, 3, (s, i) => { if (s === 'C14' || s === 'D33') return null;
    if (i < 34) return { batch: '47', bred: 21, prod: { k: 'ret' }, facts: 'Bred 21 d', fact: 'Bred 21 d' };
    if (i < 66) return { batch: '45', bred: 28, prod: i === 40 || i === 51 ? { k: 'preg', late: 2 } : { k: 'preg' }, facts: 'Bred 28 d', fact: 'Bred 28 d' };
    if (i < 100) return preg(42, '43'); if (i < 130) return preg(56, '41');
    if (i < 168) return Object.assign(preg(85, '38'), { prod: { k: 'once', t: 'vac' } }); return preg(99, '36'); });
  Object.assign(pigs, fill(seq('E', 1, 6), 4001, (s, i) => boars[i] ? { tag: '10' + boars[i], boar: 1, parity: 0, prod: { k: 'none', w: i === 1 ? 'Collected today' : 'Collected ' + (i + 2) + ' d ago' }, facts: 'Boar', fact: i === 1 ? 'Collected today' : 'Collected ' + (i + 2) + ' d ago' } : null));
  const walk = {}; ['B20', 'B31'].forEach((s, i) => { walk[s] = [{ id: 'w5', k: 'watch', title: 'Thin · day ' + (i + 1), desc: 'Body score 2 · feed +15%' }]; });   // one pig's own feed is watched; it is no step of the curve
  const feed = [step1('41', 'pregnant 56 d', 2.4, 2.6, seq('C', 1, 30), { C05: { pct: 15, why: 'Body score 2', days: 9 }, C18: { pct: -15, why: 'Body score 4', days: 4 } }), step1('38', 'pregnant 85 d', 2.6, 3.0, seq('C', 31, 50).concat(seq('D', 1, 18)), { D02: { pct: 15, why: 'Body score 2', days: 12 } })];
  walk.A12 = [{ id: 'w1', k: 'watch', title: 'Lame · day 2', desc: 'Right front · no treatment' }]; walk.C09 = [{ id: 'w2', k: 'watch', title: 'Off feed · day 1', desc: 'Left all her feed this morning' }]; walk.D41 = [{ id: 'w3', k: 'watch', title: 'Off feed · day 2', desc: 'Left half her feed yesterday' }];
  walk.A27 = [{ id: 'd1', k: 'dose', title: 'Amoxicillin 10 mL', desc: 'Dose 1 of 3 · injection' }]; walk.C22 = (walk.C22 || []).concat({ id: 'f1', k: 'fault', title: 'Drinker not working', desc: 'Reported yesterday · Lena' }); walk.E03 = [{ id: 'n1', k: 'note', title: 'Trim his feet this week.', pig: 1, desc: 'Marta · Mon', ini: 'M' }];
  return shape({ id: 'g1', name: 'Gestation 1', time: '08:20', near: 'Corridor', far: 'Yard', lanes: ['A', 'B', 'C', 'D'].map((l) => [l, [['gest', 50]]]).concat([['E', [['boar', 6]]]]),
    tasks: [RETT({ batch: '47', day: 'Day 1 of 7' }), PREGT({ batch: '45', day: 'Day 1 of 3' }), VAC({ batch: '38', day: 'E. coli · 2 mL' })], doses: DOSES, stage: 'In gestation', feed, ration: 1.2, to: ['Gestation 2', 'Farrowing 1', 'Hospital pen'], reqs: [{ id: 'bf', act: 'backfat', name: 'Backfat sample', batch: '41', desc: 'target 16–19 mm', n: 5 }], asks: [], pigs, walk });
}
function group(pigs, code, n, base, f) { const tags = Array.from({ length: n }, (_, i) => tagAt(i + base * 17, base * 131)).sort((a, b) => last4(a) - last4(b)); tags.forEach((t, i) => { pigs[code + '#' + last4(t)] = Object.assign({ tag: t, parity: (i * 5 + base) % 6 + 1 }, f(i)); }); }
const inPen = (R, code) => R.in[code] || (R.pigs[code] ? [code] : []);      // the pigs of a pen
function index(R) { R.in = {}; Object.keys(R.pigs).forEach((k) => { if (k.includes('#')) (R.in[penOf(k)] = R.in[penOf(k)] || []).push(k); }); return R; }
function mkBarn() {                                  // console: the group gestation barn, two lanes of ten group pens and 24 stalls across the far end
  const pigs = {}; seq('A', 1, 10).concat(seq('B', 1, 10)).forEach((s, i) => group(pigs, s, i === 12 ? 11 : 14, i + 1, () => i < 4 ? { batch: '44', bred: 30, prod: { k: 'preg' }, facts: 'Bred 30 d', fact: 'Bred 30 d' } : preg(i < 10 ? 58 : 79, i < 10 ? '42' : '39')));
  Object.assign(pigs, fill(seq('C', 1, 24), 77, (s, i) => i === 8 || i === 20 ? null : { batch: '46', bred: 20, prod: { k: 'ret' }, facts: 'Bred 20 d', fact: 'Bred 20 d' }));
  const R = index({ pigs }), walk = {}, feed = [step1('39', 'pregnant 79 d', 2.4, 2.7, seq('B', 1, 10), { [R.in.B05[3]]: { pct: 15, why: 'Body score 2', days: 4 } })];
  walk[R.in.A07[4]] = [{ id: 'w1', k: 'watch', title: 'Lame · day 2', desc: 'Left hind · on treatment' }]; walk[R.in.A07[9]] = [{ id: 'd1', k: 'dose', title: 'Meloxicam 5 mL', desc: 'Dose 2 of 2 · injection' }]; walk[R.in.A02[2]] = [{ id: 'w2', k: 'watch', title: 'Thin · day 6', desc: 'Pushed off the feed' }];
  walk.B03 = [{ id: 'f1', k: 'fault', title: 'Feeder blocked', desc: 'Reported 06:50 · Tom' }]; walk.C05 = [{ id: 'w3', k: 'watch', title: 'Off feed · day 1', desc: 'Left half her feed yesterday' }];
  return shape({ id: 'gb', name: 'Gestation barn', time: '09:30', near: 'Corridor', far: 'Yard', lanes: [['A', [['group14', 10]]], ['B', [['group14', 10]]]], ends: [['C', 'far', [['gest', 24]]]],
    tasks: [PREGT({ batch: '44', day: 'Day 2 of 3' }), RETT({ batch: '46', day: 'Day 2 of 7' })], doses: DOSES, stage: 'In gestation', feed, ration: 1.2, to: ['Gestation 1', 'Farrowing 1', 'Hospital pen'], reqs: [], asks: [], pigs, walk, in: R.in });
}
function mkMixed() {                                 // one room with everything in one lane: pens with stalls inside, then stalls; stalls, then group pens
  const pigs = {}; seq('A', 1, 3).forEach((s, i) => { group(pigs, s, 10, i + 31, () => i < 2 ? { batch: '46', bred: 20, prod: { k: 'ret' }, facts: 'Bred 20 d', fact: 'Bred 20 d' } : preg(48, '42')); });
  Object.assign(pigs, fill(seq('A', 4, 15), 211, (s, i) => i === 7 ? null : preg(62, '41')), fill(seq('B', 1, 18), 515, (s, i) => ({ batch: '49', plan: i % 4 ? 'JY001' : 'JY002', prod: { k: 'heat', in: i % 7 === 5 ? 2 : 0 }, facts: 'Weaned 4 d', fact: 'Weaned 4 d' })));
  seq('B', 19, 22).forEach((s, i) => group(pigs, s, 6, i + 41, () => preg(70, '40'))); const R = index({ pigs });
  seq('A', 1, 3).forEach((s) => R.in[s].forEach((k, i) => { if (i !== 3 && i !== 7) pigs[k].slot = [3, 8, 1, 0, 6, 10, 2, 0, 5, 9][i]; }));
  const walk = { B04: [{ id: 'w1', k: 'watch', title: 'Lame · day 1', desc: 'Left front · no treatment' }], A02: [{ id: 'f1', k: 'fault', title: 'Gate does not close', desc: 'Stall 4 · reported yesterday', at: 4 }] };
  return shape({ id: 'g3', name: 'Gestation 3', time: '07:25', near: 'Corridor', far: 'Gestation 2', lanes: [['A', [['fstalls', 3], ['gest', 12]]], ['B', [['gest', 18], ['group', 4]]]],
    tasks: [HEATT({ batch: '49', day: 'Day 4 of 7', exp: 3 }), BREED({ batch: '49' }), RETT({ batch: '46', day: 'Day 2 of 7' })], doses: DOSES, stage: 'In gestation', feed: [step1('40', 'pregnant 70 d', 2.4, 2.6, seq('B', 19, 22))], ration: 1.2, to: ['Gestation 1', 'Farrowing 1', 'Hospital pen'], reqs: [], asks: [], pigs, walk, in: R.in });
}
function mkFarrowing() {                             // console: Farrowing Room 1, two lanes of 26 crates
  const ages = [3, 3, 3, 4, 3, 3, 2, 3, 3, 4, 3, 5, 3, 3, 3, 2, 3, 1, 3, 3, 4, 3, 3, 2, 3, 5];   // a batch farrows over a few days: each litter has its own age, and with it its own jobs
  const born = [12, 14, 13, 11, 15, 12, 10, 13, 14, 12, 16, 13, 11]; const now = { 2: [8, '05:40'], 9: [3, '07:05'], 17: [12, '04:10'] };
  const pigs = fill(seq('A', 1, 26).concat(seq('B', 1, 26)), 901, (s, i) => { if (s === 'A25' || s === 'A26') return null;
    if (i < 26) return now[i] ? { batch: '37', prod: { k: 'far', born: now[i][0], at: now[i][1] }, facts: 'Day 115', fact: 'Farrowing' } : { batch: '37', prod: { k: 'far', in: i % 4 }, facts: 'Day ' + (115 - i % 4), fact: i % 4 ? 'Due in ' + i % 4 + ' d' : 'Due today' };
    const n = born[i % 13], d = ages[i - 26], early = d < 2; return { batch: '36', age: d, did: d > 4 ? ['Iron', 'Dock tail'] : [], prod: Object.assign({ k: 'once', t: 'proc' }, early ? { in: 2 - d } : {}), litn: n, facts: 'Farrowed ' + d + ' d', fact: 'Farrowed ' + d + ' d' }; });
  const walk = {}, feed = [step1('36', 'farrowed 3 d', 3.5, 4.5, seq('B', 1, 26), { B04: { hold: 3.5, why: 'Left feed yesterday', days: 1 }, B11: { pct: -20, why: 'Left feed 2 days running', days: 2 } })];
  walk.A07 = [{ id: 'f1', k: 'fault', title: 'Heat lamp out', desc: 'Reported 06:10 · Lena' }]; walk.B09 = [{ id: 'd1', k: 'dose', title: 'Oxytocin 2 mL', desc: 'Dose 2 of 2 · injection' }]; walk.B15 = [{ id: 'w1', k: 'watch', title: 'Scours · day 1', desc: '4 piglets', lit: 1 }]; walk.B20 = [{ id: 'w2', k: 'watch', title: 'Off feed · day 1', desc: 'Left half her feed yesterday' }];
  return shape({ id: 'f1', name: 'Farrowing 1', time: '07:40', near: 'Corridor', far: 'Wash room', lanes: [['A', [['crate', 26]]], ['B', [['crate', 26]]]],
    tasks: [{ id: 'far', batch: '37', name: 'Farrowing', unit: 'sow', day: 'Day 115', ic: 'Pig', kinds: ['far'], ask: 'Finish farrowing round?', said: 'Farrowing round finished' }, VAC({ id: 'proc', batch: '36', name: 'Piglet processing', unit: 'litter', short: 'Processing', oth: 'to process', day: 'Days 1 to 5', ic: 'Snip', ask: 'Finish processing?', said: 'Processing finished', todo: 'Processing due', did: 'Processed', rec: 'Record processing', left: 'litters to do', open: 'litters not processed' })],
    doses: DOSES, stage: 'In farrowing', feed, ration: 1.75, to: ['Service 1', 'Hospital pen'], reqs: [], asks: [{ id: 'a1', who: 'Marta', ini: 'M', when: '06:40', text: 'Keep five empty crates ready for batch 38.' }], pigs, walk });
}
function mkNursery() {                               // console: Nursery 1, two lanes of 26 pens, ten pigs a pen, no ear tags
  const pigs = fill(seq('A', 1, 26).concat(seq('B', 1, 26)), 5, (s, i) => i === 51 ? null : { tag: '', parity: 0, n: i % 9 === 4 ? 9 : 10, batch: '35', prod: i < 36 ? { k: 'once', t: 'vac' } : { k: 'none', w: 'Weaned 12 d' }, facts: 'Weaned ' + (i < 36 ? 21 : 12) + ' d', fact: 'Weaned ' + (i < 36 ? 21 : 12) + ' d' });
  const walk = {}, feed = [step1('35', 'weaned 12 d', 0, 0, seq('B', 11, 25), { B16: { stay: 'diet 1', why: 'Scours', days: 2 } }, { diet: 'diet 2', was: 'diet 1' })];
  walk.A08 = [{ id: 'w1', k: 'watch', title: 'Coughing · day 2', desc: '3 of 10 pigs' }]; walk.A09 = [{ id: 'w2', k: 'watch', title: 'Coughing · day 1', desc: '1 of 10 pigs' }]; walk.B06 = [{ id: 'f1', k: 'fault', title: 'Drinker leaking', desc: 'Reported yesterday · Tom' }]; walk.B19 = [{ id: 'd1', k: 'dose', title: 'Amoxicillin in water', desc: 'Day 2 of 5 · whole pen' }];
  return shape({ id: 'n1', name: 'Nursery 1', time: '10:10', near: 'Corridor', far: 'Nursery 2', lanes: [['A', [['nurs', 26]]], ['B', [['nurs', 26]]]],
    tasks: [VAC({ batch: '35', day: 'Circovirus · 1 mL', left: 'pens to do', open: 'pens not vaccinated' })], doses: DOSES, stage: 'In nursery', feed, to: ['Nursery 2', 'Hospital pen'], reqs: [], asks: [], pigs, walk });
}
function mkQuarantine() {                            // console: Quarantine 1, one lane of six group pens: gilts, all with tags
  const pigs = {}; seq('A', 1, 6).forEach((s, i) => group(pigs, s, 8, i + 61, (k) => i < 4 ? { batch: 'G7', parity: 0, heats: [1, 0, 2, 1, 0, 0, 2, 0][k], prod: { k: 'heat', in: k === 5 ? 3 : 0 }, facts: '205 d old', fact: ['No heat yet', '1 heat seen', '2 heats seen'][[1, 0, 2, 1, 0, 0, 2, 0][k]] } : { batch: 'G8', parity: 0, prod: { k: 'once', t: 'vac' }, facts: '170 d old', fact: '170 d old' })); const R = index({ pigs });
  return shape({ id: 'q1', name: 'Quarantine 1', time: '10:40', near: 'Yard', far: 'Loading', lanes: [['A', [['group', 6]]]], tasks: [HEATT({ batch: 'G7', day: 'Gilts · 205 d' }), BREED({ batch: 'G7' }), VAC({ batch: 'G8', day: 'Parvo · 2 mL' })], doses: DOSES, stage: 'In the gilt pool', ration: 1.2, to: ['Service 1', 'Hospital pen'], reqs: [], asks: [], pigs,
    walk: { [R.in.A03[1]]: [{ id: 'w1', k: 'watch', title: 'Lame · day 1', desc: 'Left hind · no treatment' }], A05: [{ id: 'n1', k: 'note', title: 'Count them before they move on Friday.', desc: 'Marta · today', ini: 'M' }] }, in: R.in });
}
function mkSick() {                                  // console: Sick room, two lanes of two sick pens and a large one across the far end. No production task here
  const pigs = {}, walk = {}, M = [['Amoxicillin 10 mL', 'dose'], ['Lame · day 3', 'watch'], ['Meloxicam 5 mL', 'dose'], ['Thin · day 5', 'watch']]; let j = 0;
  [['A01', 2], ['A02', 1], ['B01', 2], ['B02', 0], ['C01', 9]].forEach(([s, n], i) => { group(pigs, s, n, i + 81, (k) => ({ batch: '', parity: 0, prod: { k: 'none', w: 'From Gestation ' + (k % 2 + 1) }, facts: 'From Gestation ' + (k % 2 + 1), fact: 'Here ' + (k + 2) + ' d' })); }); const R = index({ pigs });
  ['A01', 'A02', 'B01', 'C01'].forEach((s) => R.in[s].forEach((k, i) => { if (s === 'C01' && i > 4) return; const [t, kk] = M[j++ % 4]; walk[k] = [{ id: 'x1', k: kk, title: t, desc: kk === 'dose' ? 'Dose ' + (i % 3 + 1) + ' of 3 · injection' : 'Moved here for rest' }]; }));
  return shape({ id: 'sk', name: 'Sick room', time: '11:00', near: 'Corridor', far: 'Yard', lanes: [['A', [['sick', 2]]], ['B', [['sick', 2]]]], ends: [['C', 'far', [['sicklg', 1]]]], tasks: [], doses: DOSES, stage: 'In treatment', ration: 1.2, to: ['Service 1', 'Gestation 1'], reqs: [], asks: [], pigs, walk, in: R.in });
}
const ROOMS = { s1: shape(index(mkService1())), s2: shape(index(mkService2())), g1: mkGestation1(), gb: mkBarn(), g3: mkMixed(), f1: mkFarrowing(), n1: mkNursery(), q1: mkQuarantine(), sk: mkSick() };
Object.values(ROOMS).forEach((R) => { if (!R.in) index(R); R.feed = R.feed || []; R.fed = {}; R.feed.forEach((c) => { c.at = c.at.filter((s) => R.pigs[s] || R.in[s]); c.at.forEach((s) => { R.fed[s] = c; }); }); });   // fed = the feed change a pen is on today
/* a heat check says on every pen when heat is expected there. `exp` of the task is how many are expected today; prod.in stays what the plan gave. prod.due = days from today */
Object.values(ROOMS).forEach((R) => { const t = R.tasks.find((x) => x.id === 'heat'); if (!t || !t.exp) return;
  const ps = Object.values(R.pigs).filter((p) => p.prod.k === 'heat'), free = ps.filter((p) => !p.prod.in), every = free.length / t.exp;
  ps.forEach((p) => { p.prod.due = p.prod.in || 1; }); for (let i = 0; i < t.exp; i++) free[Math.floor((i + .5) * every)].prod.due = 0; });
const heatDue = (p) => p.prod.due === undefined ? '' : p.prod.due === 0 ? 'Heat due today' : p.prod.due === 1 ? 'Heat due tomorrow' : 'Heat due in ' + p.prod.due + ' d';
const holds = (R, code) => R.pens[code] ? R.pens[code].t.h : 'one';
const laneOf = (s) => penOf(s)[0];

/* ---------- pure logic (no DOM) ---------- */
const rget = (st, s) => st.rec[s] || {};
const now = (x) => x.c === 'due' || x.c === 'late';                      // there is something to do here now
const BYEX = ['heat', 'ret'];                                            // checks by exception: only what is seen is recorded, the rest counts as nothing seen
const GILT_AT = 3;                                                       // a gilt is bred at her third heat
const giltWaits = (p) => p && p.heats !== undefined && p.heats + 1 < GILT_AT;
const isHeat = (p) => !!p && p.prod.k === 'heat', isMate = (p) => !!p && ['m1', 'm2', 'm3'].includes(p.prod.k);
const inHeat = (st, s) => (rget(st, s).heat || {}).a === 'in';
const litter = (p) => !!p && !!p.litn;                                    // a litter of its own: what is due for the piglets stays due when the sow is gone
const goneJob = (st, s) => (st.added[s] || []).find((j) => j.gone), goneOf = (st, s) => (goneJob(st, s) || {}).gone || '';      // dead, or moved out today: no task and no walk job waits for her any more
const lostJob = (st, s) => (st.added[s] || []).find((j) => j.lost), lostOf = (st, s) => (lostJob(st, s) || {}).lost || ((rget(st, s).ret || {}).a === 'returned' ? 'Returned to heat' : '');   // she is not pregnant after all: that answers a return check, a pregnancy check and a farrowing
const sumOf = (st, s, k) => (st.added[s] || []).reduce((n, j) => n + (j[k] || 0), 0);
const pigN = (R, st, k) => { const p = R.pigs[k]; return !p || (st && goneOf(st, k)) ? 0 : p.n ? p.n - (st ? sumOf(st, k, 'less') : 0) : 1; };   // how many pigs one entry stands for: who died or moved out today is not counted
const headOf = (R, code, st) => inPen(R, code).reduce((n, k) => n + pigN(R, st, k), 0);       // how many pigs are in a pen
const litOf = (R, st, s) => { const p = R.pigs[s], f = p && farOf(R, st, s), n = f ? +f.born : (p && p.litn) || 0; return Math.max(0, n - sumOf(st, s, 'pl')); };   // her piglets, those who died today taken off
function inTask(R, st, s, t) { const p = R.pigs[s]; if (!p || !t || (goneOf(st, s) && !litter(p)) || (p.prod.k === 'once' && !litter(p) && lostOf(st, s)) || (litter(p) && !litOf(R, st, s) && !rget(st, s).once)) return false; return t.id === 'breed' ? isMate(p) || (isHeat(p) && inHeat(st, s) && !giltWaits(p)) : t.kinds.includes(p.prod.k); }   // a sow found in heat stays in the heat check, answered, and is in Breeding as well
const tasksIn = (R, st) => R.tasks.filter((t) => t.id !== 'breed' || (st.view === 'prod' && st.task === 'breed') || Object.keys(R.pigs).some((s) => inTask(R, st, s, t)));   // Breeding shows once there is someone to breed
const taskById = (R, id) => R.tasks.find((t) => t.id === id) || null;
function taskOf(R, st, s) { const ts = R.tasks.filter((t) => inTask(R, st, s, t)); return ts.find((t) => t.id === 'breed') || ts[0] || null; }   // the task a pig is in when none is in hand
const curTask = (R, st) => taskById(R, st.task) || R.tasks[0] || null;
const farOf = (R, st, s) => { const p = R.pigs[s], r = rget(st, s).far; return r || (p && p.prod.born !== undefined ? { t: p.prod.at, born: p.prod.born } : null); };   // a farrowing under way: since when, and how many so far

function breedOf(R, st, s) {                         // where a sow stands in her matings: { n: the one in hand, plan, last: the one recorded today or 0, due: minutes past its time or null, from: the time of the mating before }
  const p = R.pigs[s], r = rget(st, s), b = isMate(p) ? +p.prod.k[1] : 1, last = r['m' + (b + 1)] ? b + 1 : r['m' + b] ? b : 0, plan = Math.max(p.prod.plan || 2, b, r.extra || 0);
  if (last && r.extra !== last + 1) return { n: last, plan, last, over: last >= plan };
  const n = last ? last + 1 : b; return { n, plan, last: 0, from: b > 1 ? p.prod.at : '', by: n === b && p.prod.at ? st.clock - T(p.prod.at) : null };
}
function breedState(R, st, s) { const b = breedOf(R, st, s), o = { job: 'mate', n: b.n, plan: b.plan };
  if (b.last) return Object.assign(o, { job: 'mated', c: 'done', w: b.over ? 'Bred · ' + b.n + (b.n === 1 ? ' mating' : ' matings') : 'Mating ' + b.n + ' done', over: b.over });
  if (b.by === null) return Object.assign(o, { c: 'due', w: b.n === 1 ? 'Ready to breed' : 'Mating ' + b.n + ' due now' });
  if (b.by < 0) return Object.assign(o, { later: 1, c: 'wait', w: 'Mating ' + b.n + ' at ' + b.from, at: b.from });
  return b.by <= C.DUE_GRACE_MIN ? Object.assign(o, { c: 'due', w: 'Mating ' + b.n + ' due now' }) : Object.assign(o, { c: 'late', w: 'Mating ' + b.n + ' late ' + Math.round(b.by / 60) + ' h' });
}
function penState(R, st, s, t) {                     // a group pen in one line: how many of its pigs still need the task; with none left, what they share
  const ks = R.in[s], mine = t ? ks.filter((k) => inTask(R, st, k, t)) : [], xs = (mine.length ? mine : ks).map((k) => prodState(R, st, k, mine.length ? t : null)), left = xs.filter(now), did = mine.filter((k) => answered(st, k, t)).length;
  if (t && mine.length && BYEX.includes(t.id)) { const f = foundIn(st, ks.filter((k) => wasIn(R, st, k, t)), t); return { job: t.id, c: f.hit ? (t.id === 'ret' ? 'no' : 'done') : f.signs ? 'wait' : left.length ? 'due' : 'seen', w: f.hit ? f.hit + ' ' + t.none : f.signs ? f.signs + ' with signs' : left.length ? left.length + ' in this check' : 'No heat seen', ic: t.ic, left: left.length, hit: f.hit }; }   // a check by exception says what was found, never how many were looked at
  if (left.length) return { job: left[0].job, c: left.some((x) => x.c === 'late') ? 'late' : 'due', w: left.length + ' ' + ((t && t.left) || 'to check'), ic: t && t.ic, did, left: left.length };
  const no = xs.filter((x) => x.c === 'no'), w = same(xs.map((x) => x.w));
  return no.length ? { job: 'pen', c: 'no', w: [...new Set(no.map((x) => x.w))].map((w2) => no.filter((x) => x.w === w2).length + ' ' + w2.toLowerCase()).join(' · '), did } : { job: 'pen', c: w ? xs[0].c : did ? 'done' : 'fact', w: w || (did ? 'All done' : ''), did };
}
const wasIn = (R, st, s, t) => inTask(R, st, s, t) || (!!R.pigs[s] && !!goneOf(st, s) && !!(rget(st, s)[t.id] || {}).a);      // answered in this task, and then moved out or dead: she is not due any more, but what was found about her stays
const foundIn = (st, ks, t) => { const a = (v) => ks.filter((k) => v.includes((rget(st, k)[t.id] || {}).a)); return { hit: a(['in', 'returned']).length, signs: a(['signs']).length, hits: a(['in', 'returned']), signed: a(['signs']) }; };   // what a check by exception has found among these pigs
function prodState(R, st, s, t) {                    // what this pig needs in a task, and when: { job, n, c, w }. Without a task, in the one she is in
  if (R.in[s]) return penState(R, st, s, t === undefined ? (R.in[s].map((k) => taskOf(R, st, k)).find(Boolean) || null) : t);
  const p = R.pigs[s]; if (!p) return { job: 'empty', c: 'empty', w: 'Empty' }; if (goneOf(st, s) && !litter(p)) return { job: 'none', c: 'fact', w: walkWords(R, st, s) };        // c: due = do now · late · wait = later, and says when · seen = checked, nothing seen · done = a good result · no = a result that is a no · fact
  if (!t || !inTask(R, st, s, t)) t = taskOf(R, st, s);
  const r = rget(st, s), k = p.prod.k, nx = t && t.next;
  if (t && t.id === 'breed') return breedState(R, st, s);
  if (k !== 'heat' && !isMate(p) && lostOf(st, s)) return { job: k, c: ['ret', 'preg', 'far'].includes(k) ? 'no' : 'fact', w: lostOf(st, s) };
  if (k === 'heat') {
    if (r.heat && r.heat.a === 'in') return { job: 'heat', c: 'done', w: 'In heat' };
    if (r.heat && r.heat.a === 'signs') return { job: 'heat', c: 'wait', w: 'Signs · next ' + nx };
    if (r.heat && r.heat.a === 'no') return { job: 'heat', c: 'seen', w: 'No heat seen' };
    return { job: 'heat', c: 'due', w: 'Heat check due', forecast: heatDue(p) };   // when heat is expected never blocks the check
  }
  if (k === 'ret') {
    if (r.ret && r.ret.a === 'signs') return { job: 'ret', c: 'wait', w: 'Signs · next ' + nx.replace('in ', '') };
    if (r.ret && r.ret.a === 'no') return { job: 'ret', c: 'seen', w: 'No heat seen' };
    return { job: 'ret', c: 'due', w: 'Return check due' };
  }
  if (k === 'preg') {
    if (r.preg && r.preg.a === 'yes') return { job: 'preg', c: 'done', w: 'Pregnant ' + p.bred + ' d' };
    if (r.preg && r.preg.a === 'no') return { job: 'preg', c: 'no', w: 'Not pregnant' };
    if (r.preg && r.preg.a === 'recheck') return { job: 'preg', c: 'wait', w: 'Recheck in ' + r.preg.days + ' d' };
    if (p.prod.in) return { job: 'preg', later: 1, c: 'wait', w: 'Preg check in ' + p.prod.in + ' d' };
    if (p.prod.late) return { job: 'preg', c: 'late', w: 'Preg check late' };
    return { job: 'preg', c: 'due', w: 'Preg check due' };
  }
  if (k === 'once' && !t) return { job: 'none', c: 'fact', w: walkWords(R, st, s) };
  if (k === 'once' && litter(p)) { const P = procOf(R, st, s); return r.once ? (P.left.length || P.few ? { job: 'once', c: 'wait', w: P.left.length ? P.left.join(', ') + ' left' : plural(P.few, 'piglet') + ' left' } : { job: 'once', c: 'done', w: t.did }) : p.prod.in ? { job: 'once', later: 1, c: 'wait', w: P.next + ' tomorrow' } : { job: 'once', c: P.late.length ? 'late' : 'due', w: P.late.length ? P.late.join(', ') + ' late' : t.todo, ic: t.ic }; }
  if (k === 'once') return r.once ? { job: 'once', c: 'done', w: t.did } : { job: 'once', c: 'due', w: t.todo, ic: t.ic };   // a job done once to a pig or a whole pen
  if (k === 'far') { const f = farOf(R, st, s);
    if (f) return f.end ? { job: 'far', c: 'done', w: 'Farrowed today' } : { job: 'far', on: 1, c: 'due', w: 'Farrowing now' };
    return p.prod.in ? { job: 'far', later: 1, c: 'wait', w: 'Due in ' + p.prod.in + ' d' } : { job: 'far', c: 'due', w: 'Due today' }; }
  return { job: 'none', c: 'fact', w: p.prod.w || '' };
}
function walkWords(R, st, s) {                       // the walk shows where she is in production, as a fact
  if (R.in[s]) { const l = R.in[s].filter((k) => !goneOf(st, k)).map((k) => walkWords(R, st, k)), m = l.map((w) => /^(.*?)(\d+) d$/.exec(w)), n = m.every(Boolean) && m.map((x) => +x[2]); if (!l.length) return ''; if (same(l)) return l[0]; if (n && same(m.map((x) => x[1]))) return m[0][1] + Math.min(...n) + '–' + Math.max(...n) + ' d'; return l.slice().sort((a, b) => l.filter((x) => x === b).length - l.filter((x) => x === a).length)[0]; }      // what they share, from the least to the most, else what most of them are
  const p = R.pigs[s]; if (!p) return 'Empty'; if (goneOf(st, s)) return litter(p) || litOf(R, st, s) ? 'Sow ' + goneOf(st, s)[0].toLowerCase() + goneOf(st, s).slice(1) : goneOf(st, s); if (lostOf(st, s)) return lostOf(st, s); const r = rget(st, s), f = farOf(R, st, s); if (f) return f.end ? 'Farrowed today' : 'Farrowing now'; if (r.once) return (taskOf(R, st, s) || {}).did + ' today';
  if (r.m1 || r.m2 || r.m3) return 'Bred today'; if (r.heat && r.heat.a === 'in') return 'In heat today';
  if (r.preg && r.preg.a === 'yes') return 'Pregnant ' + p.bred + ' d'; if (r.preg && r.preg.a === 'no') return 'Not pregnant';
  if(p.parity===0 && /d old$/.test(p.facts))return 'Gilt · '+p.facts.replace(' d old',' d');
  return p.fact;
}
/* what a litter is due for goes by its age in days. Each job has its window; what is past it is late and stays, what is not yet due is not asked */
const PROC = [['Iron', 2, 4], ['Dock tail', 2, 4], ['Castrate', 3, 7], ['Coccidiosis', 3, 5]];
function procOf(R, st, s) {                          // { due, late, all: both, on: what one tap records now, left: what was due and is not done, done, n, few: piglets left out today, next }
  const p = R.pigs[s], r = rget(st, s).once, had = p.did || [], open = PROC.filter(([j, a]) => p.age >= a && !had.includes(j)), due = open.filter((x) => p.age <= x[2]).map((x) => x[0]), late = open.filter((x) => p.age > x[2]).map((x) => x[0]), all = open.map((x) => x[0]), done = r ? r.jobs || all : [];
  return { due, late, all, done, on: all.filter((j) => !done.includes(j) && !st.off[j]), left: r ? all.filter((j) => !done.includes(j)) : [], n: r ? r.n : 0, few: r && r.few ? Math.max(0, Math.min(r.few, litOf(R, st, s) - r.n)) : 0, next: (PROC.filter((x) => x[1] > p.age)[0] || [''])[0] };
}
const ANS = ['heat', 'ret', 'preg', 'once', 'm1', 'm2', 'm3'];
const answered = (st, s, t) => { const r = rget(st, s), k = !t ? ANS.concat('far') : t.id === 'breed' ? ['m1', 'm2', 'm3'] : t.kinds; return k.some((x) => r[x] && (x !== 'far' || r.far.end)) || (!!t && ['ret', 'preg', 'far'].includes(t.id) && !!lostOf(st, s)); };   // something was recorded for her today (in this task)

function walkJobs(R, st, s) { const r = rget(st, s).w || {}, newer = (j) => kindOf(j) === 'watch' && !j.dev && /feed [+−-]\d+%/i.test(j.desc) && ownFeed(st, s) ? { desc: j.desc.replace(/( · )?feed [+−-]\d+%.*$/i, '') } : {};
  const f = R.pigs[s] && farOf(R, st, s), now2 = f && !f.end && !goneOf(st, s) ? [{ id: 'far', k: 'far', title: 'Farrowing now', desc: 'Since ' + f.t + ' · ' + plural(litOf(R, st, s), 'piglet') }] : [];   // a birth under way is something the walk has to see, whatever task is in hand
  const ad = st.added[s] || [], ti = ad.map((j) => j.k).lastIndexOf('treat'), mi = ad.map((j) => /^Move .*Hospital pen$/.test(j.title)).lastIndexOf(true), l = now2.concat(R.walk[s] || [], ad).map((j) => Object.assign({}, j, r[j.id] || {}, newer(j), j.care === 'Hospital pen' ? (mi > ad.indexOf(j) ? { cared: 1, desc: 'Moved today' } : {}) : ti > ad.indexOf(j) ? { cared: 1, desc: String(newer(j).desc === undefined ? j.desc : newer(j).desc).replace(' · no treatment', '') } : {}));   // cared = a treatment was given after it was seen
  return goneOf(st, s) ? l.filter((j) => isRec(j) || !((j.pig || ['dose', 'watch'].includes(kindOf(j))) && !j.lit)).map((j) => isRec(j) && !j.lit ? Object.assign(j, { cared: 1 }) : j) : l; }   // for a sow who is gone only what is about the stall, or her litter, is still to do
const jobsAt = (R, st, s) => walkJobs(R, st, s).concat(...(R.in[s] || []).map((k) => walkJobs(R, st, k)));   // everything the walk has in a pen: the pen's own jobs and its pigs'
const ownJobs = (R, st, s) => { const n = slotOf(R, s), l = walkJobs(R, st, s).map((j) => ({ s, j })); return !n ? l : walkJobs(R, st, penOf(s)).filter((j) => j.at === n).map((j) => ({ s: penOf(s), j })).concat(l); };   // what the walk has right here: her own jobs, and what is wrong with the very stall she stands in. { s: whose record it is, j }
const jobAt = (R, st, s, id) => ownJobs(R, st, s).find((x) => x.j.id === id) || { s, j: null };
const kindOf = (j) => j.as || j.k, jobName = (j) => j.title, jobLine = (j) => j.desc;
const isRec = (j) => !!KIND[kindOf(j)].rec || !!j.dev;                   // a record made here today, shown only
// A tag survives a walk. Deferred work stays outstanding until explicitly resolved.
const activeTag = j => kindOf(j)==='watch' && !j.removed && !j.done;
const deferred = j => j.ans==='Not given'||j.ans==='Not yet';
const isOpen = j => !isRec(j) && !j.done && (!j.ans || activeTag(j) || deferred(j));                    // the walk still has to do it
const BADS = ['Worse', 'Nothing', 'More', 'Not yet', 'Not given'], GOODS = ['All', 'Sound', 'Well', 'None', 'Fixed', 'Given', 'Done'];   // the answers after which someone still has to come, and those that end it
const ill = (j) => !j.cared && (BADS.includes(j.ans) || !!j.bad || j.care === 'Hospital pen'), hot = (j) => ill(j) || j.ans === 'New';   // answered, but not well: she is worse or has a fever and nothing was given, or she was found sick today. It is no step of the walk any more and is not counted, but her pen keeps a mark that says so
const ofKind = (st, j) => !st.kind || kindOf(j) === st.kind;
const clearFilter = (st) => { st.why = null; st.tab = ''; st.ask = null; };

const urg = (j) => URG.indexOf(kindOf(j)) < 0 ? 9 : URG.indexOf(kindOf(j));
const cardSeq = (jobs) => jobs.slice().sort((x, y) => (isOpen(x) ? 0 : 10) + urg(x) - (isOpen(y) ? 0 : 10) - urg(y));   // the order a card takes its walk jobs in: open before done or recorded, then by urgency

/* ---------- feed: one change is one step on a feed curve, for every pig on it. It is one line and one tick, however many pens it has. Only the pigs that get something else are named, each with why ---------- */
const kgTxt = (v) => (+v).toFixed(2).replace(/0$/, ''), perFeed = (day) => kgTxt(Math.round(day * 10) / 20);   // pigs are fed twice a day; one feed is set to 50 g
const pctTxt = (n) => (n > 0 ? '+' : '−') + Math.abs(n) + '%';
const feedOn = (st, c) => !st.why || st.why === c.id;                    // with one change picked out, the map and the steps keep to it
const inFeed = (st) => st.view === 'walk' && st.kind === 'feed';
const FXSEQ = ['not', 'off', 'less', 'held', 'more'];
function feedOf(R, st, s) {                          // what this pig, or this pen, gets in today's change: { c, x, amt, head, line, own, no }. x: '' = as the curve says, off = off her feed, more, less, held = not moved on yet, not = it could not be changed
  const c = R.fed[penOf(s)]; if (!c || goneOf(st, s) || !headOf(R, penOf(s), st)) return null;
  const e = c.ex[s] || {}, dev = (k) => (st.added[k] || []).filter((j) => j.dev).pop() || null, at = dev(s) || st.feedx[s] ? s : penOf(s), own = at !== s && c.ex[s] ? null : dev(at), no = dev(at) ? null : st.feedx[at] || null, up = at !== s && !!(own || no), off = walkJobs(R, st, s).find((j) => /^Off feed/.test(j.title) && activeTag(j)) || null, stay = !own && (e.hold || e.stay);
  const pct = own ? own.pct : e.pct || 0, day = own ? own.day : e.hold || c.to * (1 + pct / 100), amt = c.diet ? e.stay || c.diet : perFeed(day) + ' kg × 2', pen = own && at === s && s !== penOf(s) ? feedOf(R, st, penOf(s)) : null, vs = pct || (pen && pen.no ? c.to - c.from : pen ? -pen.pct : 0), x = no && !(up && off) ? 'not' : off ? 'off' : stay ? 'held' : vs > 0 ? 'more' : vs < 0 ? 'less' : '';   // vs = against her pen: in a pen that gets something else, who stays on the curve is the exception
 
  return { c, x, amt, pct, day, own, no, off, up, head: x === 'not' ? 'Not changed' : off ? off.title + (pct ? ' · ' + amt : '') : stay ? (e.stay ? 'Stays on ' : 'Held · ') + amt : pct ? pctTxt(pct) + ' · ' + amt : x ? amt : '', line: x === 'not' ? no.why + ' · ' + no.t : off ? off.desc : own ? own.days : [e.why, e.days ? plural(e.days, 'day') + ' left' : ''].filter(Boolean).join(' · ') };
}
const ownRow = (f) => !!f && !!f.x && (!f.up || f.x === 'off');   // what a pen got holds for its pigs, and is one row: the pen's
const feedEx = (R, st, c) => c.at.flatMap((s) => [s].concat(R.in[s] || [])).map((s) => ({ s, f: feedOf(R, st, s) })).filter((x) => ownRow(x.f)).sort((a, b) => FXSEQ.indexOf(a.f.x) - FXSEQ.indexOf(b.f.x));   // the pigs on a change that get something else, those who need someone first
const feedWord = (c, amt, many) => c.diet ? 'Change to ' + c.diet : 'Feed ' + (amt || perFeed(c.to) + ' kg × 2') + (many ? ' each' : ''), feedWas = (c) => 'was ' + (c.diet ? c.was : perFeed(c.from) + ' kg × 2');   // a feed says what one pig gets: where many eat together it says so
const feedHeads = (R, st, c) => { const n = c.at.reduce((a, s) => a + headOf(R, s, st), 0), many = c.at.some((s) => R.in[s] || R.pigs[s].n); return plural(n, 'pig') + (many ? ' in ' + plural(c.at.filter((s) => headOf(R, s, st)).length, 'pen') : ''); };
const feedLeft = (R, st) => R.feed.filter((c) => feedOn(st, c) && !st.fed[c.id]);

const layer = (st) => st.view;
const ksOf = (R, s) => R.in[s] || [s];
function todo(R, st, s) {                            // how much the layer in hand still has in this pen, now. In a task pigs (pens, where they have no tags); in the walk, and for the kind in hand, the pen counts once
  if (st.pick?.req) return ksOf(R,s).filter(k=>sampled(R,st,k)).length;
  if (st.view === 'prod') { const t = curTask(R, st); return ksOf(R, s).filter((k) => inTask(R, st, k, t) && now(prodState(R, st, k, t))).length; }
  if (inFeed(st)) { const f = feedOf(R, st, s); return f && feedOn(st, f.c, s) && !st.fed[f.c.id] && (!s.includes('#') || ownRow(f)) ? 1 : 0; }   // Inspection never records a change. The batch is confirmed explicitly.
  return jobsAt(R, st, s).some((j) => isOpen(j) && ofKind(st, j)) ? 1 : 0;
}
function has(R, st, s) {                             // is this pen one of the layer's stops? What is answered already still is, so the way down is the way up again
  if (st.view === 'prod') { const t = curTask(R, st); return ksOf(R, s).some((k) => inTask(R, st, k, t) && (now(prodState(R, st, k, t)) || answered(st, k, t))); }
  if (inFeed(st)) { const f = feedOf(R, st, s); return !!f && feedOn(st, f.c, s) && (!s.includes('#') || ownRow(f)); }
  return jobsAt(R, st, s).some((j) => !isRec(j) && ofKind(st, j));
}
/* ---------- the way: every stop in order, and what comes after the last one ---------- */
const stallsIn = (R, s) => !!(R.pens[s] && R.pens[s].t.stalls);
const isRow = (R, l) => R.pens[R.rows[l][0]].end;                        // a lane that stands across the end of the room: 'far', 'near' or ''
const inRow = (R, s) => !!isRow(R, laneOf(s));                              // its neighbours stand to the left and right, so the arrows do too. Inside a pen they keep pointing up and down: they mean on and back, and the stalls are walked round, not from left to right
const laneWay = (R, l, flip) => flip ? R.rows[l].slice().reverse() : R.rows[l].slice();                 // the pens of a lane as she comes to them
const innerWay = (R, pen, flip) => { const by = {}; (R.in[pen] || []).forEach((k) => { if (R.pigs[k].slot) by[R.pigs[k].slot] = k; }); const l = Array.from({ length: R.pens[pen].t.stalls || 0 }, (_, i) => by[i + 1] || pen + '#=' + (i + 1)); return flip ? l.reverse() : l; };   // the stalls inside a pen, one row and back along the other. An empty one is a stop as well
const inHand = (st) => st.view === 'prod' || !!st.kind && !['feed', 'asks'].includes(st.kind);   // is something in hand that is looked at pig by pig? Then the arrows go to the pigs of a pen, else they pass the pen from the aisle
const pigWay = (R, pen, flip) => (R.pens[pen].t.stalls ? innerWay(R, pen, flip) : []).concat(looseIn(R, pen));   // everyone in a pen, in order: the stalls round, empty ones too, then the loose pigs by tag
const stands = (R, st, k) => !!slotOf(R, k) || !goneOf(st, k);             // is there something at this place to pass: a stall, or a pig that is still here
const stopsIn = (R, pen, flip, st) => { if (!R.in[pen] || !st || !inHand(st)) return [pen]; const t = st.view === 'prod' ? curTask(R, st) : null; if (t && (t.kinds[0] === 'once' || !R.in[pen].some((k) => inTask(R, st, k, t)))) return [pen]; const l = pigWay(R, pen, flip).filter((k) => t ? stands(R, st, k) : R.pigs[k] && has(R, st, k)), own = !t && walkJobs(R, st, pen).some((j) => !isRec(j) && ofKind(st, j)); return l.length ? (own ? [pen] : []).concat(l) : [pen]; };   // a pen is one stop. In a task its stalls are the stops, empty ones too, then its loose pigs; for a kind of the walk only the pigs that have it
const firstIn = (R, st, pen, flip) => { const l = stopsIn(R, pen, flip, st); return l.find((k) => todo(R, st, k)) || l[0]; };   // where she comes in: the first one that still needs something
const stopsOf = (R, l, flip, st) => laneWay(R, l, flip).flatMap((p) => stopsIn(R, p, flip, st));
function firstLane(R, st, ls, part) {               // nothing is open yet: which lane to begin with. One that is in view, and of those the one whose first pen to do is nearest to the door; within a few steps the first letter wins
  if (!part) return ls[0]; const far = (l) => { const i = laneWay(R, l, isRow(R, l) ? isRow(R, l) === 'near' : st.flip).findIndex((p) => todo(R, st, p)); return i < 0 ? 99 : Math.floor(i / 4); }, eye = ls.filter((l) => (st.eye || []).includes(l) && far(l) < 99), l = eye.length ? eye : ls;
  return l.slice().sort((a, b) => far(a) - far(b) || ls.indexOf(a) - ls.indexOf(b))[0];
}
function stepTo(R, st, d) {
  // where a tap on the arrow ahead (1) or back (-1) leads: { s, flip } or { end }, or null when the key is quiet. The arrows move what stands between them: from pen to pen with a pen open, from pig to pig with a pig open. Along a lane every pen is passed, whatever it needs
  if (st.end) { if (d < 0) return { s: st.end.at }; const w = ways(R, st)[0]; return w ? { s: w.s, flip: w.flip } : null; }   // once more on takes the way that is drawn strong
  const cur = st.open; if (!cur) { const part = st.view === 'prod' || (st.kind && st.kind !== 'asks'), all = Object.keys(R.rows), ls = part ? all.filter((l) => R.rows[l].some((p) => has(R, st, p))) : all, on = st.pos && (!ls.length || ls.includes(laneOf(st.pos)));          // nothing is open: on from where she was last, and in a task she has just laid over the walk that very pen. Coming in, the first lane that has something of it
    if (d < 0) return st.last ? { s: st.last } : null; if (on && st.again && todo(R, st, st.again)) return { s: st.again }; if (on && st.last && !st.fresh) return stepTo(R, Object.assign({}, st, { open: st.last }), 1); if (on) return { s: firstIn(R, st, st.pos, st.flip) };
    const l = firstLane(R, st, ls.length ? ls : all, part), e = isRow(R, l), flip = e ? e === 'near' : st.flip, ps = laneWay(R, l, flip), p = part ? ps.find((x) => todo(R, st, x)) || ps.find((x) => has(R, st, x)) || ps[0] : ps[0]; return { s: firstIn(R, st, p, flip), flip }; }
  const pen = penOf(cur), stops = stopsIn(R, pen, st.flip, st), part = st.view === 'prod' || (st.kind && st.kind !== 'asks');
  if (cur === pen && d > 0 && stops.some((k) => k !== pen)) return { s: stops.find((k) => k !== pen && todo(R, st, k)) || stops.find((k) => k !== pen) };      // from the pen to its pigs, where each of them wants an answer
  if (cur !== pen) { const all = pigWay(R, pen, st.flip), l = all.filter((k) => k === cur || (part && st.view === 'walk' ? R.pigs[k] && has(R, st, k) : stands(R, st, k))), n = l[l.indexOf(cur) + d]; if (n) return { s: n }; if (d < 0 && !inHand(st)) return { s: pen }; }     // from pig to pig, then on to the next pen
  const lane = laneWay(R, laneOf(pen), st.flip), i = lane.indexOf(pen), n = lane[i + d];
  if (d > 0 && (!n || (part && lane.some((x) => has(R, st, x)) && !lane.slice(i + 1).some((x) => has(R, st, x))))) return { end: cur };                          // the lane ends at its last pen, and in a job already after the last pen that has some of it
  if (!n) return null; const l = stopsIn(R, n, st.flip, st); return { s: d > 0 ? (inHand(st) ? firstIn(R, st, n, st.flip) : l[0]) : l[l.length - 1] };
}
const layKey = (st) => st.view === 'prod' ? 't:' + st.task : 'w';   // the walk passes every stall, whatever kind is in hand, so its lanes count once
const sumTodo = (R, st, ss) => ss.reduce((n, s) => n + todo(R, st, s), 0);
const kMin = (R) => C.TAP / Math.min(...R.alleys.flatMap((al) => al.L.concat(al.R)).map((s) => Math.min(R.pens[s].t.w, R.pens[s].t.d)));      // the widest view there is: the smallest pen along an aisle can still be hit. A row across the end of a room of big pens is one strip in that view, and comes closer with a tap
const kOf = (R, st) => R.drawing ? displayScale(R,st.w)*(st.z?Math.max(1,Math.min(1.45,st.z/displayScale(R,st.w))):1) : Math.max(kMin(R), st.z || scaleOf(R, st.w));   // the scale in hand: the room's own, or what two fingers made of it, or the closer one a pen of small things is opened at
function pathTo(R, a, b, flip, end) {                // the way from one gate to another, as corners in cm: along the aisle, round its end and in again
  const B = boxOf(R, penOf(b), flip), A = boxOf(R, penOf(a), flip), gate = (x) => x.side === 'l' ? x.x + x.w : x.side === 'r' ? x.x : x.x + x.w / 2, mid = (s) => { const i = R.where[penOf(s)], q = turned(R, R.plan.aisles[i], flip); return q.x + q.w / 2; }, cr = R.plan.cross.map((c) => turned(R, c, flip)), top = cr.reduce((m, c) => c.y < m.y ? c : m), low = cr.reduce((m, c) => c.y > m.y ? c : m), cy = (c) => c.y + c.h / 2, row = (x) => x.side === 't' || x.side === 'b', yOf = (x) => x.side === 't' ? x.y + x.h : x.side === 'b' ? x.y : x.y + x.h / 2;
  const out = [[gate(A), yOf(A)]], sameAl = !row(A) && !row(B) && R.where[penOf(a)] === R.where[penOf(b)], x1 = row(A) ? gate(A) : mid(a), x2 = row(B) ? gate(B) : mid(b), c = row(A) ? (A.side === 't' ? top : low) : row(B) ? (B.side === 't' ? top : low) : end === 'low' ? low : top;
  if (sameAl) { if (Math.abs(yOf(A) - yOf(B)) > 5) out.push([x1, yOf(A)], [x1, yOf(B)]); } else { if (!row(A)) out.push([x1, yOf(A)]); out.push([x1, cy(c)], [x2, cy(c)]); if (!row(B)) out.push([x2, yOf(B)]); }
  out.push([gate(B), yOf(B)]); return out;
}
const lenOf = (pts) => pts.reduce((n, p, i) => i ? n + Math.abs(p[0] - pts[i - 1][0]) + Math.abs(p[1] - pts[i - 1][1]) : 0, 0);
function ways(R, st) {                               // the ways on from the end of a lane, the nearest first, which is the one that is drawn strong: [{ id, name, from, s, flip, n: jobs there, pts }]. In the walk the lanes she has not walked yet, with a job in hand those that still have some of it: a round ends when nothing is left
  if (!st.end) return []; const at = st.end.at, own = laneOf(at), here = isRow(R, own) || (st.flip ? 'near' : 'far'), part = st.view === 'prod' || (st.kind && st.kind !== 'asks'), been = st.walked[layKey(st)] || {}, out = [];
  const put = (id, name, s, flip, n) => out.push({ id, name, from: penOf(s), s, flip, n, pts: pathTo(R, at, s, st.flip, 'top') });
  const ex = st.view === 'prod' && BYEX.includes(st.task), job = st.view === 'walk' && part && !['feed', 'watch'].includes(st.kind), left = (p) => ex ? has(R, st, p) : job ? jobsAt(R, st, p).some((j) => isOpen(j) && !deferred(j) && ofKind(st, j)) : todo(R, st, p) > 0;
  const free = Object.keys(R.rows).filter((l) => l !== own && (job || !been[l]));
  (part ? free.filter((l) => R.rows[l].some(left)) : free).forEach((l) => { const e = isRow(R, l), flip = e ? e === 'near' : here === 'far', ps = laneWay(R, l, flip), p = part ? ps.find((x) => todo(R, st, x)) || ps.find(left) || ps[0] : ps[0]; put('lane:' + l, 'Lane ' + l, firstIn(R, st, p, flip), flip, sumTodo(R, st, R.rows[l])); });
  out.sort((a, b) => lenOf(a.pts) - lenOf(b.pts)); out.splice(2);         // two lanes are enough to choose from: the next one after them is asked at the next end
  if ((st.view === 'prod' && !ex) || job) { const of = (l, flip) => laneWay(R, l, flip).filter(left), mine = of(own, !st.flip), all = Object.keys(R.rows).flatMap((l) => of(l, false)), cand = mine.length ? [[own, !st.flip]] : out.length ? [] : Object.keys(R.rows).map((l) => [l, isRow(R, l) ? isRow(R, l) === 'near' : here === 'far']);
    cand.map(([l, flip]) => [of(l, flip)[0], flip]).filter((x) => x[0]).map(([p, flip]) => ({ p, flip, len: lenOf(pathTo(R, at, p, st.flip, 'top')) })).sort((x, y) => x.len - y.len).slice(0, 1).forEach(({ p, flip }) => put('back', 'Back', firstIn(R, st, p, flip), flip, out.length ? mine.length : all.length)); }   // what she left behind, whether she was there or not: first in this lane, and once every lane is walked, anywhere in the room
  return out;
}
const KNAME = { far: 'Farrowing', dose: 'Dose', fault: 'Fix', watch: 'Watch', note: 'Note', feed: 'Feed', asks: 'Asks' };
function waiting(R, st, ss) {                        // what still needs somebody on these pens: not answered, or answered and not well. [{ s, j }], the gravest first
  return ss.flatMap((p) => [p].concat(R.in[p] || [])).flatMap((s) => walkJobs(R, st, s).filter((j) => !isRec(j) ? kindOf(j)!=='watch' && (isOpen(j) || ill(j)) : !!j.bad && !j.cared).map((j) => ({ s, j }))).concat(notFed(R, st, ss)).filter((x) => !st.kind || st.kind === 'asks' || (x.f ? st.kind === 'feed' : ofKind(st, x.j))).sort((a, b) => a.f || b.f ? !a.f - !b.f : (ill(b.j) - ill(a.j)) || urg(a.j) - urg(b.j));
}
const notFed = (R, st, ss) => ss.flatMap((p) => [p].concat(R.in[p] || [])).map((s) => ({ s, f: feedOf(R, st, s) })).filter((x) => ownRow(x.f) && x.f.x === 'not');      // the pens and pigs whose feed could not be changed: [{ s, f }]
const KEND = { dose: 'doses', fault: 'fixes', watch: 'watch', note: 'notes', feed: 'feed' };      // a round of one kind ends as that, and not as the walk
function endInfo(R, st) {                            // what the card after the last stop says: { title, ways, rows: what still waits, all: there is no lane left to walk }
  const l = laneOf(st.end.at), ws = ways(R, st), all = !ws.some((w) => w.id !== 'back'), t = st.view === 'prod' ? curTask(R, st) : null, ready = t && t.id === 'heat' ? Object.keys(R.pigs).filter((k) => inHeat(st, k) && inTask(R, st, k, taskById(R, 'breed')) && breedOf(R, st, k).n === 1 && !breedOf(R, st, k).last) : [];
  return { title: all ? (t ? 'End of the ' + t.name.toLowerCase() : KEND[st.kind] ? 'End of ' + KEND[st.kind] : 'End of the walk') : 'End of ' + (isRow(R, l) ? 'row ' : 'lane ') + l, ways: ws, all, ready, rows: t ? [] : waiting(R, st, all ? Object.keys(R.where) : R.rows[l]), watch: all && !t && !KEND[st.kind] ? walkLeft(R, st).kinds.watch || 0 : 0, feed: all && !t && !KEND[st.kind] ? R.feed.filter((c) => !st.fed[c.id]).length : 0, asks: all && !t && !KEND[st.kind] ? walkLeft(R, st).asks : 0 };   // it never says that the whole room was seen: only what was found and what still waits
}
function outOf(R, st, v) {                           // what is out of sight and where: { up, down, left, right: { n, to } }. v = what is seen, in cm of the map as it is drawn. A check by exception has no such count: nothing says what is left there
  const o = { up: [], down: [], left: [], right: [] }, sum = (l) => l.length ? { n: l.reduce((a, x) => a + x.n, 0), to: l.sort((a, b) => a.d - b.d)[0].s } : { n: 0, to: '' }; 
  Object.keys(R.plan.at).forEach((s) => { const n = todo(R, st, s); if (!n) return; const b = boxOf(R, s, st.flip), x = b.x + b.w / 2, y = b.y + b.h / 2, lx = Math.min(v.lx || 0, b.w * .4), ly = v.lt ? Math.min(v.lt, b.h * .6) : Math.min(v.ly || 0, b.h * .4), lb = v.lb || ly, dx = b.x + b.w - lx < v.x0 ? x - v.x0 : b.x + lx > v.x1 ? x - v.x1 : 0, dy = b.y + b.h - ly < v.y0 ? Math.min(-1, y - v.y0) : b.y + lb > v.y1 ? Math.max(1, y - v.y1) : 0; if (dx || dy) o[dx ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down'].push({ s, n, d: Math.abs(dx) * 3 + Math.abs(dy) }); });
  return { up: sum(o.up), down: sum(o.down), left: sum(o.left), right: sum(o.right) };
}
const unmarked = (R, st) => { const t = curTask(R, st); return t && BYEX.includes(t.id) ? Object.keys(R.pigs).filter((s) => inTask(R, st, s, t) && now(prodState(R, st, s, t))) : []; };   // a check by exception: Finish records these as nothing seen
const finOf = (R, st, t) => st.fin[t.id] && (BYEX.includes(t.id) || !Object.values(st.rec).some((r) => t.kinds.some((m) => r[m] && (r[m].end || r[m].t) > st.fin[t.id]))) ? st.fin[t.id] : '';      // when a task was finished. Something recorded after that has to be finished again; in a check by exception it is a correction
function taskLeft(R, st, t) {                        // how far a task is, for today: { n: left now, late, done, all, later: to do later today, at: from when, hit, signs: what a check by exception has found }
  const ks = Object.keys(R.pigs).filter((s) => inTask(R, st, s, t)), ps = ks.map((s) => prodState(R, st, s, t)), n = ps.filter(now).length, wait = ps.filter((x) => x.job === 'mate' && x.c === 'wait'), f = foundIn(st, Object.keys(R.pigs).filter((s) => wasIn(R, st, s, t)), t);
  const part = ps.filter((x) => x.job === 'once' && x.c === 'wait' && !/tomorrow/.test(x.w)).length, done = ks.filter((s, i) => !now(ps[i]) && answered(st, s, t)).length - part;
  return { n, part, late: ps.filter((x) => x.c === 'late').length, lates: ks.filter((s, i) => ps[i].c === 'late'), done, all: n + done + part, later: wait.length, at: wait.map((x) => x.at).sort()[0] || '', hit: f.hit, signs: f.signs, hits: f.hits, signed: f.signed, on: ps.filter((x) => x.on).length };
}
function walkLeft(R, st) {                           // what the walk still carries, by kind, in the order it is shown: { kinds: { k: n }, had: { k: true }, asks }
  const kinds = {}, had = {}; everyStall(R, st).forEach((s) => walkJobs(R, st, s).forEach((j) => { if (isRec(j)) return; const k = kindOf(j); had[k] = true; if (j.removed) return; if (isOpen(j)) kinds[k] = (kinds[k] || 0) + 1; }));
  if (R.feed.length) { had.feed = true; kinds.feed = R.feed.filter((c) => !st.fed[c.id]).length; }          // it counts the changes, not the pens: one change is one tick
  return { kinds, had, asks: R.reqs.filter((q) => (st.req[q.id] || 0) < q.n).length + R.asks.filter((q) => !st.asks[q.id]).length };
}
const everyStall = (R, st) => Object.keys(R.pigs).concat(Object.keys(R.walk), Object.keys(st.added)).filter((s, i, a) => a.indexOf(s) === i).sort();
const kindList = (R, st) => everyStall(R, st).flatMap((s) => walkJobs(R, st, s).filter((j) => !isRec(j) && kindOf(j) === st.kind).map((j) => ({ s, j })));   // what is behind a key of the walk: [{ s, j }] for every job of the kind
const listStalls = (all) => { const ss = [...new Set(all.map(penOf))]; return ss.length <= 3 ? ss.join(', ') : ss.slice(0, 2).join(', ') + ' and ' + (ss.length - 2) + ' more'; };

/* doses: which one is offered, and when to ask before it is used */
const doseOf = (R, st, id) => R.doses.find((d) => d.id === id) || (st.labels[id] ? Object.assign({ id, any: 1, use: 9 }, st.labels[id]) : null);      // any = a label first seen today: nobody has counted how many there are
const doseLeft = (st, d) => d.any ? 1 : Math.max(0, d.left - (st.used[d.id] || 0)), leftWord = (st, d) => d.any ? 'added today' : doseLeft(st, d) + ' left';
const plannedDose = (R, st, s) => { const p = R.pigs[s], r = rget(st, s), b = r.m1 || r.m2; return p.plan || (b && b.dose) || p.was || ''; };   // planned for her, else the dose of her last mating
function offered(R, st, s) { const ok = (id) => { const d = id && doseOf(R, st, id); return d && d.use >= 0 && doseLeft(st, d) ? id : ''; }, kin = R.pigs[s].kin || [], free = R.doses.filter((d) => ok(d.id) && !kin.includes(d.boar)).sort((a, b) => a.use - b.use);
  const own = st.dose[s] && doseOf(R, st, st.dose[s]); return (own && doseLeft(st, own) ? st.dose[s] : '') || ok(plannedDose(R, st, s)) || (free.some((d) => d.id === st.lastDose) ? st.lastDose : '') || (free[0] || {}).id || ''; }   // what was picked for her, else the planned one, else the last one used today, else the one that has to be used first
function doseAsk(R, st, s, id) { const d = doseOf(R, st, id), pl = plannedDose(R, st, s), pd = pl && doseOf(R, st, pl); if (!d) return 'new'; if (d.use < 0) return 'old'; if ((R.pigs[s].kin || []).includes(d.boar)) return 'kin'; if (!doseLeft(st, d)) return 'gone'; return pd && doseLeft(st, pd) && pl !== id && st.dose[s] !== id ? 'other' : ''; }   // the one thing that is off, the gravest first
const useBy = (d) => d.use < 0 ? 'past its date' : d.use === 0 ? 'use by today' : d.use === 1 ? 'use by tomorrow' : '';

const tagsOf = (R, l, st) => l.length > 3 ? listStalls(l) : l.map((k) => last4(R.pigs[k].tag) + ' ' + penOf(k) + (st && goneOf(st, k) ? (goneOf(st, k) === 'Dead' ? ', dead' : ', moved') : '')).join(', ');    // a few are named by their tag, as on the pens
function finishLists(R, st) {                        // what Finish says: { found: what was found, rest: what it says about the others, open: what stays open, left }
  const all = everyStall(R, st), found = [], open = []; let left = 0, rest = '', few = '';
  const t = curTask(R, st), by = (f) => all.filter((s) => inTask(R, st, s, t) && f(prodState(R, st, s, t))), un = unmarked(R, st), f = taskLeft(R, st, t);
  const well = t.kinds[0] === 'once' ? all.filter((s) => inTask(R, st, s, t) && prodState(R, st, s, t).c === 'done') : [], bred = t.id === 'breed' ? all.filter((s) => { const r = rget(st, s); return r.m1 || r.m2 || r.m3; }) : [], born = t.id === 'far' ? all.filter((s) => (rget(st, s).far || {}).end) : [];      // what went well comes first, so the last look is never an empty sheet
  if (well.length) found.push({ i: t.ic, title: (t.id === 'proc' ? plural(well.length, 'litter') : plural(well.reduce((n, s) => n + pigN(R, st, s), 0), 'pig')) + ' ' + t.did.toLowerCase(), desc: listStalls(well), c: 'done' }); if (bred.length) found.push({ i: t.ic, title: plural(bred.length, 'sow') + ' bred', desc: tagsOf(R, bred, st), c: 'done' }); if (born.length) found.push({ i: t.ic, title: born.length + ' farrowed', desc: tagsOf(R, born, st), c: 'done' });
  if (t.id === 'preg') [['yes', 'pregnant', 'done'], ['no', 'not pregnant', 'no'], ['recheck', 'to recheck', 'wait']].forEach(([a, w, c]) => { const ss = all.filter((s) => wasIn(R, st, s, t) && ((rget(st, s).preg || {}).a === a || (a === 'no' && !(rget(st, s).preg || {}).a && !goneOf(st, s) && lostOf(st, s)))); if (ss.length) found.push({ i: t.ic, title: ss.length + ' ' + w, desc: tagsOf(R, ss, st), c }); });
  if (BYEX.includes(t.id)) { if (f.hits.length) found.push({ i: t.ic, title: f.hits.length + ' ' + t.none, desc: tagsOf(R, f.hits, st), c: t.id === 'ret' ? 'no' : 'done' }); if (f.signed.length) found.push({ i: 'Eye', title: f.signed.length + ' with signs', desc: tagsOf(R, f.signed, st), c: 'wait' }); rest = un.length ? 'No heat seen in ' + (found.length ? 'the other ' : 'all ') + un.length : ''; few = t.exp && un.length && f.hits.length < t.exp ? plural(t.exp, 'sow was', 'sows were') + ' expected today' : ''; }   // one statement about the whole room. Which ones were opened is nobody's business
  [[by((x) => x.job === 'mate' && x.n === 1 && now(x)), 'ready to breed', 'Tube'], [by((x) => x.job === 'mate' && x.n === 2 && now(x)), 'due for mating 2', 'Tube'], [by((x) => x.job === 'mate' && x.n === 3 && now(x)), 'due for mating 3', 'Tube'], [by((x) => x.job === 'preg' && now(x)), 'not checked', t.ic], [by((x) => x.job === 'once' && now(x)), t.open, t.ic], [by((x) => x.on && now(x)), 'farrowing now', t.ic], [by((x) => x.job === 'far' && !x.on && now(x)), 'due today', t.ic]]
    .forEach(([ss, word, i]) => { if (ss.length) { open.push({ i, f: 'prod', title: ss.length + ' ' + (ss.length === 1 ? word.replace(/^(litter|pen|pig)s\b/, '$1') : word), desc: listStalls(ss) }); left += ss.length; } });
  const later = by((x) => x.job === 'mate' && x.c === 'wait');
  if (later.length) open.push({ i: 'clock', f: '', title: later.length + (later.length === 1 ? ' mating' : ' matings') + ' later today', desc: 'From ' + later.map((s) => R.pigs[s].prod.at).sort()[0] });
  if (t.id === 'proc') { const some = by((x) => x.job === 'once' && x.c === 'wait' && !x.w.includes('tomorrow')); if (some.length) { open.push({ i: 'clock', f: '', title: plural(some.length, 'litter') + ' partly done', desc: listStalls(some) }); left += some.length; } }
  return { found, rest, few, open, left, records: !!rest };
}

/* ---------- Record: one list, split by what it is about; each is a small form. A choice starts empty; a measurement is typed (pad) and starts empty; Record waits ---------- */
const isSow = (p) => !!p && !p.boar && !p.n;
const ACTS = [                                       // what every pig can have comes first, so Move and Death stand in the same place for each of them; what depends on her stage comes after
  { id: 'breednow', n: 'In heat', f: 'prod', i: 'Heat', one: 1, go: 1, sow: 1, fits: (p, st, s, R) => isHeat(p) && !inHeat(st, s) && !giltWaits(p) && !!taskById(R, 'breed') },
  { id: 'extra', n: 'Add a mating', f: 'prod', i: 'Tube', one: 1, go: 1, sow: 1, fits: (p, st, s, R) => inTask(R, st, s, taskById(R, 'breed')) && !!breedOf(R, st, s).over && breedOf(R, st, s).n < 3 },
  { id: 'condition', n: 'Not well', f: 'health', i: 'Eye', fields: [{ id: 'what', l: 'What you see', o: ['Off feed', 'Lame', 'Thin', 'Coughing', 'Wound', 'Swollen udder', 'Discharge', 'Cannot stand'] }] },
  { id: 'treat', n: 'Treatment', f: 'health', i: 'Treat', fields: [{ id: 'med', l: 'Medicine', o: ['Amoxicillin', 'Meloxicam', 'Oxytocin'] }, { id: 'dose', after: 'med', l: 'Dose', u: 'mL', min: 1, max: 30, step: 1, def: 10 }] },
  { id: 'temp', n: 'Temperature', f: 'measure', i: 'Thermo', fields: [{ id: 'v', l: 'Temperature', s: 'Normal 38.0–39.5 °C', u: '°C', min: 35, max: 43, lo: 38, hi: 39.5, pad: 1, dec: 1 }] },
  { id: 'weigh', n: 'Weight', f: 'measure', i: 'Scale', fields: [{ id: 'v', l: 'Weight', u: 'kg', min: 80, max: 400, pad: 1 }] },
  { id: 'move', n: 'Move', f: 'routine', i: 'Move', fields: [{ id: 'to', l: 'To', o: [] }] },
  { id: 'death', n: 'Death', f: 'health', i: 'Cross', fields: [{ id: 'cause', l: 'Cause', o: ['Found dead', 'Put down', 'Unknown'] }] },
  { id: 'feedadj', n: 'Adjust feed', f: 'routine', i: 'Feed', fits: (p, st, s, R) => !!R.ration, fields: [{ id: 'v', l: 'Each feed', u: 'kg', min: .4, max: 3, step: .1, def: 1.2 }, { id: 'days', l: 'For', o: ['3 days', '7 days', 'Until changed'] }] },
  { id: 'backfat', n: 'Backfat', f: 'measure', i: 'Ruler', sow: 1, fields: [{ id: 'v', l: 'Backfat', s: 'Target 16–19 mm', u: 'mm', min: 5, max: 40, pad: 1 }] },
  { id: 'heatseen', n: 'Heat seen', f: 'prod', i: 'Heat', sow: 1, fits: (p, st, s) => isHeat(p) && !inHeat(st, s), fields: [{ id: 'a', l: 'Heat', o: ['In heat', 'Signs'] }] },
  { id: 'returned', n: 'Returned', f: 'prod', i: 'Return', sow: 1, fits: (p, st, s) => (p.bred || !p.batch) && !lostOf(st, s), fields: [{ id: 'a', l: 'Return to heat', o: ['Returned', 'Signs'] }] },
  { id: 'abort', n: 'Abortion', f: 'prod', i: 'Drop', sow: 1, fits: (p, st, s, R) => (p.bred || !p.batch || (p.prod.k === 'far' && !farOf(R, st, s))) && !lostOf(st, s), fields: [{ id: 'a', l: 'Seen', o: ['Aborted', 'Discharge'] }] },
  { id: 'pigdeath', n: 'Piglets dead', f: 'health', i: 'Cross', lit: 1, fits: (p, st, s, R) => litOf(R, st, s) > 0, fields: [{ id: 'cause', l: 'Cause', o: ['Crushed', 'Scours', 'Starve-out', 'Put down', 'Other'] }] },
  { id: 'litsick', n: 'Piglets not well', f: 'health', i: 'Eye', lit: 1, fits: (p, st, s, R) => litOf(R, st, s) > 0, fields: [{ id: 'what', l: 'What you see', o: ['Scours', 'Lame', 'Weak'] }] },
  { id: 'count', n: 'Count', f: 'measure', i: 'Tasks', lit: 1, fits: (p, st, s, R) => litOf(R, st, s) > 0, fields: [{ id: 'n', l: 'Piglets now', u: 'piglets', min: 0, max: 20, step: 1, def: 10 }] },
  { id: 'procfew', n: 'Not all of them', f: 'prod', i: 'Snip', lit: 1, hid: 1, fields: [{ id: 'why', l: 'The others', o: ['Too weak today', 'Sick', 'Dead', 'Not here'] }] },   // only from the processing card: how many were done, and one reason for the rest
  { id: 'fault', n: 'Fault', f: 'routine', i: 'Tool', pen: 1, fields: [{ id: 'dev', l: 'What', o: ['Drinker', 'Feeder', 'Gate'] }, { id: 'how', l: 'Fault', o: ['Not working', 'Leaking', 'Blocked'] }] },
  { id: 'note', n: 'Pen note', f: 'routine', i: 'Note', pen: 1, fields: [{ id: 'text', l: 'Note', o: ['Check again tomorrow', 'Keep an eye on feed', 'Ask the vet'] }] },
  { id: 'nofeed', n: 'Feed not changed', f: 'routine', i: 'Feed', hid: 1, fields: [{ id: 'why', l: 'Why', o: ['Feeder broken', 'Feed ran out', 'Other'] }] },     // only from a feed change: a broken feeder is reported as a fault at the same time
];
const ACT = (id) => ACTS.find((a) => a.id === id);
const ofSample = (R, s) => { const p = R.pigs[s], q = R.reqs[0]; return !!q && !!p && !p.boar && !p.n && p.batch === q.batch; }, inSample = (R, st, s) => ofSample(R, s) && (st.added[s] || []).some((j) => j.k === 'backfat');
const sampled = (R, st, s) => ofSample(R, s) && !inSample(R, st, s) && (st.req.bf || 0) < R.reqs[0].n;   // may she count for the sample? One of its batch, once
const fitsPig = (a, p, R, st, s) => a.pen ? true : !p || (goneOf(st, s) && !(a.lit && litOf(R, st, s) > 0)) || (a.sow && !isSow(p)) ? false : !a.fits || !!a.fits(p, st, s, R);   // a boar and a pen without tags have no sow's stage
const curveFeed = (R, st, s) => { const c = R.fed[penOf(s)]; return c && !c.diet ? c.to / 2 : R.ration || 1.2; };           // what the curve gives her at one feed
const pctOf = (R, st, s, v) => { const g = feedOf(R, st, s); return g && g.pct && perFeed(v * 2) === perFeed(g.day) ? g.pct : Math.round((v / curveFeed(R, st, s) - 1) * 100); };   // the amount she has now keeps the per cent it was given with
const ownFeed = (st, s) => (st.added[s] || []).filter((j) => j.dev).pop() || null;      // the last amount that was put down for her alone
function fieldsOf(a, R, st, ss) {                    // the form of a record for the pigs it is about: a pen without tags says how many, a room is not moved to from itself, a feed starts at what she gets now
  const p = R.pigs[ss[0]], few = ss.some((s) => (R.pigs[s] || {}).n), how = (max, l) => ({ id: 'n', l: l || 'How many', s: ss.length > 1 ? 'In each pen' : '', u: 'pigs', min: 1, max, step: 1, def: 1 });
  if (a.id === 'pigdeath' || a.id === 'litsick') return [how(litOf(R, st, ss[0]), 'Piglets')].concat(a.fields);
  if (a.id === 'count') return [Object.assign({}, a.fields[0], { def: litOf(R, st, ss[0]) })];
  if (a.id === 'procfew') { const n = litOf(R, st, ss[0]); const o = rget(st, ss[0]).once, top = o && o.few ? Math.min(o.n, n) : Math.max(0, n - 1); return [Object.assign(how(Math.max(1, top), 'Piglets done'), { min: 0, def: top, u: 'of ' + n })].concat(a.fields); }      // whoever was left out before is still left out
  if (a.id === 'condition') return few ? [how(Math.min(...ss.map((s) => pigN(R, st, s))))].concat(a.fields.map((x) => Object.assign({}, x, { o: ['Coughing', 'Scours', 'Lame', 'Thin'] }))) : a.fields;
  if (a.id === 'weigh') { const f = few ? { min: 1, max: 60, dec: 1 } : {}; return a.fields.map((x) => Object.assign({}, x, f, { s: (f.min || x.min) + '–' + (f.max || x.max) + ' kg' })); }
  if (a.id === 'feedadj') { const c = curveFeed(R, st, ss[0]), f = feedOf(R, st, ss[0]), own = ownFeed(st, ss[0]), up = walkJobs(R, st, ss[0]).filter(activeTag).map((j) => (/feed \+(\d+)%/i.exec(j.desc) || [])[1]).find(Boolean); return a.fields.map((x) => x.id !== 'v' ? x : Object.assign({}, x, { base: c, min: Math.ceil(c * 10) / 20, max: Math.floor(c * 30) / 20, def: Math.round((f ? f.day : own ? own.day : c * 2 * (1 + (+up || 0) / 100)) * 10) / 20 })); }   // never more than half as much again, never less than half
  if (a.id === 'move' || a.id === 'death') return (few ? [how(Math.min(...ss.map((s) => pigN(R, st, s))))] : []).concat(a.fields.map((x) => x.id === 'to' ? Object.assign({}, x, { o: R.to || ['Hospital pen'] }) : x));
  return a.fields;
}
const defVals = (a) => { const v = {}; (a.fields || a).forEach((f) => { v[f.id] = f.o || f.pad ? '' : f.def; }); return v; };
const padOk = (f, v) => v !== '' && !/\.$/.test(v) && +v >= f.min && +v <= f.max;
const formOk = (a, v) => (a.fields || a).every((f) => f.o ? !!v[f.id] : f.pad ? padOk(f, v[f.id]) : true);
const fmtVal = (f, v) => f.o ? v : f.pad ? v + ' ' + f.u : (f.step < 1 ? kgTxt(v) : v) + ' ' + (v === 1 && f.u === 'pigs' ? 'pig' : f.u);

/* ---------- state and events ---------- */
function initState(o) { const R = ROOMS[o.room || 's1']; return { room: R.id, view: o.view || 'walk', task: o.task || (R.tasks[0] || {}).id || null, from: o.from || '', flip: false, open: null, tab: '', end: null, inp: null, look: null, mini: false, kind: null, why: null, listed: false, pos: null, via: null, last: null, fresh: false, near: null, eye: null, at: {}, walked: {}, off: {},
  rec: {}, added: {}, dose: {}, lastDose: '', used: {}, labels: {}, ask: null, back: null, lastJob: null, fin: {}, fed: {}, feedx: {}, seen: {}, pick: null, sheet: null, w: o.w || 390, z: o.z || 0, asks: {}, req: {}, clock: T(o.time || R.time), toast: null, tid: 0 }; }
function nextReady(R, st) {                          // the next sow to breed, from where she stands: in this pen, on along this lane, the other side of the aisle, then the other aisles
  const t = taskById(R, 'breed'), at = st.open || st.pos || R.rows[Object.keys(R.rows)[0]][0], pen = penOf(at), own = laneOf(pen), al = R.where[pen], l = laneWay(R, own, st.flip), i = l.indexOf(pen), rest = Object.keys(R.rows).filter((x) => x !== own).sort((a, b) => (R.where[R.rows[a][0]] !== al) - (R.where[R.rows[b][0]] !== al)), ss = [pen].concat(l.slice(i + 1), l.slice(0, i).reverse(), ...rest.map((x) => laneWay(R, x, !st.flip)));
  return ss.flatMap((s) => R.in[s] || [s]).find((k) => k !== st.open && inTask(R, st, k, t) && now(prodState(R, st, k, t))) || null;
}
// A lookup is navigation only. It never switches the active layer or counts as a feed inspection.
function LookupButton(st) {
  return `<button class="rm-fk" data-act="lookup" aria-label="Find pig or pen" aria-haspopup="dialog">${ic('search', 20, 2.1)}<b>Find</b></button>`;
}
function lookupRows(R, st) {
  const q = st.sheet.q.toUpperCase().replace(/[\s-]/g, ''), rows = [];
  if (!q) return rows;
  // A1 resolves to A01. Keep the longer codes (A10, A11…) within reach as well.
  const penCode = q.replace(/^([A-Z]+)(\d)$/, (_, row, n) => row + '0' + n);
  for (const pen of Object.keys(R.plan.at)) {
    if (pen.startsWith(q) || pen === penCode) rows.push({ key: pen, pen, rank: pen === penCode ? 0 : 1 });
  }
  for (const [key, pig] of Object.entries(R.pigs)) {
    if (!pig.tag || !pigN(R, st, key)) continue;
    const tag = String(pig.tag), short = last4(tag);
    if ((q.length <= 4 ? short : tag).includes(q)) rows.push({ key, pen: penOf(key), tag, slot: pig.slot, rank: q === tag || q === short ? 0 : short.startsWith(q) ? 1 : 2 });
  }
  return rows.sort((a, b) => a.rank - b.rank || a.pen.localeCompare(b.pen) || (a.slot || 0) - (b.slot || 0));
}
function LookupResults(R, st) {                      // who it is, where she stands and how she is: enough to know that she is the right one before the map moves
  if (!st.sheet.q.trim()) { const first = Object.keys(R.pigs).find((k) => R.pigs[k].tag && pigN(R, st, k)); return `<p class="rm-lookup-note">${first ? 'Like ' + last4(R.pigs[first].tag) + ' or ' + penOf(first) : 'Like ' + Object.keys(R.plan.at)[0]}</p>`; }
  const rows = lookupRows(R, st); if (!rows.length) return `<p class="rm-lookup-note">Not in ${R.name}</p>`;
  return rows.slice(0, 40).map(({ key, pen, tag, slot }) => { const f = face(R, st, key); return `<button class="row" data-act="lookupGo" data-a="${key}"><span class="row-p"><b>${tag ? last4(tag) : pen}</b></span><span class="row-t"><b>${tag ? pen + (slot ? ', stall ' + slot : '') : f.lead}</b>${f.words ? `<small>${f.words}</small>` : ''}</span>${marksHTML(f.marks.filter((m) => !m.closed), 3)}${st.pick && st.pick.sel.includes(key) ? `<span class="rm-pk">${ic('tick', 12, 3.2)}</span>` : chev()}</button>`; }).join('');
}
function LookupSheet(R, st) {
  return sheetWrap('Find in ' + R.name, '', `<label class="rm-find">${ic('search', 21, 1.8)}<input data-lookup type="search" placeholder="Pig tag or pen" aria-label="Pig tag or pen" autocomplete="off" enterkeyhint="search" spellcheck="false" autocapitalize="characters"></label><div class="rm-lookup-items" aria-live="polite">${LookupResults(R, st)}</div>`, '');
}
function bindRoomLookup(host, st, send) {
  const input = host.querySelector('[data-lookup]');
  if (!input || input.oninput) return;
  const sheet = input.closest('.rm-sh'), items = sheet.querySelector('.rm-lookup-items'), R = ROOMS[st.room];
  sheet.setAttribute('aria-label', 'Find in ' + R.name);
  input.value = st.sheet.q;
  input.oninput = () => {
    reduce(st, 'find', input.value);
    items.innerHTML = LookupResults(R, st);
    items.scrollTop = 0;
  };
  sheet.onkeydown = e => {
    if (e.isComposing) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); send('sheetX'); }
    if (e.key === 'Enter' && e.target === input) {
      e.preventDefault();
      const rows = lookupRows(R, st);
      if (rows.length === 1 || (rows.length > 1 && rows[0].rank === 0 && rows[1].rank !== 0)) send('lookupGo', rows[0].key);
    }
  };
  input.focus({ preventScroll: true });
}

function reduce(st, type, a) {
  const R = ROOMS[st.room], rec = (s) => st.rec[s] || (st.rec[s] = {}), stamp = () => HM(st.clock++), say = (t, undo, sub, icon) => { st.toast = t; st.tsub = sub || ''; st.ticon = icon || 'tick'; st.tundo = undo || null; st.tid++; }, made = [];
  if (type !== 'unsay') { st.toast = null; st.tundo = null; }            // a notice is said once: the next tap clears it
  const cur = st.open, shut = () => { st.open = null; st.via = null; st.near = null; st.end = null; st.ask = null; st.look = null; st.tab = ''; st.num = null; };
  const open = (s, flip) => { st.again = null; if (flip !== undefined) st.flip = !!flip; st.end = null; st.open = s; st.via = null; st.near = null; st.last = s; st.fresh = false; st.eye = null; st.pos = penOf(s); st.look = null; st.tab = ''; st.ask = null; st.mini = false; st.listed = false; if (inFeed(st) && R.fed[st.pos] && feedOn(st,R.fed[st.pos],s)) { st.seen[s] = 1; st.seen[st.pos] = 1; } };
  const step = (d) => { const g = stepTo(R, st, d); if (!g) return; if (g.end) { const l = laneOf(g.end), k = layKey(st); shut(); st.end = { at: g.end }; (st.walked[k] = st.walked[k] || {})[l] = 1; } else open(g.s, g.flip); st.bz = (st.bz || 0) + 1; st.bzn = !g.end && !(st.view === 'prod' && BYEX.includes(st.task)) && todo(R, st, g.s) ? 2 : 1; };   // one buzz a step, two where an answer waits; in a check by exception none does. The arrows only move. Nothing is marked, and nobody is told what was passed
  const mate = (s, id) => { const n = breedOf(R, st, s).n; rec(s)['m' + n] = { t: stamp(), dose: id, own: st.dose[s] === id }; st.used[id] = (st.used[id] || 0) + 1; st.lastDose = id; st.ask = null; delete st.dose[s]; const b = st.back; if (b && b.s === s) { st.view = b.view; if (b.task) st.task = b.task; st.kind = b.kind || null; st.why = b.why || null; st.back = null; st.tab = 't:breed'; } else if (b && !b.end) st.back = null; };   // recorded, the layer she came from is back under the same card
  const recount = () => { const q = R.reqs[0]; if (q) st.req.bf = Math.min(q.n, Object.keys(st.added).filter((s) => inSample(R, st, s)).length); };   // the sample is the readings that are there
  const addJob = (s, j) => { const o = Object.assign({ id: 'r' + (st.tid++) }, j); (st.added[s] = st.added[s] || []).push(o); made.push([s, o.id]); st.lastJob = o.id; return o.id; };
  const put = (s, k, v) => { const r = rec(s); if (r[k]) v.was = r[k]; r[k] = v; };   // an answer remembers what it took the place of
  const unput = (s, k) => { const r = rec(s), m = r[k]; if (!m) return; if (m.was) r[k] = m.was; else delete r[k]; };                                              // and Undo goes back to that
  const drop = (s, id) => { const ad = st.added[s] || [], i = ad.findIndex((j) => j.id === id), w = rec(s).w;
    if (id[0] === '!') { const x = st.feedx[s]; if (x && x.fault && !(rec(penOf(s)).w || {})[x.fault] && !Object.keys(st.feedx).some((k) => k !== s && st.feedx[k].fault === x.fault)) drop(penOf(s), x.fault); delete st.feedx[s]; }
    else if (id[0] === '=') unput(s, id.slice(1)); else if (w && w[id]) delete w[id]; else if (i >= 0) { ad.splice(i, 1); recount(); } };   // the last thing that was done goes first: the answer, and only then the report itself
  const stay = (id) => { st.tab = 'j:' + id; };   // an answer never turns the card to something else
  switch (type) {
    case 'lookup': if (!st.ask && !st.sheet) st.sheet = { t: 'lookup', q: '' }; return;
    case 'lookupGo': if (!st.sheet || st.sheet.t !== 'lookup' || !lookupRows(R, st).some((x) => x.key === a)) return; st.sheet = null;
      if (st.pick) { if (a.includes('#')) st.inp = penOf(a); st.pos = penOf(a); return st.pick.sel.includes(a) ? undefined : reduce(st, 'stall', a); } if (cur !== a || st.end) open(a); return;   // she is found, and nothing else changes: the job in hand stays
    /* the layers */
    case 'enter': {                                                            // a task is laid over the room. The pen that is open stays open
      clearFilter(st); st.view = 'prod'; st.task = a; st.kind = null; st.back = null; if (st.end) shut(); if (!st.open) { const m = st.at[a]; st.eye = m ? null : st.pos ? [laneOf(st.pos)] : null; st.last = m || null; st.pos = m ? penOf(m) : null; st.again = m && !BYEX.includes(a) && todo(R, st, m) ? m : null; } return; }   // with nothing open it begins at the first pen of the task in the lane she is in: nobody before the one she looked at last is passed over
    case 'exit': st.again = null; if (st.view === 'prod' && (cur || st.last)) st.at[st.task] = cur || st.last; clearFilter(st); st.view = 'walk'; st.kind = null; st.from = ''; st.back = null; return;
    case 'home': say('Not in this prototype', null, 'Home', 'none'); return;
    /* the map */
    case 'turn': st.flip = !st.flip; st.look = null; return;
    case 'scale': st.z = +a; st.near = null; return;                             // two fingers
    case 'near': st.near = a; st.mini = false; return;                           // a row whose stalls are too thin to hit: closer, with nothing opened
    case 'mini': st.mini = a === undefined ? !st.mini : !!+a; return;            // the small map grows, and shrinks again
    case 'look': return; // The map handles the pan, leaving selection alone.
    case 'kind': {
      const one = a && a !== st.kind && !['feed', 'asks'].includes(a) ? Object.keys(R.pens).flatMap((s) => (R.in[s] ? [s].concat(R.in[s]) : [s])).flatMap((s) => ownJobs(R, st, s).filter((x) => x.s === s && isOpen(x.j) && !isRec(x.j) && !x.j.gone && kindOf(x.j) === a)) : [];
      const ended = !!st.end; if (ended) shut(); clearFilter(st); st.kind = (st.kind === a && !ended) || !a ? null : a; st.view = 'walk'; if (one.length === 1) { st.kind = null; open(one[0].s); st.tab = 'j:' + one[0].j.id; return; }   // there is one of them: the key goes there, with no list in between
      if (st.kind === 'feed' && R.feed.length === 1) st.why = R.feed[0].id; return; }   // one change: its amounts are read without another tap
    case 'job': { const i = a.indexOf('|'); open(a.slice(0, i)); st.tab = a.slice(i + 1); st.listed = true; return; }   // from a list to the pig, on that very job
    case 'kinddone': clearFilter(st); st.kind = null; shut(); return;            // the last one of a kind is answered
    case 'pigjob': { const i = a.indexOf('|'); open(a.slice(0, i)); st.tab = a.slice(i + 1); return; }   // from her pen to the pig, on that very job
    case 'why': st.why = a || null; return;
    case 'fed': if (st.fed[a]) delete st.fed[a]; else st.fed[a] = stamp(); return;                      // one tick for the whole change
    case 'feedfor': st.sheet = { t: 'form', act: a, ss: [cur], val: defVals(fieldsOf(ACT(a), R, st, [cur])) }; return;   // this one gets something else: another amount, or no change at all
    /* pens and pigs */
    case 'stall': {
      if(st.pick?.req && !ksOf(R,a).some(k=>sampled(R,st,k))){
        say(inSample(R,st,a)?'Already sampled':'Choose a pig in batch '+R.reqs[0].batch,null,'','none'); return;
      }
      if (st.pick) { const p = st.pick, act = ACT(p.act); if (R.in[a] && !act.pen) { st.inp = a; st.pos = a; return; } if (!act.pen && !fitsPig(act, R.pigs[a], R, st, a)) return; if (p.req && !sampled(R, st, a)) return; if (p.single) { st.sheet = { t: 'form', act: p.act, ss: [a], val: defVals(act), req: p.req }; return; } const i = p.sel.indexOf(a); if (i < 0) p.sel.push(a); else p.sel.splice(i, 1); return; }
      if (cur === a && !st.end) { if(a!==penOf(a)){ open(penOf(a)); return; } shut(); return; } if (st.via === a) { st.via = null; st.open = a; st.tab = ''; return; }       // a second tap on the pen itself opens the pen
      open(a); return; }
    case 'tab': st.tab = a; st.ask = null; return;                              // another of her things, on the same card
    case 'next': step(1); return;
    case 'back': step(-1); return;
    case 'go': { const w = st.end && ways(R, st).find((x) => x.id === a); if (w) open(w.s, w.flip); return; }
    case 'close': if (cur && !st.end && !st.listed && cur !== penOf(cur) && R.in[penOf(cur)]) { open(penOf(cur)); return; } st.z = 0; shut(); return;   // one cross, one level up: from a pig to her group pen, from a pen to the room. Who was opened from a list goes back to that list
    case 'out': st.inp = null; return;                                         // while pigs are picked: out of a group pen again
    case 'untag': { const { s, j } = jobAt(R, st, cur, a); if (!j || !activeTag(j)) return; stay(a); const r = rec(s); r.w = r.w || {}; r.w[a] = { done: true, removed: true, ans: wellWord(j), t: stamp() }; st.lastJob = a; return; }   // she is well again: the watch ends, and only here
    case 'tick': { const { s, j } = jobAt(R, st, cur, a); stay(a); const r = rec(s); r.w = r.w || {}; r.w[a] = { done: true, ans: VERB[kindOf(j || { k: 'note' })] || 'Done', t: stamp() }; st.lastJob = a; return; }
    case 'how': { const [id, v] = a.split('|'), r = rec(jobAt(R, st, cur, id).s); stay(id); r.w = r.w || {}; r.w[id] = { ans: v, done: GOODS.includes(v), t: stamp() }; st.lastJob = id; return; }
    case 'untick': { const o = (st.rec[cur] || {}).once; if (o && o.job === a) unput(cur, 'once'); drop(jobAt(R, st, cur, a).s, a); return; }                         // a record made here today is taken back
    /* the answers */
    case 'heat': case 'ret': case 'preg': if ((type === 'preg' && R.pigs[cur].prod.in) || (rec(cur)[type] || {}).a === a) return; put(st.open, type, { a, t: stamp(), days: 3 }); return;
    case 'pdays': { const r = rec(st.open); if (r.preg) r.preg.days = Math.max(1, Math.min(14, r.preg.days + (+a))); return; }
    case 'once': { const s = st.open, p = R.pigs[s]; if (litter(p)) { const P = procOf(R, st, s); if (!P.on.length) return; const o = rec(s).once, some = o && o.few ? { n: o.n, few: o.few, why: o.why } : { n: litOf(R, st, s), few: 0 }; put(s, 'once', Object.assign({ t: stamp(), jobs: P.done.concat(P.on) }, some)); } else rec(s).once = { t: stamp() }; return; }   // one tap records every job that is on, for every piglet
    case 'item': if (st.off[a]) delete st.off[a]; else st.off[a] = 1; return;   // a job that is not done today. It stays off at the next crate, where it can be seen, until it is put on again
    case 'all': { const t = stamp(); R.in[cur].forEach((k) => { const x = prodState(R, st, k); if (x.job === 'once' && now(x)) rec(k).once = { t, by: 'all' }; }); return; }   // the whole group pen at once
    case 'far': { const r = rec(st.open), f = farOf(R, st, st.open); if (a === 'start') r.far = { t: stamp(), born: 0 }; else if (a === 'end') r.far = Object.assign({}, f, { end: stamp() }); else if (a === 'go') r.far = Object.assign({}, f, { end: '' }); else r.far = Object.assign({}, f, { born: Math.max(0, Math.min(30, f.born + (+a))) }); return; }
    case 'undo': if (a === 'all') R.in[cur].forEach((k) => { if ((rec(k).once || {}).by === 'all') delete rec(k).once; });   // what was recorded for one pig alone stays
      else if (a === 'feed') drop(cur, '!feed');
      else { const s = st.open, r = rec(s), m = r[a]; if (a === 'once' && m && m.job) drop(s, m.job); if (m && m.dose) { st.used[m.dose] = Math.max(0, (st.used[m.dose] || 0) - 1); if (st.labels[m.dose] && !st.used[m.dose] && !m.own && !Object.values(st.dose).includes(m.dose)) delete st.labels[m.dose]; if (m.own || ['', 'other'].includes(doseAsk(R, st, s, m.dose))) st.dose[s] = m.dose; } unput(s, a); if (a === 'heat' && st.view === 'prod' && st.task === 'breed' && isHeat(R.pigs[s])) { const b = st.back && st.back.s === s ? st.back : null; st.view = b ? b.view : 'prod'; st.task = b ? b.task : 'heat'; st.kind = b ? b.kind || null : null; st.why = b ? b.why || null : null; st.back = null; } } return;   // a sow who is not in heat after all goes back to the heat check
    /* breeding */
    case 'breed': { if (a !== 'all' && st.open) { st.tab = 't:breed'; st.ask = null; return; }   // she is bred on the card that is open. The heat check stays where it is
      const all = a === 'all', s = all ? endInfo(R, st).ready[0] : a || st.open; if (!s) return; if (!all && st.view === 'prod' && st.task === 'breed') { if (s !== cur) open(s); st.tab = 't:breed'; return; } st.back = { view: st.view, task: st.task, kind: st.kind, why: st.why, s: all ? '' : s, end: all ? st.end : null }; st.view = 'prod'; st.task = 'breed'; st.kind = null; st.why = null; open(s); return; }
    case 'mate': { const s = st.open, id = a || offered(R, st, s); if (id) mate(s, id); return; }                                          // the dose on the card was read there: one tap
    case 'dose': st.ask = null; st.sheet = { t: 'dose', s: st.open, q: '' }; return;
    case 'find': if (st.sheet) st.sheet.q = a; return;
    case 'setdose': { const s = st.sheet ? st.sheet.s : st.open; st.dose[s] = a; st.sheet = null; const why = doseAsk(R, st, s, a); if (why) { delete st.dose[s]; st.ask = { s, id: a, why, by: 'dose' }; } return; }   // picked by hand: it is asked about only when it is past its date or too close to her
    case 'scan': st.ask = null; st.sheet = { t: 'scan', s: st.open || st.sheet.s }; return;
    case 'scanned': { const s = st.sheet ? st.sheet.s : st.open, why = doseAsk(R, st, s, a); st.sheet = null; if (!why) mate(s, a); else if (why === 'new') st.sheet = { t: 'label', s, id: a, val: { boar: '', breed: '' } }; else st.ask = { s, id: a, why, by: 'scan' }; return; }   // the scan is the confirmation
    case 'newdose': { const s = st.sheet.s, why = doseAsk(R, st, s, a); st.sheet = null; if (why === 'new') st.sheet = { t: 'label', s, id: a, by: 'dose', val: { boar: '', breed: '' } }; else if (why) st.ask = { s, id: a, why, by: 'dose' }; else st.dose[s] = a; return; }   // typed by hand it is chosen, like one picked from the list. Only a scan is the confirmation
    case 'use': if (!st.ask) return; if (st.ask.by === 'dose' && st.ask.why !== 'gone') { st.dose[st.ask.s] = st.ask.id; st.ask = null; } else mate(st.ask.s, st.ask.id); return;   // from the list it is chosen, a scan records
    case 'resume': { const b = st.back; if (!b) return; st.back = null; st.view = b.view; if (b.task) st.task = b.task; if (b.end) { shut(); st.end = b.end; st.pos = penOf(b.end.at); return; } open(b.s); if (b.view === 'prod') step(1); return; }   // back to where she came from, on to the next one there
    case 'nextup': { const s = nextReady(R, st); if (st.back && !st.back.end) st.back = null; if (s) open(s); return; }
    /* Record */
    case 'record': st.sheet = { t: 'record', s: cur }; return;
    case 'act': { const sh = st.sheet, [id, pre] = String(a).split('|'), act = ACT(id), s = sh ? sh.s : cur; if (!act) return;
      if (act.go) { st.sheet = null; if (id === 'breednow') { put(s, 'heat', { a: 'in', t: stamp() }); st.tab = 't:heat'; return; } rec(s).extra = breedOf(R, st, s).n + 1; st.tab = 't:breed'; return; }
      const preset = (ss) => pre ? { [(fieldsOf(act, R, st, ss).find((f) => f.o && f.o.includes(pre)) || { id: 'to' }).id]: pre } : {};
      if (s && (act.pen || R.pigs[s])) { const ss = [act.pen ? penOf(s) : s], fs = fieldsOf(act, R, st, ss), val = Object.assign(defVals(fs), preset(ss)); st.sheet = { t: 'form', act: id, ss, val, from: sh ? 'record' : '' }; if (id === 'condition' && pre && fs.length === 1) reduce(st, 'save'); return; }   // what she sees on one pig is recorded with one tap
      const inp = s && R.in[s] ? s : null; shut(); st.inp = inp; st.sheet = null; st.pick = { act: id, sel: [], val: pre ? { what: pre } : undefined }; return; }                     // what comes first, then the pigs on the map
    case 'more': { const sh = st.sheet, inp = st.inp; st.pick = { act: sh.act, sel: sh.ss.slice(), val: sh.val }; st.sheet = null; shut(); st.inp = ACT(sh.act).pen ? null : inp; return; }   // one pig was open and it turns out to be several
    case 'pickGo': if (st.pick && st.pick.sel.length) { const fs = fieldsOf(ACT(st.pick.act), R, st, st.pick.sel), val = Object.assign(defVals(fs), st.pick.val || {}); fs.forEach((f) => { if (f.step) val[f.id] = Math.max(f.min, Math.min(f.max, val[f.id])); }); st.sheet = { t: 'form', act: st.pick.act, ss: st.pick.sel.slice(), val }; if (st.pick.act === 'condition' && fs.length === 1 && formOk(fs, val)) reduce(st, 'save'); } return;   // what was set for the first pen may be more than the next one holds
    case 'pickAll': { const p = st.pick, act = ACT(p.act), ks = (R.in[st.inp] || []).filter((k) => fitsPig(act, R.pigs[k], R, st, k)), on = ks.every((k) => p.sel.includes(k)); p.sel = on ? p.sel.filter((k) => !ks.includes(k)) : [...new Set(p.sel.concat(ks))]; return; }
    case 'pickX': st.pick = null; st.inp = null; return;
    case 'req': if ((st.req.bf || 0) >= R.reqs[0].n) return; shut(); st.sheet = null; st.pick = { act: 'backfat', single: true, req: true, sel: [] }; return;
    case 'ask': if (st.asks[a]) delete st.asks[a]; else st.asks[a] = stamp(); return;
    case 'opt': { const sh = st.sheet; if (!sh) return; const i = a.indexOf('|'), k = a.slice(0, i), v = a.slice(i + 1); sh.val[k] = v; if (k === 'med') sh.val.dose = MED[v] || sh.val.dose; return; }
    case 'step': { const sh = st.sheet; if (!sh) return; const [k, d] = a.split('|');
      const f = fieldsOf(ACT(sh.act), R, st, sh.ss).find((x) => x.id === k); sh.val[k] = Math.round(Math.max(f.min, Math.min(f.max, sh.val[k] + f.step * (+d))) * 100) / 100; return; }
    case 'key': { const sh = st.sheet; if (!sh) return; if (sh.t === 'label') { sh.val.boar = a === 'del' ? sh.val.boar.slice(0, -1) : (sh.val.boar + a).slice(0, 4); return; }
      if (sh.t !== 'form') return; const f = fieldsOf(ACT(sh.act), R, st, sh.ss).find((x) => x.pad); if (!f) return; let v = sh.val[f.id];
      if (a === 'del') v = v.slice(0, -1); else if (a === '.') { if (f.dec && v && !v.includes('.')) v += '.'; } else if (v.includes('.') ? v.split('.')[1].length < f.dec : v.length < 3) v = (v === '0' ? '' : v) + a;
      sh.val[f.id] = v; return; }
    case 'sheetBack': st.sheet = st.sheet && st.sheet.from === 'record' ? { t: 'record', s: st.open || st.sheet.ss[0] } : null; return;   // Back = up a level
    case 'sheetX': st.sheet = null; return;
    case 'phase': if (st.sheet) st.sheet.phase = a; return;                                                                       // a held frame of the hold (the sheets)
    case 'save': { const sh = st.sheet; if (!sh) return;
      if (sh.t === 'label') { if (sh.val.boar.length !== 4 || !sh.val.breed) return; st.labels[sh.id] = { boar: sh.val.boar, breed: sh.val.breed }; st.sheet = null; if ((R.pigs[sh.s].kin || []).includes(sh.val.boar)) st.ask = { s: sh.s, id: sh.id, why: 'kin', by: sh.by || 'scan' }; else if (sh.by) st.dose[sh.s] = sh.id; else mate(sh.s, sh.id); return; }   // a new label is asked about once and then known
      const t = stamp(), act = ACT(sh.act), v = sh.val, fs = fieldsOf(act, R, st, sh.ss), f0 = fs.find((f) => f.id !== 'n') || fs[0], val = fmtVal(f0, v[f0.id]); if (!formOk(fs, v)) return;
      const whole = act.id === 'feedadj' ? Object.keys(R.in).filter((c) => { const l = R.in[c].filter((k) => !goneOf(st, k)); return R.fed[c] && l.length && l.every((k) => sh.ss.includes(k)); }) : [];   // all pigs of a pen are one row, the pen's; a pig with an amount of her own keeps her own row
      whole.concat(sh.ss.filter((s) => !whole.includes(penOf(s)) || (s.includes('#') && (ownRow(feedOf(R, st, s)) || (st.added[s] || []).some((j) => j.dev))))).forEach((s) => { const r = rec(s), many = !!(R.pigs[s] || {}).n, all = many && v.n >= pigN(R, st, s);
        const same2 = ['condition', 'litsick'].includes(act.id) && walkJobs(R, st, s).find((j) => activeTag(j) && !j.dev && !!j.lit === (act.id === 'litsick') && j.title.split(' · ')[0] === v.what);
        if (same2) st.tab = 'j:' + same2.id;                                      // she is watched for this already: her card opens on it
        else if (act.id === 'condition') addJob(s, { k: 'watch', ans: 'New', mine: 1, t, care: 'Monitor', title: v.what + ' · day 1', desc: many ? v.n + ' of ' + pigN(R, st, s) + ' pigs' : 'Seen today' });
        else if (act.id === 'litsick') addJob(s, { k: 'watch', ans: 'New', mine: 1, lit: 1, t, care: 'Monitor', title: v.what + ' · day 1', desc: plural(v.n, 'piglet') });
        else if (act.id === 'count') { const d = litOf(R, st, s) - v.n; if (d) addJob(s, { k: 'other', t, pl: d, title: 'Counted ' + plural(v.n, 'piglet'), desc: 'You', kf: act.f, ki: act.i }); }
        else if (act.id === 'procfew') { const n0 = litOf(R, st, s), P = procOf(R, st, s), gone2 = ['Dead', 'Not here'].includes(v.why), o0 = rec(s).once, n = Math.min(v.n, n0, o0 && o0.few ? o0.n : n0); const out = gone2 && n0 > n ? n0 - n : 0, job = out ? addJob(s, { k: 'other', t, pl: out, title: plural(out, 'piglet') + ' ' + v.why.toLowerCase(), desc: 'You', kf: act.f, ki: act.i }) : ''; put(s, 'once', { t, jobs: P.done.concat(P.on), n, few: gone2 ? 0 : n0 - n, out, why: v.why, job }); }   // the piglets that are gone and the jobs of the others are one record: Undo takes both
        else if (act.id === 'fault') addJob(s, { k: 'fault', title: v.dev + ' ' + v.how.toLowerCase(), desc: 'Reported ' + t + ' · you' });
        else if (act.id === 'note') addJob(s, { k: 'note', title: v.text, desc: 'You · ' + t, ini: 'Y' });
        else if (act.id === 'heatseen') { const key = isHeat(R.pigs[s]) ? 'heat' : 'ret'; made.push([s, '=' + key]); put(s, key, { a: key === 'heat' ? (v.a === 'In heat' ? 'in' : 'signs') : v.a === 'In heat' ? 'returned' : 'signs', t }); }
        else if (act.id === 'returned') { made.push([s, '=ret']); put(s, 'ret', { a: v.a === 'Returned' ? 'returned' : 'signs', t }); }
        else if (act.id === 'feedadj') { const pct = pctOf(R, st, s, v.v); addJob(s, { k: 'watch', dev: 1, t, day: v.v * 2, pct, days: v.days === 'Until changed' ? 'until changed' : 'for ' + v.days, title: 'Feed ' + kgTxt(v.v) + ' kg × 2' + (many || R.in[s] ? ' each' : ''), desc: (pct ? pctTxt(pct) + ' · ' : '') + (v.days === 'Until changed' ? 'until changed' : 'for ' + v.days) }); }       // a one-pig deviation is watched, never a step of the walk
        else if (act.id === 'nofeed') { st.feedx[s] = { why: v.why, t }; if (v.why === 'Feeder broken') { const had = walkJobs(R, st, penOf(s)).find((j) => isOpen(j) && kindOf(j) === 'fault' && /^Feeder/.test(j.title)); if (!had || Object.values(st.feedx).some((x) => x.fault === had.id)) st.feedx[s].fault = had ? had.id : addJob(penOf(s), { k: 'fault', title: 'Feeder not working', desc: 'Reported ' + t + ' · you' }); } made.push([s, '!feed']); }
        else if (act.id === 'pigdeath') addJob(s, { k: 'other', t, pl: v.n, title: plural(v.n, 'piglet') + ' dead · ' + v.cause, desc: 'You', kf: act.f, ki: act.i });
        else addJob(s, { k: KIND[act.id] ? act.id : 'other', t, title: act.id === 'treat' ? v.med + ' ' + v.dose + ' mL' : many && v.n ? act.n + ' · ' + plural(v.n, 'pig') + ' · ' + val : act.n + (f0.o ? ' · ' + val : ' ' + val), desc: 'You', kf: act.f, ki: act.i, less: many && v.n ? v.n : 0,
          bad: f0.hi && (+v[f0.id] > f0.hi || +v[f0.id] < f0.lo) ? (act.id === 'temp' ? (+v[f0.id] >= 40 ? 'Fever' : +v[f0.id] > f0.hi ? 'Above normal' : 'Too low') : +v[f0.id] > f0.hi ? 'Above normal' : 'Below normal') : '',
          gone: many && !all ? '' : act.id === 'death' ? 'Dead' : act.id === 'move' ? 'Moved to ' + v.to : '', lost: act.id === 'abort' && v.a === 'Aborted' ? 'Aborted' : '' }); });
      recount();                                                                 // a sample request fills itself as the readings come in
      const s0 = sh.ss[0], one = !st.pick && sh.ss.length === 1 && cur === s0; // Adding a Watch tag is an interruption. Leave the current production answers in place.
      if (one && st.view !== 'prod' && ['condition', 'litsick', 'fault', 'note'].includes(act.id) && made.length) st.tab = 'j:' + made[0][1];
      if (one && goneOf(st, s0)) st.tab = '';      // she is dead or gone: the card opens on that
      if (one && ['heatseen', 'returned', 'abort'].includes(act.id) && made.length) st.tab = 't:' + (isHeat(R.pigs[s0]) ? 'heat' : 'ret');      // what was seen is an answer to that check, and shows as one
      const shown = one && made.length && (() => { const sh2 = st.sheet; st.sheet = null; const h = PenCard(R, st); st.sheet = sh2; return made.every(([, id]) => h.includes(`data-act="untick" data-a="${id}"`) || h.includes(`data-act="undo" data-a="${id.replace(/^[=!]/, '')}"`)); })();   // a card that shows the record with its Undo is the confirmation
      if (!shown && act.id !== 'procfew' && (made.length || !['condition', 'litsick'].includes(act.id))) say(f0.pad ? act.n + ' ' + val : (act.id === 'condition' ? v.what : act.n) + ' recorded', made.length ? made.slice() : null, sh.ss.length > 1 ? sh.ss.length + (act.pen || (R.pigs[s0] || {}).n ? ' pens' : ' pigs') : whoIs(R, s0, st));
      if (st.pick && !st.pick.single) { st.pick = null; st.inp = null; } if (st.pick && sh.req && st.req.bf >= R.reqs[0].n) st.pick = null;
      st.sheet = null; return; }
    case 'finish': if (curTask(R, st)) st.sheet = { t: 'finish' }; return;
    case 'finishGo': { delete st.at[st.task]; const t = stamp(), task = curTask(R, st), home = st.from === 'home'; unmarked(R, st).forEach((s) => { rec(s)[task.id] = { a: 'no', t, by: 'finish' }; });
      shut(); st.fin[task.id] = t; st.sheet = null; st.view = 'walk'; st.from = ''; st.back = null; if (home) say('Not in this prototype', null, 'Home', 'none'); else say(task.said); return; }   // it ends in the walk; a task that was opened from Home ends there
    case 'hush': return;                                                       // a tap on the notice puts it away
    case 'unsay': { const l = st.tundo || []; l.forEach(([s, id]) => drop(s, id)); st.tundo = null; st.toast = null; if (l.length) say('Taken back', null, '', 'none'); return; }   // the notice's Undo takes back the record it has just said
    case 'profile': if(st.open&&R.pigs[st.open])st.sheet={t:'animal'}; return;
    case 'time': st.clock = T(a); return;                                       // the clock moves on (the flows)
  }
}

/* ---------- render: one function per part ---------- */
const tile = (i, f, cls, must) => `<span class="rm-tl${cls ? ' ' + cls : ''}"${f ? ` data-f="${f}"` : ''}${must ? ' data-must' : ''}>${ic(i, 18)}</span>`;   // must = solid: it has to be done
const arrow = (d, z, w) => `<svg class="ch" width="${z || 14}" height="${z || 14}" viewBox="0 0 24 24" stroke-width="${w || 2.4}" aria-hidden="true"><path d="${IC[d]}"/></svg>`;
const chev = () => arrow('right');
const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many || one + 's');
const whoIs = (R, s, st) => { const p = R.pigs[s]; return !p ? s : p.n ? s + ' · ' + plural(pigN(R, st, s), 'pig') : last4(p.tag) + ' · ' + penOf(s); };
const nth = (n) => n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th');
const facing = (R, st) => ({ far: st.flip ? R.near : R.far, near: st.flip ? R.far : R.near });
const across = (R, st) => { const a = R.alleys.map((_, i) => i); return st.flip ? a.reverse() : a; };   // the aisles as they are drawn, left to right
const FX = { off: ['health', 'Eye'], more: ['routine', 'aUp'], less: ['routine', 'aDown'], held: ['routine', 'hold'], not: ['bad', 'bang'] };   // what is different about her feed, as a mark
/* ---------- the pens: one face for every pen and pig, on the map, inside a group pen and in Find ----------
   Line 1: who stands there on the left, the pen's code on the right, the walk's marks between them. A pen of many is known by its code, so there the code leads and the number stands on the right.
   Line 2: her status, always. In the walk where she is in production, in a task what that task wants to know, and then what was found or recorded today. */
const inkOfJob = (j) => j.dev ? 'feed' : j.k === 'treat' ? 'dose' : j.k === 'other' ? 'note' : kindOf(j);
const iconOf = (j) => j.dev ? 'Feed' : j.ki || (KIND[inkOfJob(j)] || KIND.other).i;
const mark = (kind, icon, closed) => `<span class="rm-token" data-kind="${kind}"${closed ? ' data-closed' : ''}>${ic(icon, 14, 2.2)}${closed ? `<i>${ic('tick', 9, 4)}</i>` : kind === 'bad' ? `<i>${ic('bang', 9, 4)}</i>` : ''}</span>`;   // one small tile a kind: the same on a pen, on a tab, on the keys of the walk and in Record. What was done keeps its own sign and gets a tick, so it says what was done and not that she was looked at
const feedHere = (R, st, s) => { const f = feedOf(R, st, s); return f && (!s.includes('#') || ownRow(f)) ? f : null; };   // the feed change a pen is on. A pig in a pen has one only when she gets something else
function marksOf(R, st, s) {                         // what the walk has here, the gravest first: what needs someone after it was recorded, a birth under way, each kind that is still open once, her feed, and last what was done or recorded today with its own sign: [{ kind, icon, closed }]
  const l = s.includes('#') ? ownJobs(R, st, s).map((x) => x.j) : jobsAt(R, st, s), mine = l.filter((j) => !j.gone && ofKind(st, j)), out = [], add = (kind, icon, closed) => { if (!out.some((m) => m.icon === icon && !m.closed === !closed)) out.push(closed ? { kind, icon, closed: 1 } : { kind, icon }); }, f = !st.kind || st.kind === 'feed' ? feedHere(R, st, s) : null, no = f && f.x === 'not', fed = f && !no && st.fed[f.c.id];
  mine.filter((j) => isRec(j) && ill(j)).forEach((j) => add('bad', iconOf(j))); if (no) add('bad', 'Feed');
  if (st.kind !== 'feed') mine.filter(isOpen).sort((a, b) => urg(a) - urg(b)).forEach((j) => add(j.k === 'far' ? 'production' : deferred(j) ? 'bad' : inkOfJob(j), iconOf(j)));
  const own = f && f.own && !f.up; if (f && !no && !fed && !own) add('feed', inFeed(st) && f.x ? FX[f.x][1] : 'Feed');      // a pig that got her own amount today has no change left to make
  mine.filter((j) => !isOpen(j) && (isRec(j) ? !ill(j) : j.ans || j.done)).reverse().forEach((j) => add(inkOfJob(j), iconOf(j), 1)); if (fed || own) add('feed', 'Feed', 1);
  return out;
}
const recWord = (j) => { const k = kindOf(j); return j.dev ? j.title.replace('Feed ', '') : isRec(j) ? (k === 'temp' ? j.title.replace('Temperature ', '') + (j.bad ? ', ' + j.bad.toLowerCase() : '') : k === 'treat' ? j.title.split(' ')[0] + ' given' : j.title.split(' · ')[0]) : deferred(j) ? (j.ans === 'Not yet' ? 'Not fixed yet' : 'Dose not given') : isOpen(j) ? j.title.split(' · ')[0] + (k === 'watch' ? ', seen today' : '') : { fault: 'Fault fixed', dose: 'Dose given', note: 'Note done' }[k] || saidOf(j); };   // what was done or recorded here today, in the words that fit on a pen
function saidToday(R, st, s) {                       // the last thing that was done or recorded about her today, first what still needs someone: [colour, words]
  const f = feedHere(R, st, s); if (f && f.x === 'not') return ['bad', 'Feed not changed'];
  const mine = (st.added[s] || []).map((j) => j.id), l = ownJobs(R, st, s).map((x) => x.j).filter((j) => !j.gone && !j.lost && !j.pl && j.k !== 'far' && (mine.includes(j.id) || j.ans || j.done)), at = (j) => j.t || (/\d\d:\d\d/.exec(j.desc) || [''])[0], j = l.slice().reverse().sort((a, b) => (ill(b) || deferred(b)) - (ill(a) || deferred(a)) || (at(a) < at(b)) - (at(a) > at(b)))[0];
  return j ? [ill(j) || deferred(j) ? 'bad' : 'fact', recWord(j)] : null;
}
function badIn(R, st, l) {                           // what still needs someone among the pigs of a pen, as a count: [colour, words]
  const w = l.map((k) => saidToday(R, st, k)).filter((x) => x && x[0] === 'bad').map((x) => /°C, /.test(x[1]) ? x[1].replace(/.*°C, /, '') : x[1][0].toLowerCase() + x[1].slice(1)); return w.length ? ['bad', w.filter((x) => x === w[0]).length + ' ' + w[0]] : null;
}
function kindIn(R, st, l) {                          // several things of the kind in hand in one pen: how many there are, and how they stand. No single medicine speaks for the others
  const k = st.kind, no = l.filter(deferred).length, n = l.filter((j) => isOpen(j) && !deferred(j)).length, one = KNAME[k].toLowerCase(), said = k === 'dose' ? 'given' : k === 'fault' ? 'fixed' : 'done';
  return k === 'watch' ? (n ? n + ' to watch' : 'None to watch') : no ? no + ' not ' + said + (n ? ', ' + n + ' left' : '') : n === l.length ? plural(n, one) : n ? n + ' of ' + l.length + ' left' : 'All ' + l.length + ' ' + said;
}
function sumFound(R, st, l) {                        // what was found among the pigs of a pen, the gravest: [colour, words]
  const all = l.map((k) => floorResult(R, st, k)), rs = all.filter((x) => x && x[0] !== 'seen'); if (!rs.length) return null; if (rs.length === l.filter((k) => !goneOf(st, k)).length && same(rs.map((x) => x[1]))) return rs[0];
  const hit = ['Ready to breed', 'In heat'].map((w) => [rs.filter((x) => x[1] === w).length, w]).find((x) => x[0]); if (hit && !rs.some((x) => x[0] === 'no')) return ['done', hit[0] + ' ' + hit[1].toLowerCase()];
  const c = ['no', 'wait', 'done'].find((k) => rs.some((x) => x[0] === k)), of = rs.filter((x) => x[0] === c).map((x) => x[1].replace(/ (in )?\d+ d$/, '').replace(/^Signs of heat$/, 'With signs')), w = of.slice().sort((a, b) => of.filter((x) => x === b).length - of.filter((x) => x === a).length)[0]; return [c, of.filter((x) => x === w).length + ' ' + w[0].toLowerCase() + w.slice(1)];
}
const jobWord = (j) => deferred(j) ? (j.ans === 'Not yet' ? 'Not fixed yet' : j.ans) : !isOpen(j) ? saidOf(j) : kindOf(j) === 'note' ? j.title.split('. ')[0] : j.title;   // a job in the words that fit on a pen
function dueWords(R, st, s, t, ps) {                 // what helps before the answer: when heat is expected, the day of a check. It says that it is due, never what the job is called: that stands once, on the card
  const p = R.pigs[s]; if (['mate', 'far'].includes(ps.job) || t.kinds[0] === 'once' || R.in[s]) return ps.w;
  if (t.id === 'heat') return p.last || ps.forecast || p.fact; return p.bred ? 'Check due · day ' + p.bred : ps.w; }
function face(R, st, s) {                            // { lead, words, c: its colour, hi: white in the walk, oth: not in what is in hand, today: expected today, marks, lit }
  const p = R.pigs[s], g = R.in[s], many = g || (p && p.n), t = st.view === 'prod' ? curTask(R, st) : null, marks = marksOf(R, st, s), hi = marks.some((m) => !m.closed && m.kind !== 'bad' && (m.kind !== 'feed' || inFeed(st)));      // white = something to do at this pen. A feed change is one tick for the batch, so its pens only carry the bowl until Feed is in hand
  const lead = many ? plural(headOf(R, s, st), 'pig') : p && !goneOf(st, s) ? last4(p.tag) : p ? (litOf(R, st, s) ? 'No sow' : 'Empty') : 'Empty', lit = p && (farOf(R, st, s) || litter(p)) ? plural(litOf(R, st, s), 'piglet') : '';
  if (!p && !g) return { lead, words: '', c: 'empty', hi, marks, lit }; if (many ? !headOf(R, s, st) : goneOf(st, s) && !litOf(R, st, s)) return { lead: 'Empty', words: g ? same(g.map((k) => goneOf(st, k))) || '' : goneOf(st, s), c: 'empty', hi: hi && !g, marks: marks.filter((m) => !m.closed), lit: '', oth: t && 1 }; const base = { lead, marks, lit, c: 'fact', hi };
  if (st.pick) return Object.assign(base, { words: walkWords(R, st, s), hi: !!st.pick.req && ksOf(R, s).some((k) => sampled(R, st, k)), marks: [] });
  if (t) { if (!ksOf(R, s).some((k) => inTask(R, st, k, t))) return Object.assign(base, { words: walkWords(R, st, s), oth: 1, hi: false });
    const ps = prodState(R, st, s, t), bred = t.id === 'heat' && p && floorResult(R, st, s), b = bred && bred[1] === 'Bred today', sum = g && !BYEX.includes(t.id) && ps.did && ps.left ? sumFound(R, st, g) : null, heads = sum && sum[0] !== 'done' ? sum[1] : sum ? ps.did + ' of ' + (ps.did + ps.left) + ' done' : '';
    return Object.assign(base, { c: b ? 'done' : ps.later ? 'later' : ps.c, words: b ? bred[1] : ps.c === 'due' ? (g && BYEX.includes(t.id) ? same(g.filter((k) => inTask(R, st, k, t)).map((k) => dueWords(R, st, k, t, prodState(R, st, k, t)))) || ps.w : dueWords(R, st, s, t, ps)) : ps.c === 'late' && t.id === 'preg' && p ? 'Check ' + p.prod.late + ' d late' : ps.job === 'heat' && ps.c === 'done' && !giltWaits(p) && p ? 'Ready to breed' : ps.w, today: ps.c === 'due' && t.id === 'heat' && !!p && p.prod.due === 0 ? 'Heat' : ps.on ? 'now' : '', lit: lit || heads, hi: false }); }
  if (inFeed(st)) { const f = feedOf(R, st, s), on = f && feedOn(st, f.c); return Object.assign(base, on ? { words: f.x === 'not' ? 'Not changed' : f.c.diet ? f.amt[0].toUpperCase() + f.amt.slice(1) : f.amt + (many ? ' each' : ''), hi: !st.fed[f.c.id] && !(f.own && !f.up), c: f.x === 'not' ? 'bad' : 'fact' } : { words: walkWords(R, st, s), oth: 1, hi: false }); }
  if (st.kind) { const l = (s.includes('#') ? ownJobs(R, st, s).map((x) => x.j) : jobsAt(R, st, s)).filter((j) => !isRec(j) && ofKind(st, j)), j = l.find(isOpen) || l[0]; return Object.assign(base, { words: g && l.length > 1 ? kindIn(R, st, l) : j ? jobWord(j) : walkWords(R, st, s), oth: !j, c: !j ? 'fact' : l.some(deferred) ? 'bad' : isOpen(j) ? 'fact' : 'done' }); }
  const said = g ? sumFound(R, st, g) : floorResult(R, st, s), rec = (g && badIn(R, st, g)) || saidToday(R, st, s), f = rec && rec[0] === 'bad' ? rec : said && said[0] !== 'seen' ? said : rec, far = p && farOf(R, st, s); return Object.assign(base, { words: (f ? f[1] : walkWords(R, st, s)) || '', c: f ? f[0] : 'fact', today: far && !far.end && !goneOf(st, s) ? 'now' : '' });      // what was found or recorded today shows in every layer
}
function floorResult(R, st, s) {                     // what was found about her today, in the words of the pen: [colour, words]
  const r = rget(st, s); if (goneOf(st, s) && !litOf(R, st, s)) return null;      // the stall of a sow who is gone says that, not what she was
  if (r.m3 || r.m2 || r.m1) return ['done', 'Bred today'];
  if (r.preg) return r.preg.a === 'yes' ? ['done', 'Pregnant ' + R.pigs[s].bred + ' d'] : r.preg.a === 'no' ? ['no', 'Not pregnant'] : ['wait', 'Recheck in ' + r.preg.days + ' d'];
  if (r.ret || r.heat) { const a = (r.ret || r.heat).a; return { signs: ['wait', 'Signs of heat'], in: ['done', giltWaits(R.pigs[s]) ? 'In heat' : 'Ready to breed'], returned: ['no', 'Back in heat'], no: ['seen', 'No heat seen'] }[a] || null; }
  if (r.once || r.far) { const t = prodState(R, st, s); return t.c === 'wait' ? [t.c, t.w] : ['done', walkWords(R, st, s)]; }
  return null;
}
/* a pen is as wide as the phone lets it be: on a small phone, or in a row across the end, its status takes the shorter of two wordings */
const shortOf = (w) => w.replace(/^Moved to /, 'To ').replace(/^Sow moved to .*/, 'Sow moved out').replace('Drinker not working', 'Drinker fault').replace('Returned to heat', 'Back in heat').replace(/^Heat due /, 'Heat ').replace('Feed not changed', 'Not changed').replace(', seen today', ', today').replace(', above normal', ', high').replace(/^(Mating \d+) at /, '$1 · ').replace('Signs · next ', 'Signs · ').replace('Preg check in ', 'Check in ').replace(/^Collected (\d+) d ago/, 'Collected $1 d');
const tinyOf = (w) => shortOf(w).replace(/^Check due · day \d+/, 'Check due').replace('Pregnant ', 'Preg. ').replace('Not pregnant', 'Not preg.').replace(/^Recheck in /, 'In ').replace('Signs of heat', 'Signs').replace('Off feed · day ', 'Off feed ').replace(' · day ', ' d').replace('No heat seen', 'No heat').replace('Ready to breed', 'To breed').replace(/ late \d+ .*/, ' late').replace(/^Bred · \d matings?$/, 'Bred');
const wordsFor = (w, width) => width < 90 || (width < 130 && shortOf(w).length > 15) ? tinyOf(w) : width < 150 ? shortOf(w) : w.replace(/^Moved to /, 'To ').replace(/^Sow moved to .*/, 'Sow moved out');
const marksHTML = (l, max) => l.length ? `<span class="pen-m">${l.slice(0, max).map((m) => mark(m.kind, m.icon, m.closed)).join('')}</span>` : '';
function stallPlan(R, st, s) {                       // the stalls inside a pen, at their places: who is found, who still waits, and at which one a fault is
  if (!R.pens[s].t.stalls) return '';
  const cells = innerWay(R, s, st.flip).map((k) => { const f = face(R, st, k), m = f.marks.find((x) => !x.closed), c = f.c === 'empty' && !m ? 'empty' : f.c === 'fact' || f.c === 'empty' ? (m ? 'mark' : f.hi ? 'due' : f.c) : f.c; return { b: boxOf(R, k, st.flip), h: `<i data-c="${c}"${c === 'mark' ? ` data-kind="${m.kind}"` : ''}>${c === 'mark' ? ic(m.icon, 13, 2.3) : ''}</i>` }; });
  return `<span class="pen-plan" style="--n:${Math.ceil(cells.length / 2)}" aria-hidden="true">${cells.sort((a, b) => a.b.y - b.b.y || a.b.x - b.b.x).map((o) => o.h).join('')}</span>`;
}
const pickedIn = (R, st, s) => st.pick && R.in[s] ? st.pick.sel.filter((k) => k !== s && penOf(k) === s).length : 0;      // how many pigs of a group pen are picked
const penState2 = (R, st, s, f) => { const act = st.pick && ACT(st.pick.act), any = R.pigs[s] || R.in[s];                 // what is chosen, picked, or cannot be picked
  return (!st.end && st.open === s ? ' data-sel' : '') + (st.pick && (st.pick.sel.includes(s) || pickedIn(R, st, s)) ? ' data-pick' : '') + (act && any && !act.pen && !ksOf(R, s).some((k) => fitsPig(act, R.pigs[k], R, st, k) && (!st.pick.req || sampled(R, st, k))) ? ' data-unfit' : '') + (f.oth ? ' data-oth' : '') + (f.hi ? ' data-hi' : '') + (f.today ? ' data-today' : ''); };
const saidBy = (R, st, s, f) => [f.lead, s.includes('#=') ? 'stall ' + slotOf(R, s) : s.includes('#') ? (R.pigs[s].slot ? 'stall ' + R.pigs[s].slot : 'loose') : s, f.words, f.lit].concat((s.includes('#') ? ownJobs(R, st, s).map((x) => x.j) : jobsAt(R, st, s)).filter((j) => isOpen(j) && ofKind(st, j)).map((j) => j.title)).filter(Boolean).join(', ');   // what a screen reader says
function Pen(R, st, s, b) {                          // a pen on the map, at its place
  const f = face(R, st, s), end = b.side === 't' || b.side === 'b', plan = stallPlan(R, st, s), marks = plan ? f.marks.filter((m) => m.closed || !plan.includes(`data-kind="${m.kind}"`)) : f.marks, up = end && R.pens[s].t.h !== 'group', lots = !up && !!(R.in[s] || (R.pigs[s] || {}).n), inn = pickedIn(R, st, s), w = wordsFor(inn ? inn + ' of ' + headOf(R, s, st) + ' picked' : f.words, b.w).replace(/(\d) (d|h)\b/g, '$1\u00a0$2'), max = b.w < 168 ? 2 : 3, beside = up && marks.length === 1, below = up ? !beside : !['one', 'litter'].includes(R.pens[s].t.h) && !plan && marks.length > 1, picked = st.pick && (inn || st.pick.sel.includes(s)), icon = f.today === 'Heat' ? ic('Heat', 14, 2.2) : ['done', 'no', 'late', 'wait'].includes(f.c) && !end ? MARK[f.c] : '';
  return `<button class="pen" data-act="stall" data-a="${s}" data-c="${f.c}" data-side="${b.side}" data-h="${R.pens[s].t.h}"${end ? ' data-end' : ''}${plan ? ' data-plan' : ''}${lots ? ' data-lots' : ''}${penState2(R, st, s, f)} style="left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px" aria-label="${saidBy(R, st, s, f)}">${plan}<span class="pen-a">${picked ? `<span class="rm-pk">${ic('tick', 13, 3.2)}</span>` : ''}<b>${lots ? s : f.lead}</b>${below || beside ? '' : marksHTML(marks, max)}<i>${lots ? f.lead : s}${beside ? marksHTML(marks, 1) : ''}</i></span>${w ? `<span class="pen-b">${icon}<span>${w}</span></span>` : ''}${f.lit ? `<span class="pen-b"><span>${f.lit}</span></span>` : ''}${below ? marksHTML(marks, up ? 2 : 4) : ''}</button>`;
}
const inkOf = (R, st, s) => { const f = face(R, st, s); if (st.kind || st.view === 'prod' || st.pick?.req) return todo(R, st, s) ? 'due' : ['done', 'no', 'wait'].includes(f.c) ? f.c : f.c === 'empty' ? 'empty' : 'fact'; return f.hi ? 'due' : f.c === 'empty' ? 'empty' : 'fact'; };   // the one colour a pen has when only a colour fits

/* ---------- the floor: one drawing at one scale. A pen is as long as its status needs, never shorter than a finger; order, sides, gates and cross aisles are the farm's own ---------- */
const drawings = new WeakMap();
function floorFor(source) {
  if (source.drawing) return source; if (drawings.has(source)) return drawings.get(source);
  const R = { ...source, pens: {}, drawing: 'one', walkway: 34 };
  for (const row of Object.values(source.rows)) { let top = 0; for (const id of row) {
    const p = source.pens[id], type = p.t, group = source.in[id], alone = !source.alleys[source.where[id]].L.length;
    let span = type.stalls ? 138 : group ? 102 : type.h === 'litter' ? 84 : type.h === 'many' || type === TYPES.boar ? 72 : 66, depth = alone ? 315 : 158;
    if (p.end) [span, depth] = group ? [336, 102] : [76, 116];                // a row across the end stands upright, its pens side by side
    const t = { ...type, w: span, d: depth, a: 54 }; R.pens[id] = { ...p, t, a: top, b: top + span }; top += span; } }
  R.plan = plan(R); drawings.set(source, R); return R;
}
const displayScale = (R, w) => Math.max(.8, Math.min(1.12, (w - 2 * C.SIDE_PX) / 376));   // both banks and the aisle fit at 320, and a stall is still 46 px high
function floorLanes(aisles, cross) {
  const at = (a) => `left:${a.x}px;top:${a.y}px;width:${a.w}px;height:${a.h}px`;
  return cross.map((a) => `<div class="rm-lane cross" aria-hidden="true" style="${at(a)}"></div>`).join('') + aisles.map((a) => { let way = ''; for (let y = 30; y < a.h - 16; y += 90) way += `<i style="top:${y}px"></i>`; return `<div class="rm-lane" aria-hidden="true" style="${at(a)}">${way}</div>`; }).join('');
}
// Where the long end row runs past the main aisles, the way along its corridor is shown.
function crossTrack(R, st, cross, als) {
  if (!R.ends?.length || st.end) return '';
  return R.ends.map(([lane, edge]) => { if (R.rows[lane].length < 8) return '';
    const a = cross[(edge === 'far') !== st.flip ? 0 : 1], leads = als.map((v) => v.x + v.w / 2), centre = (Math.min(...leads) + Math.max(...leads)) / 2, dest = R.alleys.flatMap((v) => [v.left, v.right]).filter(Boolean), title = (dest.length === 1 ? 'Lane ' : 'Lanes ') + dest.join(' & ');
    const side = (dir) => `<button class="aisle-link" data-act="aisle" data-a="${centre}">${dir === 'left' ? arrow(dir, 18, 2) : ''}${title}${dir === 'right' ? arrow(dir, 18, 2) : ''}</button>`;
    return `<div class="cross-track" style="left:${a.x}px;top:${a.y + (a.h - 44) / 2}px;width:${a.w}px">${side('left')}${side('right')}</div>`; }).join('');
}
function MapHTML(R, st) {                            // the room from above: floor, aisles, doors, every pen at its place
  R = floorFor(R); const k = kOf(R, st), P = R.plan, F = facing(R, st), ox = Math.max(C.SIDE_PX, (st.w - P.W * k) / 2), r1 = Math.round, at = (b) => { const x = r1(ox + b.x * k), y = r1(b.y * k); return { x, y, w: r1(ox + (b.x + b.w) * k) - x, h: r1((b.y + b.h) * k) - y, side: b.side }; };
  const cr = P.cross.map((c) => at(turned(R, c, st.flip))).sort((a, b) => a.y - b.y), als = P.aisles.map((a) => at(turned(R, a, st.flip)));
  const doors = als.flatMap((a) => [['far', 'aUp', F.far, cr[0]], ['near', 'door', F.near, cr[1]]].filter(([c]) => !Object.keys(R.rows).some((l) => isRow(R, l) === (st.flip ? { far: 'near', near: 'far' }[c] : c))).map(([c, i, n, y]) => `<div class="rm-door ${c}" style="left:${a.x + a.w / 2}px;top:${c === 'far' ? y.y : y.y + y.h}px">${ic(i, 15)}<b>${n}</b></div>`));
  const walls = [0, r1(P.H * k)].map((y) => `<i class="rm-wl" style="top:${y}px"></i>`).join(''), pens = Object.keys(R.pens).map((s) => Pen(R, st, s, at(boxOf(R, s, st.flip)))).join('');
  return { k, ox, w: r1(P.W * k + 2 * ox), h: r1(P.H * k), html: floorLanes(als, cr) + crossTrack(R, st, cr, als) + walls + doors.join('') + pens + Paths(R, st, k, ox) };
}
function Paths(R, st, k, ox) {                       // the ways on from the end of a lane, drawn where they run, from the spot where she stands: the nearest strong, the others light. The pen a way leads to says the lane's name and is the key; where it lies off the glass, a pin at the edge stands for it
  const ws = ways(R, st); if (!ws.length) return ''; const X = (x) => Math.round(ox + x * k), Y = (y) => Math.round(y * k), r = 16, px = ws.map((w) => { const q = w.pts.map(([x, y]) => [X(x), Y(y)]); if (q.length > 2) q.shift(); return q; });
  const at = boxOf(R, penOf(st.end.at), st.flip), al = turned(R, R.plan.aisles[R.where[penOf(st.end.at)]], st.flip), row = ['t', 'b'].includes(at.side), you = row ? px[0][0] : [X(al.x + al.w * (at.side === 'l' ? .26 : .74)), Y(at.y + at.h / 2)];
  const line = (q) => q.map((p, i) => { if (!i) return `M${p[0]} ${p[1]}`; const a = q[i - 1], c = q[i + 1]; if (!c) return `L${p[0]} ${p[1]}`; const cut = (u, v) => { const l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1, m = Math.min(r, l / 2); return [u[0] + (v[0] - u[0]) * m / l, u[1] + (v[1] - u[1]) * m / l]; }, s = cut(p, a), e2 = cut(p, c); return `L${s[0]} ${s[1]}Q${p[0]} ${p[1]} ${e2[0]} ${e2[1]}`; }).join('');
  if (!row) px.forEach((q) => { if (q.length === 2) q[0] = you.slice(); else if (Math.abs(q[0][0] - you[0]) > 2) q.unshift(you.slice()); });
  return `<svg class="rm-way" width="${Math.round(R.plan.W * k + 2 * ox)}" height="${Math.round(R.plan.H * k)}" aria-hidden="true">${ws.map((w, i) => ({ w, i })).reverse().map(({ w, i }) => `<g data-act="go" data-a="${w.id}"${i ? '' : ' data-on'}><path class="hit" d="${line(px[i])}"/><path class="ln" d="${line(px[i])}"/></g>`).join('')}</svg><i class="rm-you" style="left:${you[0]}px;top:${you[1]}px"></i>`
    + ws.map((w, i) => { const b = boxOf(R, w.from, st.flip), x = X(b.x), y = Y(b.y), p = R.pigs[w.from], wide = b.w * k > 90; if (!i) return `<button class="rm-wp on" data-act="go" data-a="${w.id}" data-pts="${px[i].map((q) => q.join(',')).join(' ')}" data-on data-n="${w.id === 'back' ? w.from : w.name}" style="left:${x}px;top:${y}px;width:${X(b.x + b.w) - x}px;height:${Y(b.y + b.h) - y}px" aria-label="${w.name}, ${w.id === 'back' ? 'to' : 'from'} ${w.from}"></button>`; return `<button class="rm-wp${wide ? '' : ' sm'}" data-act="go" data-a="${w.id}" data-pts="${px[i].map((q) => q.join(',')).join(' ')}"${i ? '' : ' data-on'} data-n="${w.id === 'back' ? w.from : w.name}" style="left:${x}px;top:${y}px;width:${X(b.x + b.w) - x}px;height:${Y(b.y + b.h) - y}px" aria-label="${w.name}, ${w.id === 'back' ? 'to' : 'from'} ${w.from}">${wide ? `<span><b>${p && !p.n ? last4(p.tag) : w.from}</b><i>${p && !p.n ? w.from : plural(headOf(R, w.from, st), 'pig')}</i></span><em>${w.name}${arrow('right', 14, 2.6)}</em>` : b.w * k < 54 ? '' : `<span><b>${w.name}</b></span>`}</button>`; }).join('');
}
function miniBox(R, big) {                           // the size of the small map: as high as the row it stands in, or grown. A long narrow room is drawn a little wider than it is, or it would be a thread
  const [mw, mh] = big ? C.MINI_BIG : C.MINI, P = R.plan, k = Math.min(mw / P.W, mh / P.H), w = Math.min(mw, Math.max(P.W * k, big ? 64 : 22)), h = Math.max(P.H * k, big ? 64 : 22); return { w: Math.round(w), h: Math.round(Math.min(mh, h)) };
}
function Mini(R, st) {                               // the whole room, small: where she is in it, and where something waits. A finger on it moves the map
  const b = miniBox(R, st.mini), kx = b.w / R.plan.W, ky = b.h / R.plan.H, n = (v) => Math.round(v * 100) / 100, g = st.mini ? .7 : 0, rc = Object.keys(R.plan.at).map((s) => { const q = turned(R, R.plan.at[s], st.flip); const c = inkOf(R, st, s), m = ['fact', 'empty', 'look'].includes(c) ? .6 : 2, h = Math.max(m, q.h * ky - g); return [c, `<rect data-c="${c}" x="${n(q.x * kx + g / 2)}" y="${n(Math.min(b.h - h, q.y * ky + g / 2))}" width="${n(Math.max(m, q.w * kx - g))}" height="${n(h)}"${st.mini ? ' rx="1"' : ''}/>`]; }).sort((x, y) => (x[0] !== 'fact') - (y[0] !== 'fact')).map((x) => x[1]).join('');
  const pw = ways(R, st).map((w, i) => `<path${i ? '' : ' data-on'} d="${w.pts.map(([x, y], j) => (j ? 'L' : 'M') + n(x * kx) + ' ' + n(y * ky)).join('')}"/>`).reverse().join('');
  return `<button class="rm-mini"${st.mini ? ' data-big' : ''} data-act="mini" aria-label="The whole room"><svg width="${b.w}" height="${b.h}" viewBox="0 0 ${b.w} ${b.h}" aria-hidden="true">${rc}${pw}<rect class="vw" x="0" y="0" width="0" height="0" rx="2"/></svg></button>${st.mini ? `<button class="mini-turn" data-act="turn">${ic('turn', 18, 2)}Turn round</button>` : ''}`;
}

/* ---------- over the map: where she is, and the whole room small ---------- */
function Header(R, st) {                             // the arrow always goes Home, also from inside a group pen: the way out of that is the cross on the card
  return `<button class="rm-ti" data-act="home" aria-label="Home. You are in ${R.name}">${arrow('left', 20, 2.2)}<h1>${R.name}</h1></button>`;
}
const Chips = (R, st) => ['up', 'down', 'left', 'right'].map((d) => `<button class="rm-ar" data-d="${d}" data-act="look" hidden>${d === 'right' ? '<b></b>' : ''}${arrow(d, 18, 2.4)}${d === 'right' ? '' : '<b></b>'}</button>`).join('');   // how much waits out of sight, on the side where it is. The map fills in the number; with nothing there it is absent

/* ---------- small pieces ---------- */
const b1 = (act, a, label, o) => { o = o || {}; return `<button class="rm-b${o.q ? ' q' : ''}${o.sub ? ' two' : ''}" data-act="${act}"${a !== '' ? ` data-a="${a}"` : ''}${o.off ? ' disabled' : ''}${o.on === undefined ? '' : ` aria-pressed="${!!o.on}"`}>${o.on ? ic('tick', 18, 2.8) : ''}${o.i ? ic(o.i, 22, 1.8) : ''}<span>${label}${o.sub ? `<small>${o.sub}</small>` : ''}</span></button>`; };   // a key: filled = the main one, outlined = another way
const row1 = (ks) => { const l = ks.filter(Boolean), lead = l.length > 1 && !/rm-b q/.test(l[0]); return l.length ? `<div class="rm-ks" data-n="${l.length}"${lead ? ' data-lead' : l.length === 3 && l.some((k) => k.replace(/<[^>]+>/g, '').length > 10) ? ' data-fit' : ''}>${l.join('')}</div>` : ''; };
const word = (act, a, w, label) => `<button class="rm-w" data-act="${act}"${a !== '' ? ` data-a="${a}"` : ''}${label ? ` aria-label="${label}"` : ''}>${w}</button>`;   // a quiet way: an underlined word
const ib = (act, a, i, label) => `<button class="rm-ib" data-act="${act}"${a !== '' ? ` data-a="${a}"` : ''} aria-label="${label}">${ic(i, 22, 2)}</button>`;
const quiet = (act, a, icon, text, right) => act ? `<button class="rm-q" data-act="${act}"${a !== '' ? ` data-a="${a}"` : ''}>${icon ? ic(icon, 17, 2) : ''}<span>${text}</span>${right || chev()}</button>` : `<div class="rm-q">${icon ? ic(icon, 17, 2) : ''}<span>${text}</span>${right || ''}</div>`;
const stepKeys = (act, a, val, less, more, off) => `<div class="rm-stp"><button data-act="${act}" data-a="${a}-1" aria-label="${less}"${off ? ' disabled' : ''}>${ic('minus', 20, 2.2)}</button><b>${val}</b><button data-act="${act}" data-a="${a}1" aria-label="${more}"${off ? ' disabled' : ''}>${ic('plus', 20, 2.2)}</button></div>`;
const undoW = (a, act) => word(act || 'undo', a, 'Undo');
const penWord = (R, s) => { const t = R.pens[penOf(s)].t; return t.h === 'one' && t.w < 100 ? 'stall' : t.h === 'litter' ? 'crate' : 'pen'; };
const doseLine = (st, d) => 'Boar ' + d.boar + ' · ' + d.breed + ' · ' + leftWord(st, d);
function onward(R, st) {                             // nobody else to breed now: back to the heat check while it is not finished, else to the walk, with when the next mating is
  const h = taskById(R, 'heat'), f = h ? taskLeft(R, st, h) : null, b = taskLeft(R, st, taskById(R, 'breed')), open = h && f.all && !finOf(R, st, h);
  return open ? b1(st.back && st.back.end ? 'resume' : 'enter', st.back && st.back.end ? '' : 'heat', f.hit ? 'Back to heat check' : 'Heat check') : b1('exit', '', 'Back to room walk', b.later ? { sub: 'next mating ' + b.at } : {});
}
const jobsWord = (P) => P.on.length === 1 ? P.on[0].toLowerCase() : P.done.length && P.on.length === P.left.length ? 'the rest' : P.on.length + ' jobs';       // what one tap records, on its key

/* ---------- who and what, in words ---------- */
const GEST = 115;                                                        // days from mating to farrowing
const inDays = (w) => (w || '').replace(/(\d+) d\b/g, (_, n) => plural(+n, 'day'));
const parityOf = (p) => !p || p.boar || p.n ? '' : p.parity ? 'Parity ' + p.parity : 'Gilt';
function nextOf(R, st, s) {                          // what comes next for her. The pen says where she is, so her card says where she is going
  if (R.in[s]) return same(R.in[s].map((k) => nextOf(R, st, k))); const p = R.pigs[s], r = rget(st, s); if (!p || p.n || p.boar || goneOf(st, s)) return '';
  if (lostOf(st, s) || (r.preg || {}).a === 'no') return 'Breed at next heat'; if (isMate(p)) { const b = breedState(R, st, s); return b.job === 'mated' ? (b.over ? '' : 'Mating ' + (b.n + 1) + ' tomorrow') : b.w; }
  if (farOf(R, st, s) && !farOf(R, st, s).end) return 'Farrowing now since ' + farOf(R, st, s).t; if (isHeat(p)) return r.m1 ? '' : inHeat(st, s) ? 'Ready to breed' : heatDue(p) || p.fact; if (litter(p)) { const P = procOf(R, st, s); return P.next ? P.next + ' tomorrow' : ''; }
  return p.bred && GEST - p.bred > 0 ? 'Farrows in ' + plural(GEST - p.bred, 'day') : '';
}
const batchOf = (R, s) => { const p = R.pigs[s], b = p ? p.batch : R.in[s] ? same(R.in[s].map((k) => R.pigs[k].batch)) : ''; return b ? 'Batch ' + b : ''; };
const lineOf = (l) => l.filter(Boolean).join(' · ');

/* ---------- the card: everything that is open on a pig stands side by side in its first line, one of it open at a time. Then what is going on, then the keys for it, then the way on.
   thingsOf = what is there, tabOn = which of it is open, a body says one of them: { h: headline, line, res: what was recorded, mid, keys, must: the keys are the usual next thing, so the way on is not } ---------- */
const SHORT = { heat: 'Heat', ret: 'Return', preg: 'Preg', breed: 'Breed', far: 'Farrow', proc: 'Process', vac: 'Vaccine' };      // a task in a word, where three or more things stand side by side
function thingsOf(R, st, s) {                        // [{ id, kind, icon, name, short, j | f | t, done, out }] in an order that an answer never changes: in the walk its own things first, in a task that task, also where she is not in it: then it says so
  const jobs = ownJobs(R, st, s).map((x) => x.j).filter((j) => !isRec(j) && j.k !== 'far' && !j.gone).sort((a, b) => urg(a) - urg(b)).map((j) => ({ id: 'j:' + j.id, kind: inkOfJob(j), icon: iconOf(j), name: KNAME[kindOf(j)], j, done: !isOpen(j) })).map((x, i, l) => Object.assign(x, { short: l.filter((y) => y.kind === x.kind).length > 1 ? x.j.title.split(' · ')[0].split('. ')[0] : x.name }));
  const f = feedHere(R, st, s), feed = f ? [{ id: 'feed', kind: 'feed', icon: 'Feed', name: 'Feed', short: 'Feed', f, done: f.x !== 'not' && !!(st.fed[f.c.id] || f.own) }] : [], cur = st.view === 'prod' ? curTask(R, st) : null;
  const tasks = R.tasks.filter((t) => ksOf(R, s).some((k) => inTask(R, st, k, t))).map((t) => { const ps = prodState(R, st, s, t), did = R.in[s] ? ps.did > 0 || !!ps.hit : answered(st, s, t); return { id: 't:' + t.id, kind: 'production', icon: t.ic, name: t.short && t.name.length > 12 ? t.short : t.name, short: SHORT[t.id], t, ps, done: did && !now(ps), on: t === cur || now(ps) || did || (t.id === 'breed' && ps.c === 'wait') }; }).filter((x) => x.on);
  const mine = tasks.filter((x) => x.t === cur); if (cur && !mine.length && !goneJob(st, s)) mine.push({ id: 't:' + cur.id, kind: 'production', icon: cur.ic, name: cur.short && cur.name.length > 12 ? cur.short : cur.name, short: SHORT[cur.id], t: cur, ps: {}, done: false, out: 1 }); return mine.concat(jobs, feed, tasks.filter((x) => x.t !== cur));
}
function tabOn(R, st, s, l) {                        // which one is open: the one that was tapped, else what is in hand. In the walk a production task never opens by itself, and in a task nothing of the walk does: its keys would lie where the answers were a step before
  l = l || thingsOf(R, st, s); const by = l.find((x) => x.id === st.tab); if (by) return by; const walk = l.filter((x) => !x.t);
  if (st.view === 'prod') return l.find((x) => x.t && x.t === curTask(R, st)) || null;
  if (st.kind && st.kind !== 'asks') { const of = walk.filter((x) => st.kind === 'feed' ? x.f : x.j && ofKind(st, x.j)); if (of.length) return of.find((x) => !x.done) || of[0]; }
  if (goneJob(st, s)) return null;      // she is dead or gone: that is what the card opens on
  return walk.find((x) => !x.done && x.j && kindOf(x.j) !== 'watch') || walk.find((x) => !x.done) || walk[0] || null;      // what has an answer comes before what is only watched
}
const chip = (x) => mark(x.kind, x.icon, x.done && !(x.ps && x.ps.c === 'no'));
function Tabs(l, on) {                               // every one says its name. From three on it stands under its sign, as on the keys of the walk; how it looks goes by how many there are, never by what was answered
  return `<div class="tabs" data-n="${l.length}" role="tablist">${l.map((x) => `<button role="tab" data-act="tab" data-a="${x.id}" aria-selected="${x === on}" aria-label="${x.name}${x.done ? ', done' : ''}">${chip(x)}<b>${l.length > 2 ? x.short : x.name}</b></button>`).join('')}</div>`;
}
const plus = () => ib('record', '', 'plus', 'Record something'), cross = (act, label) => ib(act || 'close', '', 'close', label || 'Close');
const TONE = { ok: () => ic('tick', 18, 2.8), no: () => noX(18), bad: () => ic('bang', 18, 2.8), wait: () => ic('clock', 18, 2.3), heat: () => ic('Heat', 18, 2.2) };
const Res = (r) => `<div class="res" data-tone="${r.tone || ''}"${r.key ? ' data-next' : ''}><div class="res-r">${r.tone ? `<i>${TONE[r.icon || r.tone]()}</i>` : ''}<div><b>${r.h}</b><small>${lineOf([r.at, r.sub])}</small></div>${r.right || ''}${r.undo || ''}</div>${r.key || ''}</div>`;   // what was recorded: what it means, when, the way back, and the step that follows from it
function Card(c) {                                   // { top: what stands in the first line, tools, h, line, res, mid, lines, keys: rows of keys, pad: the row of answers is kept free, k }
  return `<div class="rm-cd"${c.rest ? ' data-rest' : ''}${c.task ? ' data-task' : ''} data-k="${c.k || ''}"><div class="c-top">${c.top || ''}<span class="c-tls">${c.tools === undefined ? plus() + cross() : c.tools}</span></div>${c.h ? `<h2 class="c-h">${c.h}</h2>` : ''}${c.line ? `<p class="c-l">${c.line}</p>` : ''}${c.mid || ''}${(c.lines || []).filter(Boolean).length ? `<div class="rm-bd">${c.lines.join('')}</div>` : ''}${c.res ? Res(c.res) : ''}${(c.keys || []).map(row1).join('')}${c.pad ? '<div class="rm-ks none" aria-hidden="true"></div>' : ''}</div>`;
}
const title = (h, i, kind) => `<div class="c-t">${i ? mark(kind || 'production', i) : ''}<h2>${h}</h2></div>`;
function PenCard(R, st) {
  const s = st.open, l = thingsOf(R, st, s), on = tabOn(R, st, s, l), gone = goneJob(st, s), b = on ? (on.t ? TaskBody(R, st, s, on.t) : on.f ? FeedBody(R, st, s, on.f) : JobBody(R, st, s, on.j)) : gone ? GoneBody(R, st, s, gone) : {}, tabs = l.length > 1 || (l.length && !on), recs = walkJobs(R, st, s).filter((j) => isRec(j) && (!j.gone || on) && (!j.dev || !feedHere(R, st, s)) && !(j.lost && on && on.t) && j.id !== (rget(st, s).once || {}).job).reverse();      // every record of today, the newest first: the list scrolls
  const p = R.pigs[s], inn = pigChips(R, st, s), born = p && farOf(R, st, s) && !farOf(R, st, s).end ? plural(litOf(R, st, s), 'piglet') : '', about = lineOf([nextOf(R, st, s), born || parityOf(p)]) || (p && !p.n ? (p.boar ? 'Boar' : inDays(p.facts)) : p || R.in[s] ? (inn ? '' : inDays(walkWords(R, st, s))) : 'No pig here');   // with nothing open on her, or nothing chosen: where she is going, and who she is
  return Card({ top: tabs ? Tabs(l, on) : on ? title((on.f ? '' : b.h) || (on.t ? on.t.name : on.name), on.icon, on.kind) : gone ? title(gone.gone) : inn && !/rm-bk/.test(inn) ? inn : `<p class="c-l">${inn ? inWords(R, st, s) : about}</p>`, h: tabs || (on && on.f) ? b.h : '', task: st.view === 'prod', pad: b.pad, line: on || gone ? b.line : tabs ? about : '', res: b.res, mid: b.mid, lines: (tabs || on || /rm-bk/.test(inn) ? [inn] : []).concat(recs.map(recLine)), keys: b.keys, k: s + (on ? on.id : '') }) + Rail(R, st, railMid(R, st, s), inRow(R, s), !b.must && !inn);
}
const pigJobs = (R, st, s) => !R.in[s] || st.view === 'prod' ? [] : R.in[s].flatMap((k) => ownJobs(R, st, k).filter(({ s: of, j }) => of === k && (isRec(j) ? ill(j) : isOpen(j)) && !j.gone && j.k !== 'far' && ofKind(st, j)).map(({ j }) => ({ k, j }))).sort((a, b) => urg(a.j) - urg(b.j));
function pigChips(R, st, s) {                        // in a group pen the walk's things belong to single pigs: each is a key that opens her on that very thing
  const bad = (j) => isRec(j) || deferred(j), all = pigJobs(R, st, s), l = [...new Set(all.map((x) => x.k))].map((k) => ({ k, js: all.filter((x) => x.k === k).map((x) => x.j).sort((a, b) => bad(b) - bad(a)) })).sort((a, b) => bad(b.js[0]) - bad(a.js[0])); return l.length ? `<div class="tabs on${l.length > 2 ? ' rm-bk' : ''}">${l.map(({ k, js }) => `<button data-act="pigjob" data-a="${k}|j:${(js.find((j) => !isRec(j)) || js[0]).id}" aria-label="${last4(R.pigs[k].tag)}, ${js.map((j) => j.title).join(', ')}">${js.slice(0, 2).map((j) => mark(bad(j) ? 'bad' : inkOfJob(j), iconOf(j))).join('')}<b>${last4(R.pigs[k].tag)}</b></button>`).join('')}</div>` : ''; }
const inWords = (R, st, s) => { const l = pigJobs(R, st, s).map((x) => kindOf(x.j)), n = (k) => l.filter((x) => x === k).length; return URG.filter(n).map((k) => k === 'dose' ? plural(n(k), 'dose') : k === 'watch' ? n(k) + ' to watch' : plural(n(k), KNAME[k].toLowerCase())).join(' · '); };
function railMid(R, st, s) {                         // between the arrows: who they move, and her pen, so that the phone can be matched to the barn. Her tag opens her profile
  const p = R.pigs[s], g = R.in[s], n = slotOf(R, s), at = penOf(s) + (n ? ' · ' + n : ''); if (p && !p.n) return `<button class="rm-mid one" data-act="profile" aria-label="${last4(p.tag)}, ${at}. Open the profile"><b>${last4(p.tag)}${chev()}</b><i>${at}</i></button>`;
  return `<div class="rm-mid"><b>${g || (p && p.n) ? 'Pen ' + s : at}</b><i>${g || p ? lineOf([plural(headOf(R, s, st), 'pig'), batchOf(R, s)]) : 'Empty'}</i></div>`;
}
const VERB = { fault: 'Fixed', dose: 'Given', note: 'Done' }, NOT = { fault: 'Not yet', dose: 'Not given' };
const wellWord = (j) => /^Lame/.test(j.title) ? 'Sound again' : /^Off feed/.test(j.title) ? 'Eating again' : 'Well again';   // the end of what is watched, in the words of the barn
const saidOf = (j) => j.ans === 'New' ? 'Seen today' : j.ans === 'Not yet' ? 'Not fixed yet' : j.ans || (isRec(j) ? '' : VERB[kindOf(j)] || 'Done');
const recLine = (j) => `<div class="rm-q">${ic(ill(j) ? 'bang' : iconOf(j), 17, 2)}<span>${j.title.replace(' · ', ', ')}${j.bad ? ', ' + j.bad.toLowerCase() : ''} <small>${j.dev && j.days ? j.days + ' · ' : ''}${j.t || ''}</small></span>${word('untick', j.id, 'Undo', 'Undo ' + j.title)}</div>`;   // what was recorded on her today
const kindWay = (R, st) => { const seq = Object.keys(R.rows).flatMap((l) => R.rows[l]), at = (x) => seq.indexOf(penOf(x.s)); return kindList(R, st).filter(({ j }) => !j.gone).sort((a, b) => at(a) - at(b)); };   // the jobs of the kind in hand, in the order of the pens
function kindSaid(R, st) {                          // how a round of one kind stands, in a few words
  const k = st.kind; if (k === 'watch') return (walkLeft(R, st).kinds.watch || 0) + ' to watch';
  if (k === 'feed') { const n = R.feed.filter((c) => !st.fed[c.id]).length, no = notFed(R, st, Object.keys(R.where)).length, w = Object.values(R.pigs).some((p) => p.n) || Object.keys(R.in).length ? 'pen' : 'pig'; return n ? plural(n, 'change') + ' left' : no ? plural(no, w) + ' not changed' : R.feed.length > 1 ? 'all ' + R.feed.length + ' changes done' : 'feed changed'; }
  const l = kindWay(R, st), all = l.length, no = l.filter((x) => deferred(x.j)).length, n = l.filter((x) => isOpen(x.j) && !deferred(x.j)).length, N = all === 2 ? 'both' : 'all ' + all;
  return n ? n + ' left' : no ? plural(no, KNAME[k].toLowerCase()) + ' ' + (k === 'dose' ? 'not given' : 'still open') : all === 1 ? KNAME[k] + ' done' : k === 'dose' ? N + ' doses given' : k === 'fault' ? N + ' fixed' : N + ' done';
}
function nextOfKind(R, st, s, j) {                   // with a kind in hand the one key after an answer: the next one of it, first the rest of this lane, then the lane the way on leads to, then anywhere. After the last one it says so and leads back to the room, so a round has an end
  if (st.view !== 'walk' || !st.kind || !ofKind(st, j)) return ''; const l = kindWay(R, st), open = (x) => isOpen(x.j) && !activeTag(x.j) && !deferred(x.j), lane = laneWay(R, laneOf(penOf(s)), st.flip), i = lane.indexOf(penOf(s)), way = ways(R, Object.assign({}, st, { open: null, end: { at: penOf(s) } }))[0], inLane = (ps) => ps.map((p) => l.find((x) => open(x) && penOf(x.s) === p)).find(Boolean), at = l.findIndex((x) => x.s === s && x.j.id === j.id), n = st.kind === 'watch' ? l.slice(at + 1).find((x) => activeTag(x.j)) : inLane(lane.slice(i)) || (way && (inLane(laneWay(R, laneOf(way.from), way.flip)) || inLane(lane))) || l.find(open);
  if (!n) return b1('kinddone', '', 'Back to the room', { sub: kindSaid(R, st) });
  const p = R.pigs[n.s]; return b1('job', n.s + '|j:' + n.j.id, 'Next, ' + penOf(n.s) + (p && !p.n && n.s.includes('#') ? ' · ' + last4(p.tag) : ''));
}
function JobBody(R, st, s, j) {                      // something the walk has: what it is, and the usual answer as the main key. What is watched has no answer to give, only help and an end
  const k = kindOf(j), undo = undoW(j.id, 'untick'), h = k === 'note' ? j.title : j.title.replace(' · ', ', ');
  if (!isOpen(j)) { const n = nextOfKind(R, st, s, j); return { h, res: { tone: ill(j) ? 'bad' : 'ok', h: saidOf(j), at: j.t, undo }, keys: [[n]], must: !!n }; }
  if (k === 'watch') { const help = /^Off feed/.test(j.title) ? ['temp', 'treat'] : /^Thin/.test(j.title) && R.ration ? ['feedadj'] : j.lit ? [] : ['treat'], p = R.pigs[s], W = { treat: 'Treat', temp: 'Temperature', feedadj: 'Adjust feed' };
    return { h, line: j.desc + (j.mine && j.t ? ' ' + j.t : ''), keys: [help.filter((a) => fitsPig(ACT(a), p, R, st, s)).map((a) => b1('act', a, W[a], { q: 1 })).concat(b1('untag', j.id, wellWord(j), { q: 1 }))] }; }
  const later = deferred(j), n = later ? nextOfKind(R, st, s, j) : ''; if (n) return { h, res: { tone: 'bad', h: saidOf(j), at: j.t, undo }, keys: [[b1('tick', j.id, VERB[k] || 'Done', { q: 1 }), n]], must: true };      // put off, and the round goes on: the filled key is the next one
  return { h, line: later ? '' : j.desc, res: later ? { tone: 'bad', h: saidOf(j), at: j.t, undo } : null, keys: [[b1('tick', j.id, VERB[k] || 'Done', { q: later }), NOT[k] && !later ? b1('how', j.id + '|' + NOT[k], NOT[k], { q: 1 }) : '']], must: !later };
}
function GoneBody(R, st, s, j) { return { h: j.gone, line: lineOf([j.t, j.title.split(' · ').slice(1).join(' · '), litOf(R, st, s) ? plural(litOf(R, st, s), 'piglet') + ' left' : '']), keys: [[b1('untick', j.id, j.gone === 'Dead' ? 'Undo death' : 'Undo move', { q: 1 })]] }; }

/* feed: old and new stand side by side, for one pig and one feed. The change is ticked once for all its pens; here only what is different about this one is put down */
const TO = '<span class="sr"> to </span>';
const feedAmt = (c, end) => c.diet ? (end ? c.diet : c.was) : perFeed(end ? c.to : c.from), to = () => arrow('aUp', 17, 2.4).replace('class="ch"', 'class="to"');
const feedStep = (c) => c.diet ? c.was[0].toUpperCase() + c.was.slice(1) + to() + TO + c.diet : perFeed(c.from) + to() + TO + perFeed(c.to) + ' kg × 2';
const feedKey = (R, st, c, q) => b1('fed', c.id, 'Feed changed', { q, sub: fedWho(R, st, c) });
const fedWho = (R, st, c) => { const at = c.at.filter((s) => headOf(R, s, st)), n = at.filter((s) => (feedOf(R, st, s) || {}).x !== 'not').length, w = R.in[c.at[0]] || R.pigs[c.at[0]].n ? 'pen' : 'pig'; return c.at.length < 2 || !n ? '' : (n === at.length ? 'all ' + plural(n, w) : 'the other ' + (n === 1 ? w : plural(n, w))) + ' of batch ' + c.batch; };      // whom the one tick is for: not the pens where it could not be changed
function FeedBody(R, st, s, f) {
  const c = f.c, many = !!(R.in[s] || R.pigs[s].n), fed = st.fed[c.id], seen = c.at.every((x) => st.seen[x] || !headOf(R, x, st)), own = f.x && f.amt !== feedAmt(c, 1) + ' kg × 2', all = own ? 'Batch ' + c.batch + ' gets ' + feedAmt(c, 1) + (c.diet ? '' : ' kg') : 'Batch ' + c.batch + ', ' + inDays(c.stage);
  if (f.x === 'not') return { h: 'Not changed', res: { tone: 'bad', h: f.no.why, at: f.no.t, undo: f.up ? '' : undoW('feed') } };
  if (f.own) return { h: f.amt + (many ? ' each' : ''), res: { tone: 'ok', h: f.own.desc.replace(/^./, (x) => x.toUpperCase()), at: f.own.t, undo: f.up ? '' : undoW(f.own.id, 'untick') } };
  const h = own ? (c.diet ? 'Stays on ' + f.amt : f.amt) : feedStep(c), why = f.off ? f.off.title : lineOf([f.pct ? pctTxt(f.pct) : '', f.line]);
  return { h, line: lineOf([why, all, many && !c.diet && !own ? 'each pig' : '']), res: fed ? { tone: 'ok', h: 'Feed changed', at: fed, undo: undoW(c.id, 'fed') } : null,
    keys: fed ? [] : [[c.diet ? '' : b1('feedfor', 'feedadj', 'Another amount', { q: 1 }), b1('feedfor', 'nofeed', 'Couldn’t change', { q: 1 })], inFeed(st) || c.at.length === 1 ? [feedKey(R, st, c, !seen)] : []], must: !fed && inFeed(st) && seen };
}

/* the bodies of the production tasks */
const answers = (act, was, l) => was ? [] : l.map(([a, w]) => b1(act, a, w, { q: 1 }));                                             // what was found takes the place of the answers; Undo brings them back
function BreedBody(R, st, s, ps) {                   // a mating: the sow, the dose that is meant for her, one key
  const r = rget(st, s), b = breedOf(R, st, s);
  if (st.ask && st.ask.s === s) { const A = st.ask, d = doseOf(R, st, A.id), pl = plannedDose(R, st, s), T2 = { other: [A.id + ' is not her dose', pl + ' is planned for her'], kin: ['Boar ' + d.boar + ' is related to her', A.id + ' · ' + d.breed], old: [A.id + ' is past its date', 'Boar ' + d.boar + ' · ' + d.breed], gone: ['No ' + A.id + ' left', 'Boar ' + d.boar + ' · ' + d.breed] }[A.why];
    return { h: T2[0], line: T2[1], keys: [[A.by === 'scan' ? b1('scan', '', 'Scan again') : b1('dose', '', 'Another dose'), b1('use', '', 'Use ' + A.id, { q: 1 })]], must: true }; }
  if (ps.job === 'mated') { const m = r['m' + ps.n], here = st.view === 'prod' && st.task === 'breed', nx = here && nextReady(R, st), key = !here ? '' : nx ? b1('nextup', '', 'Next to breed, ' + penOf(nx) + (nx.includes('#') ? ' · ' + last4(R.pigs[nx].tag) : '')) : onward(R, st);
    return { res: { tone: 'ok', h: 'Mating ' + ps.n + ' done', at: m.t, sub: lineOf([m.dose, ps.over ? '' : 'mating ' + (ps.n + 1) + ' tomorrow']), undo: undoW('m' + ps.n) }, keys: [[key]], must: !!key }; }
  const id = offered(R, st, s), d = id && doseOf(R, st, id), pl = plannedDose(R, st, s), early = ps.c === 'wait', h = b.by === null ? 0 : Math.round(24 + b.by / 60), since = h ? h + ' h since mating ' + (b.n - 1) : '';
  const line = r.heat && b.n === 1 ? 'In heat since ' + r.heat.t : ps.c === 'late' ? `<em>${Math.round(b.by / 60)} h late</em> · ${since}` : r.extra === b.n ? '' : since;
  const mid = d ? `<button class="dose" data-act="dose" aria-label="Dose ${id}, ${doseLine(st, d)}. Change">${mark('production', 'Tube')}<span><b>${id}</b><small>${doseLine(st, d)}</small>${pl && pl !== id ? `<small><em>${pl} was planned</em></small>` : ''}</span><u>Change</u></button>` : `<button class="dose" data-act="dose">${mark('production', 'Tube')}<span><b>No dose fits her</b><small>Nothing in the cooler</small></span><u>Choose</u></button>`;
  return { h: early ? 'Mating ' + b.n + ' at ' + b.from : 'Mating ' + b.n + ' of ' + b.plan, line, mid, res: r.extra === b.n ? { h: 'Added today', undo: undoW('extra') } : null, keys: [[b1('mate', '', early ? 'Record early' : 'Record mating', { q: early, off: !d }), b1('scan', '', 'Scan', { q: 1, i: 'scan' })]], must: !early };
}
function ProcBody(R, st, s) {                        // a litter: what it is due for by its age, all of it on, and one key for all of them. What is not done today is tapped off first
  const p = R.pigs[s], P = procOf(R, st, s), r = rget(st, s).once, n = litOf(R, st, s), line = lineOf([plural(n, 'piglet'), plural(p.age, 'day') + ' old', goneOf(st, s) ? 'sow ' + goneOf(st, s).toLowerCase() : '']), tick = (j) => { const done = P.done.includes(j), off = !done && !!st.off[j], late = P.late.includes(j) && !done; return `<button class="rm-jb" data-act="${done ? '' : 'item'}" data-a="${j}" aria-pressed="${!off}"${done ? ' data-done disabled' : ''}${late ? ' data-late' : ''}><i>${off ? '' : ic('tick', 16, 3)}</i><span>${j}${late ? '<small>late</small>' : ''}</span></button>`; };
  if (!P.all.length) return { line: lineOf([line, P.next ? P.next + ' tomorrow' : '']) };
  if (r && !P.left.length) return { res: { tone: P.few ? 'wait' : 'ok', h: P.few ? r.n + ' of ' + n + ' piglets done' : plural(r.n, 'piglet') + ' done', at: r.t, sub: P.few ? plural(P.few, 'piglet') + ' left, ' + String(r.why || '').toLowerCase() : r.out ? plural(r.out, 'piglet') + ' ' + r.why.toLowerCase() : P.done.join(', '), undo: undoW('once') } };
  const all = P.on.length, left = P.few ? r.n + ' of ' + n + ' piglets, ' + P.few + ' ' + String(r.why || '').toLowerCase() : ''; return { line, mid: `<div class="rm-jbs" data-n="${P.all.length}" role="group" aria-label="Due today">${P.all.map(tick).join('')}</div>`, res: r ? { tone: P.few ? 'wait' : 'ok', h: (P.done.length > 2 ? P.done.length + ' jobs' : P.done.join(', ')) + ' done', at: r.t, sub: left, undo: undoW('once') } : null, keys: r && !all ? [] : [[b1('once', '', !all ? 'Nothing picked' : 'Record ' + jobsWord(P), { off: !all }), all ? b1('act', 'procfew', 'Not all ' + n, { q: 1 }) : '']], must: !(r && !all) };
}
function TaskBody(R, st, s, t) {                     // what a production task says about a pen or a pig
  const p = R.pigs[s], g = R.in[s], r = rget(st, s), ps = prodState(R, st, s, t), lost = lostJob(st, s), out = p && { tone: 'no', h: 'Returned to heat', sub: 'out of batch ' + p.batch + ', breed at next heat' }, ks = ksOf(R, s);
  if (!ks.some((k) => inTask(R, st, k, t))) return { line: lineOf([p || g ? inDays(walkWords(R, st, s)) : 'Empty', p || g ? (BYEX.includes(t.id) || t.id === 'preg' ? 'not in this check' : 'nothing to do now') : '']), pad: 1 };      // she is passed like everyone else; the card keeps its shape, and the answers' place stays empty
  if (g) { const mine = g.filter((k) => inTask(R, st, k, t)), left = mine.filter((k) => now(prodState(R, st, k, t))), f = foundIn(st, g.filter((k) => wasIn(R, st, k, t)), t), n = mine.length, who = n < g.length ? n + ' of ' + g.length + ' pigs' : '';
    if (t.kinds[0] === 'once') { const at = mine.map((k) => (rget(st, k).once || {}).t).filter(Boolean).sort().pop(); return left.length ? { line: lineOf([t.day, who]), keys: [[b1('all', '', t.rec + ', ' + (left.length === n ? 'all ' : 'the other ') + left.length)]], must: true } : { res: { tone: 'ok', h: t.did, at, sub: plural(n, 'pig'), undo: mine.some((k) => rget(st, k).once.by === 'all') ? undoW('all') : '' } }; }   // a job the whole group gets: one key for all of them
    if (BYEX.includes(t.id)) return { line: lineOf([f.hit ? f.hit + ' ' + t.none : '', f.signs ? f.signs + ' with signs' : '', f.hit || f.signs ? '' : inDays(same(mine.map((k) => R.pigs[k].fact))), who]), pad: 1 };     // the sows are on the floor above: a tap on one opens her
    return { line: lineOf([left.length ? left.length + ' of ' + n + ' left' : 'All ' + n + ' done', inDays(same(mine.map((k) => R.pigs[k].fact)))]) }; }
  if (lostOf(st, s) && (lost || t.id !== 'ret')) return { res: Object.assign(out, lost ? { h: lost.lost, at: lost.t, undo: undoW(lost.id, 'untick') } : { at: r.ret.t, undo: undoW('ret') }) };   // recorded with +, and it answers this check as well
  if (t.id === 'breed') return BreedBody(R, st, s, ps);
  const who = lineOf([p.last ? `<em data-ok>${p.last}</em>` : '', inDays(p.fact), p.heats !== undefined ? inDays(p.facts) : parityOf(p)]);
  if (t.id === 'heat') { const a = (r.heat || {}).a, wait = giltWaits(p), at = r.heat && r.heat.t, undo = undoW('heat');
    const res = !a ? null : a === 'in' ? (r.m1 ? { tone: 'ok', h: 'Bred today', at: r.m1.t, sub: r.m1.dose } : wait ? { tone: 'ok', h: nth(p.heats + 1) + ' heat', at, sub: 'breed at her ' + nth(GILT_AT), undo } : { tone: 'ok', icon: 'heat', h: 'Ready to breed', at, undo, key: b1('breed', s, 'Start breeding') }) : a === 'signs' ? { tone: 'wait', h: 'Signs of heat', at, sub: 'check again at ' + t.next, undo } : { h: 'No heat seen', at, undo };
    return { line: a ? '' : who, res, keys: [r.m1 ? [] : answers('heat', a, [['in', 'In heat'], ['signs', 'Signs']])], must: a === 'in' && !r.m1 && !wait }; }   // most of them are not: then nothing is tapped but the way on
  if (t.id === 'ret') { const a = (r.ret || {}).a, at = r.ret && r.ret.t, undo = undoW('ret');
    return { line: a ? '' : who, res: !a ? null : a === 'returned' ? Object.assign(out, { at, undo }) : a === 'signs' ? { tone: 'wait', h: 'Signs of heat', at, sub: 'check again ' + t.next.replace('in 1 d', 'tomorrow'), undo } : { h: 'No heat seen', at, undo }, keys: [answers('ret', a, [['returned', 'Returned'], ['signs', 'Signs']])] }; }
  if (t.id === 'preg') { const v = r.preg; if (!v && ps.later) return { line: lineOf(['Check in ' + plural(p.prod.in, 'day'), who]) }; const x = v && { at: v.t, undo: undoW('preg') };
    return { line: v ? '' : lineOf([ps.c === 'late' ? `<em>${plural(p.prod.late, 'day')} late</em>` : '', who]), res: !v ? null : v.a === 'yes' ? Object.assign(x, { tone: 'ok', h: 'Pregnant', sub: 'day ' + p.bred }) : v.a === 'no' ? Object.assign(x, { tone: 'no', h: 'Not pregnant', sub: 'out of batch ' + p.batch + ', breed at next heat' }) : Object.assign(x, { tone: 'wait', h: 'Recheck', right: stepKeys('pdays', '', v.days + ' d', 'One day less', 'One day more') }), keys: [answers('preg', v && v.a, [['yes', 'Pregnant'], ['no', 'Not pregnant'], ['recheck', 'Recheck']])], must: !v }; }
  if (t.id === 'far') { const f = farOf(R, st, s); if (!f) return { line: lineOf([ps.w, inDays(p.facts)]), keys: [[b1('far', 'start', 'Farrowing started', { q: ps.c === 'wait' })]], must: ps.c !== 'wait' };
    if (f.end) return { res: { tone: 'ok', h: 'Farrowed, ' + plural(litOf(R, st, s), 'piglet'), at: f.end, undo: word('far', 'go', 'Undo') } };
    return { line: 'Since ' + f.t + (p.prod.born === undefined && !f.born ? ' ' + undoW('far') : ''), pad: !f.born, mid: `<div class="dose"><span><b>Piglets born</b></span>${stepKeys('far', '', f.born, 'One less', 'One more')}</div>`, keys: f.born ? [[b1('far', 'end', 'Farrowing finished', { q: 1 })]] : [] }; }
  if (t.kinds[0] === 'once' && litter(p)) return ProcBody(R, st, s);
  return r.once ? { res: { tone: 'ok', h: t.did, at: r.once.t, undo: undoW('once') } } : { line: lineOf([t.day, who]), keys: [[b1('once', '', t.rec, { q: ps.c === 'wait' })]], must: ps.c !== 'wait' };
}
function Rail(R, st, id, row, go, on) {              // always the very bottom, always the same spot: one back, who the keys move, one on. Pens in a row across the end of an aisle stand side by side, so the arrows do too. go = going on is the usual next thing, so its key is the filled one
  const k = (act, d, i, name) => `<button class="rm-key" data-act="${act}"${d > 0 && go ? ' data-go' : ''}${stepTo(R, st, d) ? '' : ' disabled'} aria-label="${name}">${ic(i, 26, 2)}</button>`;
  return `<div class="rm-bar rm-rail">${k('back', -1, row ? 'left' : 'down', 'Previous')}${id}${on ? '' : k('next', 1, row ? 'right' : 'up', 'Next')}</div>`;
}
function EndCard(R, st) {                            // after the last one of a lane: what was found, what still waits here, and the way back to what she left behind. The ways on are keys on the map, the nearest is the key below
  const e = endInfo(R, st), t = curTask(R, st), prod = st.view === 'prod', l = laneOf(st.end.at), here = !prod && st.kind === 'feed' ? feedLeft(R, st).find((c) => R.rows[l].some((s) => c.at.includes(s))) : null, w0 = e.ways[0], row = inRow(R, st.end.at);
  const rail = Rail(R, st, w0 && !here ? `<button class="rm-on" data-act="go" data-a="${w0.id}"><span><b>${w0.name}</b>${w0.id === 'back' ? 'to' : 'from'} ${w0.from}</span></button>` : `<div class="rm-mid"><b>${(isRow(R, l) ? 'Row ' : 'Lane ') + l}</b></div>`, row, false, !!w0 && !here);
  const f = prod ? taskLeft(R, st, t) : null, ks = prod ? R.rows[l].flatMap((s) => ksOf(R, s)).filter((k) => inTask(R, st, k, t)) : [], F = prod ? (e.all ? f : foundIn(st, R.rows[l].flatMap((s) => ksOf(R, s)).filter((k) => wasIn(R, st, k, t)), t)) : null, job = !prod && !!KEND[st.kind], ex = prod && BYEX.includes(t.id), left = prod && !ex ? (e.all ? f.n : ks.filter((k) => now(prodState(R, st, k, t))).length) : 0;
  const line = ex ? foundWords(t, F, e.all && t.exp) : left ? left + ' left' : prod ? 'Nothing left' + (e.all ? '' : ' here') : job && e.all ? kindSaid(R, st).replace(/^./, (x) => x.toUpperCase()) : e.rows.length ? 'Still open' : '';
  const row2 = (s, icon, kind, words, sub, act, a) => { const p = R.pigs[s]; return `<button class="row" data-act="${act}" data-a="${a}">${mark(kind, icon)}<span class="row-p"><b>${penOf(s)}</b><small>${p && !p.n && p.tag ? last4(p.tag) : ''}</small></span><span class="row-t"><b>${words}</b>${sub ? `<small>${sub}</small>` : ''}</span>${chev()}</button>`; };
  const rows = e.rows.slice(0, 20).map(({ s, j, f }) => f ? row2(s, 'Feed', 'bad', 'Feed not changed', f.no.why + ' ' + f.no.t, 'job', s + '|feed') : row2(s, iconOf(j), ill(j) ? 'bad' : inkOfJob(j), j.title, j.ans ? saidOf(j) : j.desc, 'job', s + '|j:' + j.id)).concat(e.rows.length > 20 ? [`<p class="c-l">and ${e.rows.length - 20} more</p>`] : [], e.watch ? [quiet('kind', 'watch', 'Eye', e.watch + ' to watch')] : [], e.feed ? [quiet('kind', 'feed', 'Feed', plural(e.feed, 'feed change') + ' left')] : [], e.asks ? [quiet('kind', 'asks', 'Chat', plural(e.asks, 'ask') + ' left')] : []);
  const miss = prod && e.all && left && left <= 4 ? Object.keys(R.where).filter((p) => todo(R, st, p)) : []; miss.forEach((p) => { const k = ksOf(R, p).filter((x) => todo(R, st, x)), s = k.length === 1 ? k[0] : p; rows.push(row2(s, t.ic, 'production', face(R, st, s).words, '', 'stall', s)); });   // a few are named, so that nothing is left out unseen
  const back = e.ways.slice(here ? 0 : 1).filter((v) => v.id === 'back').map((v) => b1('go', v.id, 'Back to ' + v.from, { q: 1, sub: v.n ? plural(v.n, 'pen') + ' left' : '' })), open = prod && !finOf(R, st, t), fin = (q) => open ? b1('finish', '', 'Finish', { q }) : '';
  const keys = here ? [[feedKey(R, st, here)], back] : !e.all ? [back] : job ? [[b1('kinddone', '', 'Back to the room', { q: !!w0 })]] : !prod ? [[b1('home', '', 'Leave ' + R.name, { q: 1 })]] : e.ready.length ? [[b1('breed', 'all', 'Start breeding', { sub: e.ready.length + ' ready' }), fin(1)]] : left ? [back.concat(fin(1))] : t.id === 'breed' ? [[onward(R, st), f.later ? '' : fin(1)]] : [[fin()]];
  const miss2 = e.all && left; return Card({ top: title(miss2 ? left + ' left' : e.title), tools: cross(), line: miss2 ? t.name : line, lines: rows, keys, k: 'end' + l + e.all }) + rail;      // with something left the round is not over, and the card does not say so
}

/* ---------- at rest: what the walk has, or the task in hand ---------- */
function placeText(R, ss) {                          // where something is, when that can be said in a word: one pen, or a run of them
  const u = [...new Set(ss.map(penOf))]; if (u.length < 2) return u[0] || ''; const row = R.rows[laneOf(u[0])], i = u.map((x) => row.indexOf(x)).sort((a, b) => a - b); if (i[0] < 0) return '';
  return row.slice(i[0], i[i.length - 1] + 1).some((x) => !u.includes(x) && (R.pigs[x] || R.in[x])) ? '' : row[i[0]] + '–' + row[i[i.length - 1]].slice(1);
}
function KindKeys(R, st, w) {                        // the walk's keys: one per kind that is on the pens, and the asks. Where it is one place, the key names it: there is nothing to open first
  const ks = URG.filter((k) => (w.had[k] || st.kind === k) && k !== 'far').concat(R.reqs.length + R.asks.length ? ['asks'] : []), n = (k) => k === 'asks' ? w.asks : w.kinds[k] || 0, wide = ks.length < 4;
  const at = (k) => k === 'asks' ? '' : k === 'feed' ? placeText(R, R.feed.filter((c) => !st.fed[c.id]).flatMap((c) => c.at).filter((s) => headOf(R, s, st))) : placeText(R, everyStall(R, st).filter((s) => walkJobs(R, st, s).some((j) => !isRec(j) && isOpen(j) && kindOf(j) === k)));
  return ks.length ? `<div class="kinds"${wide ? ' data-wide' : ''} data-n="${ks.length}" role="group" aria-label="On the pens">${ks.map((k) => { const p = n(k) ? at(k) : '', mk = mark(k === 'asks' ? 'measure' : k, k === 'asks' ? 'Chat' : KIND[k].i, !n(k)); const nof = k === 'feed' && !n(k) ? notFed(R, st, Object.keys(R.where)) : [], no = nof.length, noAt = no ? placeText(R, nof.map((x) => x.s)) || no + ' left' : '', nil = k === 'watch' ? 'None' : 'Done'; return `<button data-act="kind" data-a="${k}" aria-pressed="${st.kind === k}" aria-label="${KNAME[k]}, ${n(k) ? p || n(k) : no ? noAt + ' not changed' : nil.toLowerCase()}">${wide ? `${no ? mark('bad', 'Feed') : mk}<span><b>${KNAME[k]}</b><i>${n(k) ? p || n(k) : no ? noAt : nil}</i></span>` : `<span>${no ? mark('bad', 'Feed') : mk}${n(k) || no ? `<i>${n(k) || no}</i>` : ''}</span><b>${KNAME[k]}</b>`}</button>`; }).join('')}</div>` : '<p class="c-l">Nothing on the pens today</p>';
}
function KindRow(R, st, { s, j }) {                  // one job: where, who, what. A tap goes there and opens it
  const p = R.pigs[s], open = isOpen(j), k = kindOf(j), rec = k === 'watch' && open ? walkJobs(R, st, s).filter((x) => isRec(x) && !x.gone && !x.lost).pop() : null;      // what was done for her today stands under what is watched
  return `<button class="row" data-act="job" data-a="${s}|j:${j.id}"${open ? '' : ' data-done'}><span class="row-p"><b>${penOf(s)}</b><small>${p && !p.n && p.tag ? last4(p.tag) : ''}</small></span><span class="row-t"><b>${j.title.replace(' · ', ', ')}</b><small>${j.ans && j.ans !== 'New' ? `<u${deferred(j) ? '' : ' data-ok'}>${saidOf(j)} ${j.t}</u>` : rec ? `<u${ill(rec) ? '' : ' data-ok'}>${rec.dev ? rec.title : recWord(rec)} ${rec.t || ''}</u>` : j.desc || ''}</small></span>${open ? chev() : ic('tick', 18, 2.6)}</button>`;
}
function FeedList(R, st) {                           // one change is one step on a feed curve: what it is, where, and one tick for all of it. Every change is in sight; who gets something else stands under it, behind one line where there is more than one change
  return R.feed.map((c) => { const fed = st.fed[c.id], one = R.feed.length === 1, at = placeText(R, c.at.filter((s) => headOf(R, s, st))), ex = feedEx(R, st, c), oth = ex.filter((x) => x.f.x !== 'not').length, open = one || st.why === c.id, row = ({ s, f }) => { const p = R.pigs[s]; return `<button class="row" data-act="job" data-a="${s}|feed"><span class="row-p"><b>${penOf(s)}</b><small>${p && !p.n && p.tag ? last4(p.tag) : ''}</small></span><span class="row-t"><b>${f.x === 'not' ? 'Not changed' : f.c.diet ? 'Stays on ' + f.amt : f.amt}</b><small>${f.x !== 'not' && f.off && !f.own ? f.off.title.replace(' · ', ', ') + (f.pct ? ' · ' + pctTxt(f.pct) : '') : lineOf([f.pct && f.x !== 'not' ? pctTxt(f.pct) : '', f.own && f.x !== 'not' ? f.own.days : f.line])}</small></span>${chev()}</button>`; };
    const key = fed || one ? '' : `<button class="mini-b" data-act="fed" data-a="${c.id}" aria-label="Feed changed, batch ${c.batch}">Changed</button>`;
    return `<div class="fd"${fed ? ' data-done' : ''}><div class="fd-h"><span><b>${feedStep(c)}</b><small>${fed && !one ? `<u>Changed ${fed}</u>` : lineOf(['Batch ' + c.batch, feedHeads(R, st, c).replace(/ in .*/, ''), at && `<em>${at}</em>`])}</small></span>${one ? '' : fed ? undoW(c.id, 'fed') : key}</div>${one || !ex.length ? '' : `<button class="fd-x" data-act="why" data-a="${open ? '' : c.id}" aria-expanded="${open}"><span>${lineOf([oth ? oth + (oth === 1 ? ' gets' : ' get') + ' something else' : '', ex.length - oth ? (ex.length - oth) + ' not changed' : ''])}</span>${arrow(open ? 'up' : 'down', 15, 2.4)}</button>`}${open ? ex.map(row).join('') : ''}</div>`; }).join('');
}
function FeedFoot(R, st) { const c = R.feed.length === 1 && st.kind === 'feed' ? R.feed[0] : null, fed = c && st.fed[c.id]; return !c ? '' : fed ? Res({ tone: 'ok', h: 'Feed changed', at: fed, undo: undoW(c.id, 'fed') }) : row1([b1('fed', c.id, 'Feed changed')]); }      // the one key of a single change stands under the list, never scrolled away
function requestList(R, st) {
  const row = (h, sub, key) => `<div class="row"><span class="row-t"><b>${h}</b><small>${sub}</small></span>${key}</div>`, key = (act, a, w) => `<button class="mini-b" data-act="${act}" data-a="${a}">${w}</button>`;
  return R.reqs.map((q) => { const n = Math.min(q.n, st.req[q.id] || 0); return row(q.name, lineOf(['Batch ' + q.batch, n + ' of ' + q.n, q.desc]), n < q.n ? key('req', q.id, n ? 'Go on' : 'Start') : ic('tick', 20, 2.6)); }).join('') + R.asks.map((q) => row(q.text, lineOf([q.who + ' ' + q.when, st.asks[q.id] ? 'Done ' + st.asks[q.id] : '']), key('ask', q.id, st.asks[q.id] ? 'Undo' : 'Done'))).join('');
}
function KindList(R, st) {                           // what is behind a kind, in the order of the pens; what is done goes to the end
  if (st.kind === 'feed') return FeedList(R, st); if (st.kind === 'asks') return requestList(R, st); const l = kindWay(R, st);
  return l.filter((x) => isOpen(x.j)).concat(l.filter((x) => !isOpen(x.j))).map((x) => KindRow(R, st, x)).join('') || '<p class="c-l">Nothing left</p>';
}
function Strip(R, st) {                              // the production tasks of this room, all of them in sight: name, batch and what presses. A tap lays one over the walk. Breeding is there once a sow is ready, at the end, so that the others keep their place
  const ts = tasksIn(R, st).slice().sort((a, b) => (a.id === 'breed') - (b.id === 'breed')); if (!ts.length) return ''; const many = ts.length > 2;
  return `<div class="tasks" data-n="${ts.length}" role="group" aria-label="Production">${ts.map((t) => { const f = taskLeft(R, st, t), fin = finOf(R, st, t), done = fin && !f.n, ls = [...new Set(Object.keys(R.pigs).filter((s) => inTask(R, st, s, t)).map(laneOf))].sort();
    const how = done ? 'Finished ' + fin : f.late ? `<u>${f.late} late</u>` : f.on ? `<u>${f.on} now</u>` : t.id === 'breed' ? (f.n ? f.n + ' to breed' : f.at ? 'From ' + f.at : 'All bred') : !many && ls.length < 3 ? `<em>${ls.length > 1 ? 'Lanes ' : 'Lane '}${ls.join(', ')}</em>` : '';
    return `<button data-act="enter" data-a="${t.id}"${done ? ' data-done' : ''}><b>${many && t.short && t.name.length > 12 ? t.short : t.name}</b><span><i>Batch ${t.batch}</i>${how ? `<i>${how}</i>` : ''}</span></button>`; }).join('')}</div>`;
}
function WalkBar(R, st) { const k = st.kind; return `<div class="rm-cd" data-rest data-k="walk"><div class="c-top">${KindKeys(R, st, walkLeft(R, st))}<span class="c-tls">${k ? cross('kind', 'Close') : plus()}</span></div>${k ? `<div class="rm-bd rm-list">${KindList(R, st)}</div>${FeedFoot(R, st)}` : Strip(R, st)}</div>`; }   // what is on the pens, by kind, and under it the production tasks. With a kind open its list takes their place, and the cross puts them back
const foundWords = (t, f, exp) => lineOf([f.hit ? f.hit + ' ' + t.none : 'None ' + t.none, f.signs ? f.signs + ' with signs' : '', exp && f.hit < exp ? exp + ' expected' : '']);
function TaskBar(R, st) {                            // a production task before the first pen: its name, its end and the way back to the walk. The keys that walk it are there already
  const t = curTask(R, st), f = taskLeft(R, st, t), fin = finOf(R, st, t), ex = BYEX.includes(t.id), shut = fin && !f.n, unit = t.unit || (Object.keys(R.pigs).some((s) => R.pigs[s].n && inTask(R, st, s, t)) ? 'pen' : 'pig'), end = !fin && !ex && !f.n && !f.later && f.all;
  const idle = !fin && !ex && !f.n && f.later, h = ex ? (f.hit ? f.hit + ' ' + t.none : 'None ' + t.none) : f.on ? f.on + ' now' : f.n ? plural(f.n, unit) + ' left' : f.all ? (f.later ? 'None left now' : f.part ? f.part + ' partly done' : 'All done') : 'Nothing due';
  const sub = shut ? 'Finished ' + fin : ex ? (f.signs ? f.signs + ' with signs' : t.exp ? t.exp + ' expected' : '') : lineOf([f.late ? `<u>${f.late} late${f.late === 1 ? ', ' + penOf(f.lates[0]) : ''}</u>` : '', f.on && f.n > f.on ? (f.n - f.on) + ' due today' : '', f.later && !f.late ? 'next ' + f.at : '', !f.late && !f.later && !f.on && f.done ? f.done + ' done' : '', f.part && f.n ? f.part + ' partly' : '']);
  return Card({ rest: 1, k: 'task', top: title(t.name, t.ic), tools: (shut || end || idle ? '' : '<button class="mini-b" data-act="finish">Finish</button>') + cross('exit', 'Back to the walk'), line: lineOf(['Batch ' + t.batch, t.day ? t.day.replace(/^Day/, 'day') : '']), keys: end ? [[b1('finish', '', 'Finish')]] : idle ? [[onward(R, st)]] : [] }) + Rail(R, st, `<div class="rm-mid"><b>${h}</b><i>${sub}</i></div>`, false, !shut && !end && !idle);
}
function PickCard(R, st) {                           // picking pigs, or pens, for a record: what it is, how many, on
  const p = st.pick, a = ACT(p.act), n = p.sel.length, w = a.pen || Object.values(R.pigs).some((x) => x.n) ? 'pen' : 'pig', pens = [...new Set(p.sel.map(penOf))], names = p.sel.some((s) => s.includes('#')) && (n > 3 || pens.length > 1) ? pens.map((c) => c + (R.in[c] ? ': ' + p.sel.filter((s) => penOf(s) === c).length : '')) : p.sel.map((s) => R.pigs[s] && !R.pigs[s].n && !a.pen ? last4(R.pigs[s].tag) : s), sub = p.single ? 'Batch '+R.reqs[0].batch+' · '+(st.req.bf || 0)+' of '+R.reqs[0].n+' · '+[...new Set(Object.keys(R.pigs).filter(s=>sampled(R,st,s)).map(s=>laneOf(penOf(s))))].join(', ') : n ? plural(n, w) + ' · ' + (names.length > 3 ? names.slice(0, 2).join(', ') + ' and ' + (names.length - 2) + ' more' : names.join(', ')) : st.look && !st.inp ? whoIs(R, st.look, st) + ', tap again' : 'Tap ' + w + 's on the map';
  const all = st.inp && !p.single && !a.pen ? word('pickAll', '', (R.in[st.inp] || []).filter((k) => fitsPig(a, R.pigs[k], R, st, k)).every((k) => p.sel.includes(k)) ? 'None in ' + st.inp : 'All in ' + st.inp) : '';
  return Card({ top: title(p.req ? 'Backfat sample' : a.n, a.i, a.f === 'health' ? 'watch' : a.f === 'measure' ? 'measure' : 'production'), tools: cross('pickX', 'Stop'), line: sub + (all ? ' ' + all : ''), keys: [[p.single ? '' : b1('pickGo', '', n ? 'Continue, ' + plural(n, w) : 'Continue', { off: !n }), st.inp ? b1('out', '', 'Other pens', { q: 1 }) : '']] });
}

/* ---------- level 2: what opens. The tint, white cards for every group, centred title, the square button closes ---------- */
const radio = (k, v, on, desc) => `<button class="rm-rw" role="radio" aria-checked="${!!on}" data-act="opt" data-a="${k}|${v}"><span class="rm-cp"><b class="v">${v}</b>${desc ? `<span>${desc}</span>` : ''}</span><span class="rm-rd"></span></button>`;   // a choice that waits for Record
const stepper = (k, label, sub, val, off) => `<div class="rm-fld"${off ? ' data-off' : ''}><b>${label}${sub ? `<small>${sub}</small>` : ''}</b>${stepKeys('step', k + '|', val, 'Less', 'More', off)}</div>`;
const padKeys = (dec) => `<div class="rm-pad">${['1', '2', '3', '4', '5', '6', '7', '8', '9', dec ? '.' : '', '0', 'del'].map((k) => k === '' ? '<span></span>' : `<button data-act="key" data-a="${k}"${k === 'del' ? ' aria-label="Delete"' : k === '.' ? ' aria-label="Point"' : ''}>${k === 'del' ? ic('bksp', 24, 1.8) : k}</button>`).join('')}</div>`;
const padField = (f, v, name) => `<div class="rm-card rm-num"><div class="rm-val"${v ? '' : ' data-empty'}><small>${(f.l !== name ? f.l : '') + (f.s ? (f.l !== name ? ' · ' : '') + f.s : '')}</small><b>${v || '–'}<i>${f.u}</i></b></div>${padKeys(f.dec)}</div>`;   // a measurement is typed, never stepped, and opens empty
const sheetWrap = (title, line, body, foot) => `<div class="rm-grab"></div><div class="rm-shh"><h2>${title}</h2>${line ? `<p>${line}</p>` : ''}<button class="rm-sq" data-act="sheetX" aria-label="Close">${ic('close', 20, 1.8)}</button></div><div class="rm-shb">${body}</div><div class="rm-shf${foot ? '' : ' none'}">${foot}</div>`;
const sect = (label, inner) => inner ? `<div>${label ? `<p class="rm-gl">${label}</p>` : ''}${inner}</div>` : '';
const holdBtn = (act, label, phase) => `<button class="rm-b rm-hold" data-hold="${act}"${phase ? ` data-phase="${phase}"` : ''}><i></i><span>${phase === 'armed' ? 'Press again to finish' : label}</span></button>`;   // the house hold-to-commit: 850 ms, release cancels
function DoseList(R, st) {                           // her planned dose first, the others by the date they have to be used; the field above takes a dose or a boar number
  const sh = st.sheet, typed = (sh.q || '').trim().replace(/[<>&"|]/g, ''), q = typed.toLowerCase(), pl = plannedDose(R, st, sh.s), on = offered(R, st, sh.s), hit = (d) => !q || [d.id, d.boar, d.breed].some((x) => x.toLowerCase().includes(q)), all = R.doses.concat(Object.keys(st.labels).map((id) => doseOf(R, st, id))).filter((d) => hit(d) && (doseLeft(st, d) || d.id === pl));
  const first = all.find((d) => d.id === pl), rest = all.filter((d) => d !== first).sort((a, b) => (a.use < 0 ? 99 : a.use) - (b.use < 0 ? 99 : b.use)), row = (d, big) => { const u = useBy(d), kin = (R.pigs[sh.s].kin || []).includes(d.boar); return `<button class="rm-rw dose" data-act="setdose" data-a="${d.id}"${d.id === on ? ' aria-current="true"' : ''}><span class="rm-cp"><b>${d.id}</b><span>Boar ${d.boar} · ${d.breed}</span></span><span class="rm-side"${u || kin ? ' data-w' : ''}>${kin ? 'related to her' : u || leftWord(st, d)}</span>${d.id === on ? ic('tick', 22, 2.4) : '<span class="rm-sp"></span>'}</button>`; };
  return sect(first ? (R.pigs[sh.s].plan ? 'Planned for her' : 'Her last dose') : '', first ? `<div class="rm-card">${row(first, 1)}</div>` : '') + sect(first && rest.length ? 'Others in the cooler' : '', rest.length ? `<div class="rm-card">${rest.map((d) => row(d)).join('')}</div>` : '') + (all.length ? '' : `<p class="rm-none">No dose with “${typed}”</p>` + (/[a-z]/i.test(typed) && /\d/.test(typed) && typed.length > 3 ? b1('newdose', typed.toUpperCase(), 'New dose ' + typed.toUpperCase(), { q: 1 }) : ''));   // a label the cooler does not know is asked about once, also when there is nothing to scan it with
}
function animalProfile(R, st) {                      // everything that is known about her, in one list
  const s = st.open, p = R.pigs[s], ps = prodState(R, st, s), rows = [['Place', R.name + ', ' + penOf(s) + (p.slot ? ', stall ' + p.slot : '')], ['Tag', p.tag], ['Batch', p.batch], ['Parity', p.boar ? '' : p.parity || 'Gilt'], ['Now', inDays(face(R, Object.assign({}, st, { view: 'walk', kind: null, pick: null }), s).words)], ['Next', nextOf(R, st, s)], ['Last seen', p.last], ['Mating', ps.job === 'mate' ? ps.w : ''], ['Last dose', p.was], ['Planned dose', p.plan]].concat(ownJobs(R, st, s).map(({ j }) => [KIND[kindOf(j)].n, lineOf([j.title.replace(' · ', ', '), j.ans ? saidOf(j) + ' ' + (j.t || '') : isRec(j) ? j.t : j.desc])]));
  return sheetWrap((p.boar ? 'Boar ' : 'Pig ') + last4(p.tag), '', '<dl class="pig-data">' + rows.filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('') + '</dl>', '');
}
function SheetHTML(R, st) {
  const sh = st.sheet, who = (s) => whoIs(R, s, st);
  if (sh.t==='animal')return animalProfile(R,st);
  if (sh.t === 'lookup') return LookupSheet(R, st);
  if (sh.t === 'finish') { const L = finishLists(R, st), t = curTask(R, st);                    // the question, what Finish will record, what stays open; a hold when it records, a plain key when it records nothing
    const row = (x) => `<div class="rm-rw">${x.i ? tile(x.i, x.c || x.f) : L.found.length ? '<span class="rm-tl"></span>' : ''}<span class="rm-cp"><b>${x.title}</b>${x.desc ? `<span>${x.desc}</span>` : ''}</span></div>`, grp = (label, list) => sect(list.length ? label : '', list.length ? `<div class="rm-card">${list.map(row).join('')}</div>` : '');
    return sheetWrap(t.ask, '', grp('', L.found.concat(L.rest ? [{ title: L.rest, desc: L.few }] : [])) + grp('Stays open', L.open), L.records ? holdBtn('finishGo', 'Hold to finish', sh.phase) : b1('finishGo', '', L.left ? 'Finish, ' + L.left + ' open' : 'Finish')); }
  if (sh.t === 'record') { const p = sh.s ? R.pigs[sh.s] : null, g = sh.s && R.in[sh.s], ok = (a) => p ? fitsPig(a, p, R, st, sh.s) : a.pen ? true : sh.s && !g ? false : (g || Object.keys(R.pigs)).some((k) => fitsPig(a, R.pigs[k], R, st, k));   // split by what it is about: the pig, or the pen she is in
    // unit33 MARK paths use the same 24px viewBox as this room.
    const marks = {
      Tool: 'M14.6 6.2a4.2 4.2 0 0 0-5.3 5.3L4 16.8V20h3.2l5.3-5.3a4.2 4.2 0 0 0 5.3-5.3l-2.6 2.6-2.3-.6-.6-2.3z',
      Tasks: 'M6 6v12M10 6v12M14 6v12M18 6v12M3.5 15.5l17-7',
      Thermo: 'M10 5a2 2 0 0 1 4 0v8.6a4 4 0 1 1-4 0zM12 9.5v7',
      Scale: 'M6 8h12l1.5 11.5h-15zM12 8V5M9 5h6M9.2 13.5a2.8 2.8 0 0 1 5.6 0',
      Note: 'M5 5h14v10H10l-5 4zM9 9h6M9 12h4',
      Cross: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM6 18L18 6',
      Drop: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM9 9l6 6M15 9l-6 6',
      Return: 'M8 20h6a5 5 0 0 0 0-10H5M9 6l-4 4 4 4',
      Eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
      Treat: 'M9.5 3.5h5v6h6v5h-6v6h-5v-6h-6v-5h6z',
      Feed: 'M4 11h16l-1.4 6.6a2 2 0 0 1-2 1.6H7.4a2 2 0 0 1-2-1.6zM9 7.5l1.3-3M14 7.5l1-3',
      Ruler: 'M3 15.5L15.5 3 21 8.5 8.5 21zM7.5 11l2 2M10.5 8l2 2M13.5 5l2 2'
    };
    const stage = { heatseen: 'Open', returned: 'Bred', abort: 'Pregnant' };
    const go = p ? ACTS.filter(a => a.go && ok(a)) : [];
    const eligible = ACTS.filter(a => !a.go && !a.hid && !a.pen && !a.lit && ok(a)
      && !(a.id === 'heatseen' && go.some(x => x.id === 'breednow')));
    const pens = ACTS.filter(a => a.pen);
    const grid = (actions, byStage = false) => {
      if (!actions.length) return '';
      const item = a => {
        const name = a.id === 'extra' ? 'Add mating ' + (breedOf(R, st, sh.s).n + 1) : a.n;
        const status = (byStage && stage[a.id]) || '';
        const enabled = !byStage || ok(a);
        const attr = enabled ? `data-act="act" data-a="${a.id}"` : `disabled aria-label="${name}: none in this room"`;
        return `<button class="rm-act" ${attr}><span class="rm-tl" data-k="${{ treat: 'dose', condition: 'watch', litsick: 'watch', temp: 'measure', weigh: 'measure', backfat: 'measure', count: 'measure', feedadj: 'feed', fault: 'fault', note: 'note', move: 'plain', death: 'plain', pigdeath: 'plain', foster: 'plain' }[a.id] || 'production'}"><svg width="24" height="24" viewBox="0 0 24 24" stroke-width="1.9" aria-hidden="true"><path d="${IC[a.i] || marks[a.i]}"/></svg></span><span>${name}</span>${status ? `<span class="rm-who">${status}</span>` : ''}</button>`;
      };
      return `<div class="rm-card"><div class="rm-grid${actions.some(a => a.lit) ? ' litter' : ''}">${actions.map(item).join('')}</div></div>`;
    };
    const order = ['treat', 'condition', 'temp', 'move', 'weigh', 'death', 'feedadj', 'backfat', 'breednow', 'extra', 'heatseen', 'returned', 'abort', 'fault', 'note'], n = p && litOf(R, st, sh.s);
    const all = (sh.s ? eligible.concat(go) : eligible.filter((a) => !stage[a.id]).concat(ACTS.filter((a) => stage[a.id]))).concat(pens).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    return sheetWrap('Record', sh.s ? who(sh.s) : R.name, grid(all, !sh.s) + (n ? sect('Her ' + plural(n, 'piglet'), grid(ACTS.filter((a) => a.lit && !a.hid && ok(a)))) : ''), '');
  }
  if (sh.t === 'form') { const a = ACT(sh.act), name = sh.req ? 'Backfat sample' : a.id === 'procfew' ? 'Not all ' + litOf(R, st, sh.ss[0]) : a.n, ask = (f) => { const n = a.id === 'procfew' ? litOf(R, st, sh.ss[0]) - sh.val.n : 0; return n ? `<span class="q">Why not the other ${n === 1 ? 'one' : n}?</span>` : f.l; }, many = sh.ss.length > 1, w = a.pen || Object.values(R.pigs).some((x) => x.n) ? 'pen' : 'pig';
    const fs = fieldsOf(a, R, st, sh.ss), feedSub = (f) => { const n = pctOf(R, st, sh.ss[0], sh.val.v); return 'Twice a day' + (n ? ' · ' + pctTxt(n) : ''); };
    const body = fs.map((f) => f.o ? sect(ask(f), `<div class="rm-card" role="radiogroup">${f.o.map((v) => radio(f.id, v, sh.val[f.id] === v)).join('')}</div>`) : f.pad ? padField(f, sh.val[f.id], a.n) : `<div class="rm-card">${f.after && !sh.val[f.after] ? stepper(f.id, f.l, '', '– ' + f.u, 1) : stepper(f.id, f.l, f.base ? feedSub(f) : f.s || (many && f.after ? 'Each pig' : ''), fmtVal(f, sh.val[f.id]))}</div>`).join('');   // a field that follows another (a dose after its medicine) shows once the first is chosen
    const subj = many ? plural(sh.ss.length, w) + ' · ' + listStalls(sh.ss.map((s) => R.pigs[s] && !R.pigs[s].n && !a.pen ? last4(R.pigs[s].tag) : s)) : a.pen ? sh.ss[0] : who(sh.ss[0]);
    return sheetWrap(name, subj + (sh.req || a.lit || a.hid || (R.in[sh.ss[0]] && !a.pen) ? '' : ' ' + word('more', '', many ? 'Change' : 'Add ' + w + 's')), body, (sh.from ? `<button class="rm-b q s" data-act="sheetBack">${ic('left', 16, 2)}Back</button>` : '') + b1('save', '', a.id === 'procfew' ? 'Record ' + jobsWord(procOf(R, st, sh.ss[0])) + ', ' + plural(sh.val.n, 'piglet') : 'Record', { off: !formOk(fs, sh.val) })); }
  if (sh.t === 'dose') return sheetWrap('Dose for ' + last4(R.pigs[sh.s].tag), '', `<label class="rm-find">${ic('search', 20, 1.8)}<input data-find type="text" autocomplete="off" spellcheck="false" placeholder="Dose or boar number" aria-label="Dose or boar number" value="${(sh.q || '').replace(/[<>&"]/g, '')}"><button class="rm-ib" data-act="scan" aria-label="Scan the label">${ic('scan', 23, 1.8)}</button></label><div class="rm-find-l">${DoseList(R, st)}</div>`, '');
  if (sh.t === 'scan') { const pl = offered(R, st, sh.s), oth = R.doses.find((d) => d.id !== pl && d.use >= 0 && !(R.pigs[sh.s].kin || []).includes(d.boar)), lab = (id, sub) => `<button class="rm-lab" data-act="scanned" data-a="${id}" aria-label="Scan ${id}"><svg width="92" height="30" viewBox="0 0 92 30" class="f" aria-hidden="true">${Array.from({ length: 23 }, (_, i) => `<rect x="${i * 4}" y="0" width="${[2, 1, 3, 1, 2, 2, 1][(i * 5 + id.charCodeAt(4)) % 7]}" height="30"/>`).join('')}</svg><b>${id}</b><small>${sub}</small></button>`;   // there is no camera here: the labels it would see are keys
    return sheetWrap('Scan the dose', who(sh.s), `<div class="rm-cam"><i></i><i></i><i></i><i></i>${pl ? lab(pl, pl === plannedDose(R, st, sh.s) ? 'her dose' : 'the one offered') : ''}</div><div class="rm-labs">${oth ? lab(oth.id, 'another dose') : ''}${lab('JY118', 'a new label')}</div><p class="rm-none">No camera in the prototype: tap a label</p>`, b1('dose', '', 'Enter by hand', { q: 1 })); }
  if (sh.t === 'label') return sheetWrap(sh.id + ' is new', who(sh.s), `<div class="rm-card rm-num"><div class="rm-val"${sh.val.boar ? '' : ' data-empty'}><small>Boar number</small><b>${sh.val.boar.padEnd(4, '–')}</b></div>${padKeys()}</div>` + sect('Breed', `<div class="rm-seg three" role="radiogroup">${['Duroc', 'Landrace', 'Large White'].map((v) => `<button role="radio" aria-checked="${sh.val.breed === v}" data-act="opt" data-a="breed|${v}">${v}</button>`).join('')}</div>`), b1('save', '', 'Use ' + sh.id, { off: sh.val.boar.length !== 4 || !sh.val.breed }));   // asked once, then known
  return '';
}

/* ---------- inside a group pen: the same pen, close by. The aisle runs along the side where its gate is, the pens before and after it lie above and below, and every pig stands where she stands ---------- */
const inGroup = (R, st) => { const key = st.inp || st.open; return key && !st.end && R.in[penOf(key)] ? penOf(key) : ''; };
function Cell(R, st, s) {                            // a pig in her stall, or one that moves about: her tag, how she is, and what the walk has for her. An empty stall is a place as well
  const slot = slotOf(R, s), p = R.pigs[s], f = face(R, st, s), w = slot ? tinyOf(f.words) : shortOf(f.words).replace(/^Check due · day \d+/, 'Check due').replace(/^Pregnant \d+ d$/, (x) => f.c === 'done' ? 'Pregnant' : x), left = !slot && p && goneOf(st, s), icon = f.today === 'Heat' ? ic('Heat', 14, 2.2) : !slot && ['done', 'no', 'late', 'wait'].includes(f.c) ? MARK[f.c] : '', picked = st.pick && st.pick.sel.includes(s);
  return `<button class="cell" data-act="stall" data-a="${s}" data-c="${f.c}"${slot ? ' data-slot' : ''}${left ? ' data-left' : ''}${penState2(R, st, s, f)} aria-label="${saidBy(R, st, s, f)}">${slot ? (picked ? `<span class="rm-pk">${ic('tick', 12, 3.2)}</span>` : `<i>${slot}</i>`) : ''}<b>${picked && !slot ? `<span class="rm-pk">${ic('tick', 12, 3.2)}</span>` : ''}${left ? last4(p.tag) : p && !goneOf(st, s) ? f.lead : 'Empty'}</b>${w && p ? `<span class="cell-w">${icon}<span>${w}</span></span>` : ''}${marksHTML(f.marks, slot ? 2 : 3)}</button>`;
}
function Inside(R, st, pen) {
  if (!pen) return ''; const slots = innerWay(R, pen, st.flip).sort((a, b) => { const x = boxOf(R, a, st.flip), y = boxOf(R, b, st.flip); return x.y - y.y || x.x - y.x; }), loose = looseIn(R, pen), side = boxOf(R, pen, st.flip).side, lane = laneWay(R, laneOf(pen), st.flip), i = lane.indexOf(pen), row = inRow(R, pen), half = slots.length / 2;
  const next = (s, d) => { if (!s) return `<span class="nb none"></span>`; const f = face(R, st, s); return `<button class="nb" data-act="stall" data-a="${s}" data-c="${f.c}"${f.hi ? ' data-hi' : ''}${f.oth ? ' data-oth' : ''} aria-label="Pen ${s}, ${f.lead}, ${f.words}">${ic(row ? (d > 0 ? 'right' : 'left') : d > 0 ? 'up' : 'down', 18, 2.4)}<b>${s}</b><span>${f.words || f.lead}</span>${marksHTML(f.marks, 3)}</button>`; };   // the pens next to it, a tap away
  const bank = (l) => l.length ? `<div class="bank" style="--n:${l.length}">${l.map((s) => Cell(R, st, s)).join('')}</div>` : '', cols = loose.length > 9 || (loose.length && loose.length < 3) ? 2 : 3, way = Array.from({ length: 7 }, () => '<i></i>').join('');
  return `<div class="gp" data-side="${side}">${next(lane[i + 1], 1)}<div class="in-row"><div class="in-pen">${bank(slots.slice(0, half))}<b class="gp-n">${pen}</b>${loose.length ? `<div class="loose" style="--cols:${loose.length > 9 ? 3 : cols}">${loose.map((s) => Cell(R, st, s)).join('')}</div>` : '<div class="loose"></div>'}${bank(slots.slice(half))}</div><div class="in-way" aria-hidden="true">${way}</div></div>${next(lane[i - 1], -1)}</div>`;
}
const PanelHTML = (R, st) => st.pick ? PickCard(R, st) : st.end ? EndCard(R, st) : st.open ? PenCard(R, st) : st.view === 'prod' && curTask(R, st) ? TaskBar(R, st) : WalkBar(R, st);
const atRest = (st) => !st.pick && !st.end && !st.open && !st.inp;      // nothing is open: the walk's kinds and tasks, or the task in hand before its first pen
const ToastHTML = (st) => !st.toast ? '' : `<div class="rm-toast" role="status" data-act="hush"${st.tundo ? ' data-undo' : ''}>${st.ticon === 'none' ? '' : `<span class="rm-tg" data-i="${st.ticon}">${ic(st.ticon, 16, 2.8)}</span>`}<span class="rm-tt"><b>${st.toast}</b>${st.tsub ? `<span>${st.tsub}</span>` : ''}</span>${st.tundo ? '<button class="rm-tu" data-act="unsay">Undo</button>' : ''}</div>`;   // one notice, the house toast: only when what was done is not visible where the worker lands. Undo is a full key
const StatusBar = (st) => `<b>${HM(st.clock)}</b><span><svg width="17" height="11" viewBox="0 0 17 11" class="f"><rect x="0" y="7" width="3" height="4" rx="1"/><rect x="4.7" y="5" width="3" height="6" rx="1"/><rect x="9.4" y="2.5" width="3" height="8.5" rx="1"/><rect x="14" y="0" width="3" height="11" rx="1"/></svg><svg width="24" height="11" viewBox="0 0 24 11"><rect x=".5" y=".5" width="20" height="10" rx="3" stroke-width="1" opacity=".4"/><rect x="2" y="2" width="17" height="7" rx="1.6" fill="currentColor" stroke="none"/></svg></span>`;
function Parts(R, st) { R = floorFor(R);                              // the parts of the phone, each drawn by its own function and replaced only when it has changed
  const M = MapHTML(R, st), pen=inGroup(R,st);
  return { M, '.rm-inside': Inside(R, st, pen), '.rm-sb': StatusBar(st), '.rm-pl': M.html, '.rm-hd': Header(R, st), '.rm-mn': Mini(R, st), '.rm-ch': LookupButton(st) + (st.pick?.req || atRest(st) || (st.open && !pen && !st.end) ? Chips(R, st) : '') + (st.open && !pen && !st.end ? `<button class="rm-home" data-act="look" data-a="${st.open}" hidden>${R.pigs[st.open] && R.pigs[st.open].tag ? last4(R.pigs[st.open].tag) : penOf(st.open)}</button>` : ''), '.rm-to': ToastHTML(st), '.rm-pn': PanelHTML(R, st), '.rm-ov': st.sheet ? `${st.sheet.t === 'record' ? '' : '<div class="rm-scrim" data-act="sheetX"></div>'}<section class="rm-sh" data-t="${st.sheet.t}" role="dialog" aria-label="${st.sheet.t}">${SheetHTML(R, st)}</section>` : '' };
}
function PhoneHTML(R, st) {                          // the whole phone as one picture of the state
  const p = Parts(R, st); return `<div class="rm-sb">${p['.rm-sb']}</div><div class="rm-map"><div class="rm-room"><div class="rm-pl" style="width:${p.M.w}px;height:${p.M.h}px">${p['.rm-pl']}</div></div></div><div class="rm-inside">${p['.rm-inside']}</div><div class="rm-ch">${p['.rm-ch']}</div><header class="rm-hd">${p['.rm-hd']}</header><div class="rm-mn">${p['.rm-mn']}</div><div class="rm-to">${p['.rm-to']}</div><section class="rm-pn">${p['.rm-pn']}</section><div class="rm-ov">${p['.rm-ov']}</div>`;
}

/* ---------- mount: one state, events in, parts out ---------- */
const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const EASE = 'cubic-bezier(.2,.8,.2,1)';
function mountRoom(host) {
  let o = {}; try { o = JSON.parse(host.getAttribute('data-start') || '{}'); } catch (e) { o = {}; }
  const still = !!o.still, st = initState(o), part = {}, view = { k: 0, ox: 0, oy: 0, h: 0 }, prev = { goal: null, flip: null, sheet: '', lk: '', list: {}, open: null, pen: '', task: '', foot: 1e4 };
  let lastStep = -1e9, sheetAt = -1e9, toastT = 0, holdT = 0, armedAt = 0, moved = false, pinned = false, drag = null, pinch = null, raf = 0, miniT = 0, hand = 0, lastAct = '', lastKey = { t: -1e9, x: 0, y: 0, g: '', a: '', z: '', pick: false };
  (o.do || []).forEach((e) => reduce(st, e[0], e[1])); if (!o.toast) st.toast = null;
  host.classList.add('rm'); host.innerHTML = '<div class="rm-sb"></div><div class="rm-map"><div class="rm-room"><div class="rm-pl"></div></div></div><div class="rm-inside"></div><div class="rm-ch"></div><div class="rm-pins"></div><header class="rm-hd"></header><div class="rm-mn"></div><div class="rm-to"></div><section class="rm-pn" aria-label="Room"></section><div class="rm-ov"></div>';
  const q = (s) => host.querySelector(s), qa = (s) => [...host.querySelectorAll(s)], scale = () => (host.getBoundingClientRect().width / host.offsetWidth) || 1, map = q('.rm-map'), room = q('.rm-room'), plane = q('.rm-pl'), pn = q('.rm-pn'), mn = q('.rm-mn');
  const set = (sel, html) => { if (part[sel] === html) return false; part[sel] = html; q(sel).innerHTML = html; return true; };
  const recording = () => st.sheet && st.sheet.t === 'record';
  const free = () => ({ top: q('.rm-hd').offsetTop + q('.rm-hd').offsetHeight + 6, bot: q('.rm-sh[data-t="record"]') ? q('.rm-sh').offsetTop : pn.offsetTop - C.BAND_PX });                       // what is free of the map: between the top row and the band with Find above the card
  const R0 = () => floorFor(ROOMS[st.room]), onY = (y) => view.oy + y * view.k, onX = (x) => view.ox + x * view.k;                      // cm on the map to px on the plane
  const seen = () => { const { top, bot } = free(); return { x0: (map.scrollLeft - view.ox) / view.k, x1: (map.scrollLeft + map.clientWidth - view.ox) / view.k, y0: (map.scrollTop + top - view.oy) / view.k, y1: (map.scrollTop + bot - view.oy) / view.k }; };
  /* the map is moved in one way only: this glide. A new goal takes over from where it is; a finger stops it */
  let endCrossing = null;
  const stop = () => { if (endCrossing) endCrossing(); cancelAnimationFrame(raf); raf = 0; };
  function glide(x, y, ms) { stop(); const x0 = map.scrollLeft, y0 = map.scrollTop, x1 = Math.max(0, Math.min(map.scrollWidth - map.clientWidth, x)), y1 = Math.max(0, Math.min(map.scrollHeight - map.clientHeight, y)); if (still || calm() || !ms || Math.abs(x1 - x0) + Math.abs(y1 - y0) < 2) { map.scrollLeft = x1; map.scrollTop = y1; return; }
    const t0 = performance.now(), f = (t) => { const p = Math.min(1, (t - t0) / ms), z = 1 - Math.pow(1 - p, 3); map.scrollLeft = x0 + (x1 - x0) * z; map.scrollTop = y0 + (y1 - y0) * z; raf = p < 1 ? requestAnimationFrame(f) : 0; }; raf = requestAnimationFrame(f); }
  const standing = () => { const { top, bot } = free(); return { top, bot: Math.min(bot, host.clientHeight - (st.view === 'prod' && C.TALL_PX[st.task] || C.CARD_PX) - C.BAND_PX) }; };
  function rest(s, end, free2) {                            // where the map stands for what is open: her aisle in the middle, the pen a little below the middle of what is free, so that more of the way ahead shows
    const R = R0(), { top, bot } = standing(), win = bot - C.FADE - top, pen = penOf(s), b = boxOf(R, pen, st.flip), al = turned(R, R.plan.aisles[R.where[pen]], st.flip), row = b.side === 't' || b.side === 'b', A = R.alleys[R.where[pen]], bs = (A ? A.L.concat(A.R) : [pen]).map((x) => boxOf(R, x, st.flip)).filter((x) => Math.abs(x.y + x.h / 2 - b.y - b.h / 2) * view.k < win * .6), x0 = Math.min(...bs.map((x) => x.x)), x1 = Math.max(...bs.map((x) => x.x + x.w)), half = (map.clientWidth / 2 - C.SIDE_PX) / view.k, left = free2 ? al.x - x0 >= x1 - al.x - al.w : b.x < al.x;
    const xm = row ? b.x + b.w / 2 : Math.max(al.x + al.w / 2 - x0, x1 - al.x - al.w / 2) <= half + 1 ? al.x + al.w / 2 : left ? x0 + half : x1 - half, x = onX(xm) - map.clientWidth / 2;
    if (end) return { x, y: onY(b.side === 't' ? b.y + b.h : b.side === 'b' ? b.y : b.y - R.walkway) - top - 34 };
    let y = Math.min(onY(b.y + b.h / 2) - top - win * (row ? .5 : C.STAND), map.scrollHeight - map.clientHeight); const cuts = bs.map((z) => onY(z.y) - top - 3).filter((v) => Math.abs(v - y) < b.h * view.k / 2 + 2 && v <= map.scrollHeight - map.clientHeight + 1).sort((p, q2) => Math.abs(p - y) - Math.abs(q2 - y)); if (!row && cuts.length) y = cuts[0];      // it comes to rest with whole pens under the top row
    if (R.plan.H * view.k > win && !row) y = Math.min(y, Math.max(onY(R.plan.H) - bot + 30, onY(b.y + b.h) - bot + C.FADE + 5));
    return { x, y: b.h * view.k <= bot - top - 4 ? Math.max(onY(b.y + b.h) - bot + 2, Math.min(onY(b.y) - top - 2, y)) : y };
  }
  const shows = (s, most) => { const b = boxOf(R0(), penOf(s), st.flip), v = seen(), m = 10 / view.k, x = b.x + b.w / 2; return (most ? x > v.x0 && x < v.x1 : b.x >= v.x0 - m * 3 && b.x + b.w <= v.x1 + m * 3) && b.y >= v.y0 - m && b.y + b.h <= v.y1 - C.FADE / view.k + m * .4; };
  const nearest = () => { const v = seen(), cx = (v.x0 + v.x1) / 2, cy = (v.y0 + v.y1) / 2, l = Object.keys(R0().plan.at).filter((s) => todo(R0(), st, s)); return !l.length || l.some((s) => shows(s, 1)) ? null : l.map((s) => { const b = boxOf(R0(), s, st.flip); const x = b.x + b.w / 2; return { s, o: x > v.x0 && x < v.x1 ? 0 : 1, d: Math.abs(x - cx) + Math.abs(b.y + b.h / 2 - cy) }; }).sort((a, b) => a.o - b.o || a.d - b.d)[0].s; };   // when nothing of what was just taken in hand is in sight, the place to go to
  function draw() {
    const R = R0(), first = !view.k, was = Object.assign({}, view), sx = map.scrollLeft, sy = map.scrollTop, topWas = first ? null : pn.offsetTop, bd = q('.rm-pn .rm-bd'), shb = q('.rm-shb'), shY = shb ? shb.scrollTop : 0, lk = atRest(st) ? st.view + (st.kind || '') : 'o' + (st.open || '') + st.tab;
    if (bd) prev.list[prev.lk] = bd.scrollTop; st.w = host.clientWidth; const goal = st.open || st.inp || (st.end ? st.end.at : null), mid = !first && { x: (sx + map.clientWidth / 2 - was.ox) / was.k, y: (sy + (free().top + free().bot) / 2 - was.oy) / was.k }, P = Parts(R, st), M = P.M, pen = inGroup(R, st);
    Object.keys(P).forEach((s) => { if (s !== 'M') set(s, P[s]); }); host.setAttribute('data-view', st.view); host.toggleAttribute('data-sheet', !!st.sheet); host.toggleAttribute('data-inside', !!pen);
    ['.rm-map', '.rm-inside', '.rm-ch', '.rm-hd', '.rm-mn', '.rm-pn', '.rm-pins'].forEach((s) => { q(s).inert = (!!st.sheet && !(recording() && ['.rm-map', '.rm-inside'].includes(s))) || (s === '.rm-map' && !!pen); }); pn.setAttribute('aria-label', st.pick ? 'Select' : st.open ? 'Pen' : st.end ? 'End' : 'Room');
    const nb = q('.rm-pn .rm-bd'); if (nb) { nb.scrollTop = prev.list[lk] || 0; nb.toggleAttribute('data-more', nb.scrollHeight > nb.clientHeight + 2); const end = () => nb.toggleAttribute('data-end', nb.scrollTop + nb.clientHeight > nb.scrollHeight - 3); nb.onscroll = end; end(); } const tb = q('.rm-pn .tabs [aria-selected=true]'); if (tb) { const w = tb.parentNode; if (tb.offsetLeft - w.offsetLeft + tb.offsetWidth > w.clientWidth) w.scrollLeft = tb.offsetLeft - w.offsetLeft - 20; } prev.lk = lk;                       // a list stands where it was left, also after a pen was opened from it
    const { top, bot } = free(); view.k = M.k; view.ox = M.ox; view.oy = top + 20; view.h = M.h; plane.style.cssText = `width:${M.w}px;height:${M.h}px;top:${view.oy}px`; room.style.width = M.w + 'px'; room.style.height = Math.max(host.clientHeight + 1, view.oy + M.h + host.clientHeight * .67) + 'px';   // the map runs under the top row and the card, and its last pens can be brought clear of both
    host.style.setProperty('--fl', (host.clientHeight - pn.offsetTop) + 'px');
    const zoomed = !first && Math.abs(view.k / was.k - 1) > .005, turned2 = !first && prev.flip !== st.flip, G = goal ? rest(goal, !!st.end) : null, new2 = goal !== prev.goal;
    if (first || still) { const R1 = R.rows[Object.keys(R.rows)[0]][0], g = G || (st.pos ? rest(st.pos) : { x: rest(R1, false, true).x, y: onY(R.plan.H) - bot + 30 }); map.scrollLeft = g.x; map.scrollTop = g.y; if (!G && !st.pos && o.at) { map.scrollLeft = onX(o.at[0]) - map.clientWidth / 2; map.scrollTop = onY(o.at[1]) - (top + bot) / 2; } }                                  // coming in: the door is at the foot of the map
    else if (zoomed || turned2) { const m = turned2 ? { x: R.plan.W - mid.x, y: R.plan.H - mid.y } : mid, to = pinch && pinch.w ? { x: onX(pinch.w.x) - pinch.s.x, y: onY(pinch.w.y) - pinch.s.y } : G || { x: onX(m.x) - map.clientWidth / 2, y: onY(m.y) - (top + bot) / 2 }; map.scrollLeft = to.x; map.scrollTop = to.y; if (turned2 && !calm()) plane.animate([{ opacity: .2 }, { opacity: 1 }], { duration: 220 }); }
    else { map.scrollLeft = sx; map.scrollTop = sy + view.oy - was.oy; if (G && !st.sheet && (new2 ? lastAct !== 'stall' || !shows(goal) : !shows(goal))) glide(G.x, G.y, C.GLIDE_MS);        // a tap leaves the map where it is as long as the pen shows; the step keys let it slide under a pen that keeps its place on the glass
      else if (!goal && ['kind', 'why', 'enter', 'req'].includes(lastAct)) { const n = nearest(); if (n) { const g = rest(n); glide(g.x, g.y, C.GLIDE_MS); } } }      // what was just taken in hand is brought into sight
    if (pen) { const inside = q('.rm-inside'), task = st.view === 'prod' ? st.task : '', most = host.clientHeight - ({ heat: C.TALL_PX.heat, ret: C.CARD_PX, preg: C.CARD_PX }[task] || 0), foot = Math.min(pn.offsetTop, most, pen === prev.pen && task === prev.task && st.open !== pen ? prev.foot : 1e4); if (!st.sheet) { prev.foot = foot; prev.task = task; } else if (pen !== prev.pen) prev.foot = 1e4; inside.style.top = (top + 2) + 'px'; inside.removeAttribute('data-tall'); inside.style.bottom = (host.clientHeight - foot + 6) + 'px'; if (inside.scrollHeight > inside.clientHeight + 2) { inside.setAttribute('data-tall', ''); inside.style.bottom = (host.clientHeight - foot + C.BAND_PX) + 'px'; } host.style.setProperty('--fl', (host.clientHeight - foot) + 'px');
      if (pen !== prev.pen) { inside.scrollTop = 0; if (!still && !calm()) inside.animate([{ opacity: .25, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: EASE }); }
      inside.style.touchAction = inside.hasAttribute('data-tall') ? 'pan-y' : 'none';
      const on = inside.querySelector('[data-sel]'); if (on) { const a = on.getBoundingClientRect(), b = inside.getBoundingClientRect(), d = a.top < b.top ? a.top - b.top - 6 : a.bottom > b.bottom ? a.bottom - b.bottom + 6 : 0; if (d) inside.scrollBy({ top: d / scale(), behavior: still || calm() ? 'instant' : 'smooth' }); } }
    const nextTop = pn.offsetTop; prev.pen = pen; prev.goal = goal; prev.flip = st.flip;
    if (!st.open && !still && !calm() && topWas !== null && Math.abs(topWas - nextTop) > 2) { pn.animate([{ transform: `translateY(${topWas - nextTop}px)` }, { transform: 'none' }], { duration: 260, easing: EASE });   // the card is one thing: it grows and shrinks from where it was
      if (q('.rm-bar')) q('.rm-bar').animate([{ transform: `translateY(${nextTop - topWas}px)` }, { transform: 'none' }], { duration: 260, easing: EASE }); }         // and its bottom row stands still meanwhile
    const sk = st.sheet ? st.sheet.t : '', sh = q('.rm-sh'); if (sh && sk === prev.sheet && shY) q('.rm-shb').scrollTop = shY; if (sh && sk !== prev.sheet) { if (!still) sh.classList.add('in'); sheetAt = performance.now(); armedAt = 0; } prev.sheet = sk;
    if (sk === 'record') { const list = q('.rm-shb'); list.onscroll = () => { list.toggleAttribute('data-above', list.scrollTop > 1); list.toggleAttribute('data-below', list.scrollHeight - list.clientHeight - list.scrollTop > 1); }; list.onscroll(); }
    if (sk === 'lookup') bindRoomLookup(host, st, send);
    if (st.toast && !still) { clearTimeout(toastT); toastT = setTimeout(() => { st.toast = null; st.tundo = null; set('.rm-to', ''); }, st.tundo ? C.TOAST_UNDO_MS : C.TOAST_MS); }
    follow();
  }
  function follow() {                                // what goes with the map as it moves: the frame on the small map, the counts at the edges, the pins of ways that run off the glass
    const R = R0(), v = seen(), { top, bot } = free(), b = miniBox(R, st.mini), f = q('.rm-mini .vw'); if (f) { const kx = b.w / R.plan.W, ky = b.h / R.plan.H, x0 = Math.min(b.w - 6, Math.max(0, v.x0 * kx)), x1 = Math.max(x0 + 6, Math.min(b.w, v.x1 * kx)), y0 = Math.min(b.h - 6, Math.max(0, v.y0 * ky)), y1 = Math.max(y0 + 6, Math.min(b.h, v.y1 * ky)); f.setAttribute('x', x0 + .75); f.setAttribute('y', y0 + .75); f.setAttribute('width', Math.max(4, x1 - x0 - 1.5)); f.setAttribute('height', Math.max(4, y1 - y0 - 1.5)); }
    const chips = qa('.rm-ar'); if (chips.length) { const x = outOf(R, st, { x0: v.x0, x1: v.x1, y0: v.y0, y1: v.y1, lx: 28 / view.k, lt: 28 / view.k, lb: 48 / view.k }), cx = (v.x0 + v.x1) / 2, al = R.plan.aisles.map((a) => turned(R, a, st.flip)).sort((p, w) => Math.abs(p.x + p.w / 2 - cx) - Math.abs(w.x + w.w / 2 - cx))[0], ax = onX(al.x + al.w / 2) - map.scrollLeft, find = q('.rm-fk'), fk = find ? find.offsetLeft + find.offsetWidth : 0; host.dataset.sides = ['left', 'right'].filter((d) => x[d].n).length;
      chips.forEach((e) => { const d = e.getAttribute('data-d'), n = x[d];
        e.hidden = !n.n;
        if (e.hidden) return; e.querySelector('b').textContent = n.n; e.setAttribute('data-a', n.to); e.setAttribute('aria-label', `${n.n} more ${d === 'up' ? 'ahead' : d === 'down' ? 'behind' : 'to the ' + d}. Go to ${n.to}`); if (d === 'up' || d === 'down') e.style.left = Math.max(d === 'down' ? fk + 30 : 40, Math.min(map.clientWidth - 40, ax)) + 'px'; if (d === 'up') e.style.top = (top + 4) + 'px'; const nar = (d === 'up' || d === 'down') && al.w * view.k < 62; e.toggleAttribute('data-nar', nar); e.style.setProperty('--aw', Math.round(al.w * view.k - 4) + 'px'); }); }
    const home = q('.rm-home'); if (home) { const b = boxOf(R, penOf(st.open), st.flip), x = b.x + b.w / 2, y = b.y + b.h / 2; const lo = b.y + 48 / view.k > v.y1, hi = b.y + b.h - Math.min(28 / view.k, b.h * .6) < v.y0; home.hidden = x > v.x0 && x < v.x1 && !lo && !hi; const d = hi ? 'up' : lo ? 'down' : x < v.x0 ? 'left' : 'right'; if (!home.hidden && home.dataset.d !== d) { home.dataset.d = d; home.innerHTML = `Back to ${home.textContent.replace('Back to ', '')}`; } }
    qa('.rm-wl').forEach((e) => { const y = view.oy + e.offsetTop - map.scrollTop; e.toggleAttribute('data-off', y > bot - 17 || y < top + 14); });
    qa('.rm-pl>.pen').forEach((e) => { const y = view.oy + e.offsetTop - map.scrollTop; e.toggleAttribute('data-off', y > bot - 48 || y + e.offsetHeight < top + Math.min(28, e.offsetHeight * .6)); });      // a pen whose first line the card or the head would cut is left out
    qa('.cross-track').forEach(track=>{
      const shift=map.scrollLeft-track.offsetLeft, center=+track.firstElementChild.dataset.a-map.scrollLeft;
      const left=center<map.clientWidth/2;
      Array.from(track.children).forEach((key,i)=>{
        key.hidden=(i===0)!==left||Math.abs(center-map.clientWidth/2)<map.clientWidth*.64;
        key.style.left=(shift+(left?16:map.clientWidth-key.offsetWidth-16))+'px';
      });
    });
    qa('.rm-door').forEach((e) => {
      const cx=e.offsetLeft-map.scrollLeft, half=e.offsetWidth/2+6, width=map.clientWidth;
      e.style.translate=Math.max(half-cx,Math.min(width-half-cx,0))+'px 0';
      const y = view.oy + e.offsetTop - map.scrollTop; e.toggleAttribute('data-off', cx < -8 || cx>width+8 || y > bot - 17 || (y > top - 60 && y < top + 14)); });         // the name of an end wall is never cut in half by the card or by what stands above the map
    const pins = qa('.rm-pl .rm-wp'), put = [], off = pins.map((e) => { const x = e.offsetLeft - map.scrollLeft, y = view.oy + e.offsetTop - map.scrollTop, w = e.offsetWidth, h = e.offsetHeight, cw = map.clientWidth; if (x + w > 70 && x < cw - 70 && y + h > top + 24 && y < bot - 24) return '';
      const q2 = e.getAttribute('data-pts').split(' ').map((t) => t.split(',').map(Number)).map(([a, b2]) => [a - map.scrollLeft, b2 + view.oy - map.scrollTop]), ins = (p) => p[0] >= 0 && p[0] <= cw && p[1] >= top && p[1] <= bot; let at2 = q2[q2.length - 1]; for (let i = 1; i < q2.length; i++) if (!ins(q2[i])) { const a = q2[i - 1], z = q2[i]; at2 = z[0] < 0 ? [0, a[1]] : z[0] > cw ? [cw, a[1]] : z[1] < top ? [a[0], top] : [a[0], bot]; break; }   // the first place where the line runs out of what is seen
      let px = Math.max(62, Math.min(cw - 62, at2[0])), py = Math.max(top + 26, Math.min(bot - 30, at2[1])); const ti = q('.rm-ti'), mn = q('.rm-mn'), l0 = ti ? q('.rm-hd').offsetLeft + ti.offsetLeft + ti.offsetWidth + 56 : 62, r0 = mn.offsetLeft - 56; if (at2[1] <= top && at2[0] > 0 && at2[0] < cw && r0 >= l0 && !put.some((p) => p[1] === 65)) { px = Math.max(l0, Math.min(r0, px)); py = 65; } else if (at2[1] >= bot && at2[0] > 0 && at2[0] < cw && !put.some((p) => p[1] === pn.offsetTop - 26)) { px = Math.max(162, px); py = pn.offsetTop - 26; } const near2 = () => put.some((p) => Math.abs(p[0] - px) < 110 && Math.abs(p[1] - py) < 50); if (near2() && !put.some((p) => p[1] === pn.offsetTop - 26)) { px = Math.max(162, px); py = pn.offsetTop - 26; } for (let i = 0; i < 3 && near2(); i++) py = py + 80 > bot ? py - 104 : py + 52; put.push([px, py]); const dx = x + w / 2 - px, dy = y + h / 2 - py, d = at2[0] >= cw ? 'right' : at2[0] <= 0 ? 'left' : at2[1] <= top ? 'up' : at2[1] >= bot ? 'down' : Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';      // where the line does not leave the glass, the arrow points to the pen itself
     
      return `<button class="rm-pin" data-act="go" data-a="${e.getAttribute('data-a')}"${e.hasAttribute('data-on') ? ' data-on' : ''} style="left:${px}px;top:${py}px" aria-label="${e.getAttribute('aria-label')}">${d === 'left' ? arrow(d, 14, 2.6) : ''}<b>${e.getAttribute('data-n')}</b>${d === 'left' ? '' : arrow(d, 14, 2.6)}</button>`; }).join(''); set('.rm-pins', off);
  }
  const buzz = (n) => { host.__buzz = n; if (n && typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(n === 2 ? [18, 70, 28] : 14); };       // one short buzz for every step, two where something waits: she can tell without looking

  // An end of a lane has a dot and one path per choice. Keep those coordinates
  // while the reducer opens the destination. Nothing about the walk waits on motion.
  function leaveLane(t, a) {
    if (endCrossing) endCrossing();
    if (still || calm() || !st.end || !['next', 'back', 'go'].includes(t)) return;
    const routes = qa('.rm-way g[data-a]').map(g =>
      ({ id: g.dataset.a, primary: g.hasAttribute('data-on'), line: g.querySelector('.ln') }));
    return { at: st.end.at, flip: st.flip, k: view.k, ox: view.ox, key: t === 'go' ? a : null,
      sx: map.scrollLeft, sy: map.scrollTop - view.oy, routes };
  }
  function enterLane(old) {
    if (!st.open || laneOf(st.open) === laneOf(old.at)) return;
    const id = old.key || 'lane:' + laneOf(st.open);
    const route = old.routes.find(r => r.id === id) || old.routes.find(r => r.primary);
    if (!route || !route.line) return;
    // A turn or zoom is already at its final camera. Finish any pending glide.
    if (raf) {
      stop();
      const goal = rest(st.open);
      map.scrollLeft = goal.x; map.scrollTop = goal.y;
      follow();
    }
    // The panel can change height at the same time. Keep its buttons under the thumb.
    [plane, pn, q('.rm-bar')].forEach(el => el && el.getAnimations().forEach(a => a.cancel()));

    const inside=inGroup(R0(),st);
    if(inside) host.setAttribute('data-entering-pen','');
    const turn = st.flip !== old.flip, ratio = view.k / old.k, sign = turn ? -1 : 1;
    const ox = (turn ? plane.offsetWidth - view.ox : view.ox) - sign * ratio * old.ox;
    const oy = turn ? view.h : 0;
    // Draw the exact chosen path in the new coordinate system. Other choices
    // drop away immediately. The only landmark labels are the doors on this map.
    const trail = document.createElementNS('http://www.w3.org/2000/svg','svg');
    trail.setAttribute('class','rm-trail'); trail.setAttribute('aria-hidden','true');
    const line = route.line;
    line.setAttribute('transform', 'translate(' + ox + ' ' + oy + ') scale(' + (sign*ratio) + ')');
    trail.append(line);
    const dot = document.createElement('i');
    dot.className = 'rm-you rm-traveller'; dot.setAttribute('aria-hidden','true');
    plane.append(trail, dot);

    const total = line.getTotalLength(), from = line.getPointAtLength(0), to = line.getPointAtLength(total);
    const x = map.scrollLeft, y = map.scrollTop - view.oy;
    const sx = from.x - old.sx, sy = from.y - old.sy;
    const ex = ox + sign*ratio*to.x - x, ey = oy + sign*ratio*to.y - y;
    const arc = turn ? (to.x >= from.x ? 180 : -180) : 0;
    const ms = Math.round((turn ? 840 : 580) + Math.min(220, total * .38));
    const clamp = t => Math.min(1, Math.max(0,t)), smooth = t => clamp(t)**2 * (3 - 2*clamp(t));
    const mix = (a,b,t) => a + (b-a)*t, { top, bot } = free();
    const frames = [], dots = [], door = [], centre = map.clientWidth/2;
    // Follow the centre of the chosen aisle, pulling back enough to see the
    // crossing. The traveller and the door names keep their size and stay upright.
    for (let i = 0; i <= 40; i++) {
      const t = i/40, u = smooth(t), ease = smooth((t-.09)/.81), angle = (1-ease)*arc;
      const p = line.getPointAtLength(total * smooth((t-.03)/.83));
      const px = ox + sign * ratio * p.x, py = oy + sign * ratio * p.y;
      const away = Math.sin(Math.PI*u);
      const dx = mix(mix(sx,ex,u), centre, away*.64);
      const dy = mix(mix(sy,ey,u), (top+bot-C.FADE)/2, away*.54);
      const zoom = mix(1/ratio,1,u) * (1 - away*Math.min(.35,.14+total/2500));
      frames.push({ transform: `translate(${x+dx}px,${y+dy}px) rotate(${angle}deg) scale(${zoom}) translate(${-px}px,${-py}px)` });
      const upright = `translate(-50%,-50%) rotate(${-angle}deg) scale(${1/zoom})`;
      door.push({ upright, zoom, angle: angle*Math.PI/180, away });
      dots.push({ transform: `translate(${px}px,${py}px) ` + upright, opacity: 1-smooth((t-.81)/.18) });
    }
    const runs = [], move = (el,keys) => {
      const a = el.animate(keys, { duration: ms, fill: 'both' });
      runs.push(a); return a;
    };
    plane.style.setProperty('--turn-ms',ms+'ms');
    plane.setAttribute('data-crossing',turn ? 'turn' : 'across');
    const camera = move(plane, frames);
    move(dot, dots);
    move(trail,[{ opacity: 1 },{ offset:.6, opacity:1 },{opacity:0}]);
    // Keep the lettering on the outside of the wall as the path swings past.
    // Only a short cross aisle needs the extra clearance.
    const bounds = line.getBBox();
    qa('.rm-door').forEach(e => {
      const outward = e.classList.contains('near') ? 1 : -1;
      const y0 = oy + sign*ratio*bounds.y, y1 = y0 + sign*ratio*bounds.height;
      const gap = Math.min(Math.abs(e.offsetTop-y0), Math.abs(e.offsetTop-y1));
      const w = e.offsetWidth, h = e.offsetHeight;
      move(e,door.map(({ upright, zoom, angle, away }) => {
        const half = (w*Math.abs(Math.sin(angle)) + h*Math.abs(Math.cos(angle))) / 2;
        const extra = Math.max(0, (half+13)/zoom-gap) * Math.min(1,away*3);
        return { transform: `translateY(${outward*extra}px) ` + upright };
      }));
    });
    const clear = () => {
      camera.onfinish = null; runs.forEach(a => a.cancel());
      plane.removeAttribute('data-crossing'); plane.style.removeProperty('--turn-ms');
      trail.remove(); dot.remove(); endCrossing = null;
      if(inside){
        host.removeAttribute('data-entering-pen');
        if(!calm())q('.rm-inside').animate([{opacity:.15,transform:'scale(.94)'},{opacity:1,transform:'scale(1)'}],{duration:200,easing:EASE});
      }
    };
    endCrossing = clear;
    camera.onfinish = clear;
  }
  const send = (t, a) => { const crossing = leaveLane(t, a); if(t==='look'&&a){const pos=rest(penOf(a));glide(pos.x,pos.y,C.GLIDE_MS);return;}
    if(t==='aisle'){glide(+a-map.clientWidth/2,map.scrollTop,450);return;} if (t === 'next' && !st.open && !st.end) { const R = R0(), v = seen(), on = Object.keys(R.rows).filter((l) => R.rows[l].some((p) => { const b = boxOf(R, p, st.flip), x = b.x + b.w / 2, y = b.y + b.h / 2; return x > v.x0 && x < v.x1 && y > v.y0 && y < v.y1; })), own = (st.eye || []).filter((l) => on.includes(l)); st.eye = own.length ? own : on; }      // the lanes in view
    const bz = st.bz; lastAct = t; reduce(st, t, a); if (st.bz !== bz) buzz(st.bzn); draw(); if (crossing) enterLane(crossing); };
  const grow = (on) => { clearTimeout(miniT); if (on) { if (!st.mini) { st.mini = true; set('.rm-mn', Mini(R0(), st)); follow(); if (!calm()) mn.animate([{ transform: 'scale(.5)', opacity: .5 }, { transform: 'none', opacity: 1 }], { duration: 200, easing: EASE }); } } else miniT = setTimeout(() => { if (pinned || (drag && drag.k === 'mini')) return; st.mini = false; set('.rm-mn', Mini(R0(), st)); follow(); }, 900); };   // the small map grows while the map is moved by hand, and shrinks again
  const toMini = (e) => { const s = q('.rm-mini svg').getBoundingClientRect(), pen = inGroup(R0(), st); if (pen && !st.pick) { st.listed = false; if (st.open !== pen) reduce(st, 'close'); reduce(st, 'close'); draw(); } const R = R0(), { top, bot } = free(), x = (e.clientX - s.left) / s.width * R.plan.W, y = (e.clientY - s.top) / s.height * R.plan.H; stop(); map.scrollLeft = onX(x) - map.clientWidth / 2; map.scrollTop = onY(y) - (top + bot) / 2; };
  const onClick = (e) => { if (moved) { moved = false; e.preventDefault(); return; } const hold = e.target.closest('[data-hold]');                    // the end of a drag is not a tap
    if (hold && host.contains(hold)) { if (e.detail !== 0) return; const t = performance.now();                 // a key press or a screen reader: one press arms, a second one commits
      if (armedAt && t - armedAt > C.ARM_MIN_MS && t - armedAt < C.ARM_MS) { armedAt = 0; send(hold.getAttribute('data-hold')); } else { armedAt = t; hold.setAttribute('data-phase', 'armed'); hold.querySelector('span').textContent = 'Press again to finish'; } return; }
    const on = e.target.closest('[data-act]'), quick = e.target.closest('.rm-key,.rm-stp,.rm-pad,.rm-ar'), g = quick ? quick.className : '', a0 = on ? on.getAttribute('data-a') : '', t = e.timeStamp || performance.now(), pick = !!st.pick && !st.sheet, z = view.k + (st.inp || ''), took = { t, x: e.clientX, y: e.clientY, g, a: a0, z, pick };
    if (st.mini && !e.target.closest('.rm-mn')) { pinned = false; st.mini = false; set('.rm-mn', Mini(R0(), st)); follow(); if (!on) return; }      // a tap anywhere else puts the small map away
    if (e.detail && t - lastKey.t < (g && g === lastKey.g ? (g === 'rm-ar' ? 300 : 0) : C.CARD_GUARD_MS) && Math.hypot(e.clientX - lastKey.x, e.clientY - lastKey.y) < C.BOUNCE_PX * scale() && !(pick && lastKey.pick && a0 !== lastKey.a && z === lastKey.z)) { if (!g) { lastKey.t0 = lastKey.t0 || lastKey.t; if (t - lastKey.t0 < 700) lastKey.t = t; } return; }      // a double tap counts once, on every key: what has just taken the place of the first does not take the second. Only in the same spot and with nothing tapped in between, so a quick hand is not held up; steppers, the step keys and number keys take every tap
    if (recording() && e.target.closest('.rm-map,.rm-inside')) {
      if (!on || on.disabled || on.dataset.act === 'record') { lastKey = took; send('sheetX'); return; }
      reduce(st, 'sheetX');
    }
    const el = on; if (!el || !host.contains(el) || el.disabled) { if (e.target.closest('.rm-map') && (st.open || st.end) && !st.pick && !st.sheet) { lastKey = took; send('close'); } return; } const act = el.getAttribute('data-act'); if (!act) return;                 // a tap on the floor closes the card
    if (act === 'next' || act === 'back') { if (t - lastStep < C.STEP_GUARD_MS) return; lastStep = t; }                         // a glove bounce steps once, a fast thumb is not held up
    if (act === 'mini') { pinned = !st.mini; st.mini = pinned; set('.rm-mn', Mini(R0(), st)); follow(); return; }
    if (['save', 'finishGo', 'scanned', 'setdose'].includes(act) && t - sheetAt < C.SHEET_GUARD_MS) return;                                     // and never confirms a sheet it has just opened
    lastKey = took; send(act, el.hasAttribute('data-a') ? el.getAttribute('data-a') : undefined); };
  const onInput = (e) => { if (!e.target.matches('[data-find]')) return; reduce(st, 'find', e.target.value); const l = q('.rm-find-l'); if (!l.style.minHeight) l.style.minHeight = l.offsetHeight + 'px'; l.innerHTML = DoseList(R0(), st); part['.rm-ov'] = null; };   // the field keeps its place and its keyboard: only the list under it changes
  /* drags: the card goes down with the finger to close, the map follows a mouse (a finger moves it natively) */
  const onDown = (e) => { moved = false; stop(); const el = e.target.closest('[data-hold]'), p = { x: e.clientX, y: e.clientY, s: scale() };
    if (el && host.contains(el)) { if (performance.now() - sheetAt < C.SHEET_GUARD_MS) return; el.setAttribute('data-phase', 'holding'); clearTimeout(holdT); holdT = setTimeout(() => send(el.getAttribute('data-hold')), C.HOLD_MS); return; }
    if (e.button > 0) return;
    if (recording() && e.target.closest('.rm-grab,.rm-shh')) { drag = Object.assign(p, { k: 'record', el: q('.rm-sh') }); return; }
    if (st.sheet && !(recording() && e.target.closest('.rm-map'))) return; if (e.target.closest('.rm-mini')) { drag = Object.assign(p, { k: 'mini', big: st.mini }); grow(true); e.preventDefault(); return; }
    if (e.target.closest('.tabs')) return; const long = e.target.closest('.rm-bd[data-more]'); if (long && e.pointerType !== 'mouse') return; if (long) { drag = Object.assign(p, { k: 'bd', el: long, t: long.scrollTop }); return; }                 // what scrolls by itself is left alone
    if (e.target.closest('.rm-pn')) drag = Object.assign(p, { k: 'pn', el: pn }); else if (e.target.closest('.rm-inside')) drag = Object.assign(p, { k: 'pen', el: q('.gp') }); else if (e.target.closest('.rm-map')) { hand = 0; if (e.pointerType === 'mouse') drag = Object.assign(p, { k: 'map', el: map, l: map.scrollLeft, t: map.scrollTop, vx: 0, vy: 0, px: e.clientX, py: e.clientY, pt: performance.now() }); else drag = Object.assign(p, { k: 'touch', l: map.scrollLeft, t: map.scrollTop }); } };
  const onMove = (e) => { if (!drag) return; const dx = (e.clientX - drag.x) / drag.s, dy = (e.clientY - drag.y) / drag.s; if (drag.k === 'mini') { if (moved || Math.hypot(dx, dy) > 4) { moved = true; toMini(e); } return; }
    if (!moved && Math.hypot(dx, dy) < C.SLOP) return; if (drag.k === 'touch') { if (Math.hypot(map.scrollLeft - drag.l, map.scrollTop - drag.t) > 44) grow(true); return; }
    if (drag.k === 'pn' && !moved && Math.abs(dx) > Math.abs(dy)) { drag = null; return; } moved = true; drag.dy = dy; drag.dx = dx;
    if (drag.k === 'record') { drag.el.style.transform = `translateY(${Math.max(0, dy)}px)`; return; }
    if (drag.k === 'bd') { drag.el.scrollTop = drag.t - dy; return; } if (drag.k === 'pen') { drag.el.style.transform = Math.abs(dy) > Math.abs(dx) ? `translateY(${dy * .7}px)` : `translateX(${dx * .7}px)`; return; }
    if (drag.k === 'map') { const n = performance.now(); map.style.cursor = 'grabbing'; map.scrollLeft = drag.l - dx; map.scrollTop = drag.t - dy; if (Math.hypot(dx, dy) > 44) grow(true); if (n - drag.pt > 16) { drag.vx = (e.clientX - drag.px) / drag.s / (n - drag.pt); drag.vy = (e.clientY - drag.py) / drag.s / (n - drag.pt); drag.px = e.clientX; drag.py = e.clientY; drag.pt = n; } return; }
    if (atRest(st) || st.pick) return; pn.style.transform = `translateY(${dy < 0 ? Math.max(-14, dy * .2) : dy}px)`; };
  const onUp = (e) => { clearTimeout(holdT); const el = q('[data-hold][data-phase="holding"]'); if (el) el.removeAttribute('data-phase');   // letting go early cancels
    const d = drag; drag = null; if (d && d.k === 'mini') { const inn = d.big && !moved && !st.pick && inGroup(R0(), st); if (!moved && d.big && !inn && e.type === 'pointerup') toMini(e); if (moved || inn) { grow(false); pinned = false; } else pinned = true; moved = true; setTimeout(() => { moved = false; }, 0); return; } if (d && (d.k === 'touch' || d.k === 'map') && st.mini) grow(false); if (!d || !moved) return; setTimeout(() => { moved = false; }, 0);
    if (d.k === 'record') { d.el.style.transform = ''; if (d.dy > 64 && e.type === 'pointerup') send('sheetX'); return; }
    if (d.k === 'pen') { d.el.style.transform = ''; if (e.type !== 'pointerup' || st.pick) return; const pen = inGroup(R0(), st), l = laneWay(R0(), laneOf(pen), st.flip), n = Math.abs(d.dy) > Math.abs(d.dx) ? (d.dy > 60 ? l[l.indexOf(pen) + 1] : d.dy < -60 ? l[l.indexOf(pen) - 1] : '') : ''; if (n) send('stall', n); else if (Math.abs(d.dx) > 70) { st.listed = false; if (st.open !== pen) reduce(st, 'close'); send('close'); } return; }
    if (d.k === 'map') { map.style.cursor = ''; glide(map.scrollLeft - d.vx * 220, map.scrollTop - d.vy * 260, 420); return; }
    if (d.k === 'pn') { pn.style.transform = ''; if (!atRest(st) && !st.pick && d.dy > 64) send('close'); } };
  /* two fingers: the map grows and shrinks with them, between the widest view where every pen can be hit and one pen across the glass. A trackpad's pinch comes as a wheel with ctrl */
  const kMax = () => scaleOf(R0(), st.w) * 1.9, two = (t) => { const h = host.getBoundingClientRect(), z = scale(); return { d: Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY), x: ((t[0].clientX + t[1].clientX) / 2 - h.left) / z, y: ((t[0].clientY + t[1].clientY) / 2 - h.top) / z }; };
  const zoomTo = (k, x, y, at) => { const k2 = Math.max(kMin(R0()), Math.min(kMax(), k)); if (Math.abs(k2 / view.k - 1) < .004) return; const p = at || { x, y }; pinch = { w: { x: (map.scrollLeft + p.x - view.ox) / view.k, y: (map.scrollTop + p.y - view.oy) / view.k }, s: { x, y } }; if (!recording() && (st.open || st.end)) reduce(st, 'close'); reduce(st, 'scale', Math.abs(k2 / scaleOf(R0(), st.w) - 1) < .03 ? 0 : k2); draw(); pinch = null; };
  let fing = null; const onTouch = (e) => { if (e.touches.length !== 2 || !e.target.closest('.rm-map') || (st.sheet && !recording())) return; e.preventDefault(); const t = two(e.touches); if (!fing) { stop(); fing = { d: t.d, x: t.x, y: t.y, t }; grow(true); } fing.t = t; const r = Math.max(kMin(R0()), Math.min(kMax(), view.k * t.d / fing.d)) / view.k;
    plane.style.transformOrigin = `${map.scrollLeft + fing.x}px ${map.scrollTop + fing.y - view.oy}px`; plane.style.transform = `translate(${t.x - fing.x}px,${t.y - fing.y}px) scale(${r})`; };    // under two fingers the map is scaled as one picture: were it drawn anew, the pen under a finger would be replaced and that finger would fall silent
  const offTouch = (e) => { if (!fing || e.touches.length > 1) return; const f = fing; fing = null; plane.style.transform = ''; grow(false); zoomTo(view.k * f.t.d / f.d, f.t.x, f.t.y, f); };   // it is drawn at its new size when they leave
  const onWheel = (e) => { if (!e.target.closest('.rm-map') || (st.sheet && !recording())) return; stop(); if (!e.ctrlKey) { grow(true); grow(false); return; } e.preventDefault(); if (st.inp) return; const h = host.getBoundingClientRect(), z = scale(); zoomTo(view.k * Math.exp(-e.deltaY * .012), (e.clientX - h.left) / z, (e.clientY - h.top) / z); };
  const onScroll = () => { if (!q('.rm-pn')) return; if (q('.rm-hd')) follow(); }, ups = ['pointerup', 'pointercancel'];
  host.addEventListener('click', onClick); host.addEventListener('input', onInput); host.addEventListener('pointerdown', onDown); host.addEventListener('touchmove', onTouch, { passive: false }); ['touchend', 'touchcancel'].forEach((n) => host.addEventListener(n, offTouch)); host.addEventListener('wheel', onWheel, { passive: false }); map.addEventListener('scroll', onScroll, { passive: true }); window.addEventListener('pointermove', onMove); ups.forEach((n) => window.addEventListener(n, onUp)); draw();
  if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (host.getAttribute('data-init')) { view.k = 0; Object.keys(part).forEach((k) => { part[k] = null; }); draw(); } });
  host.__st = st; host.__do = send; host.__view = view;
  return () => { stop(); clearTimeout(toastT); clearTimeout(holdT); clearTimeout(miniT); host.removeEventListener('click', onClick); host.removeEventListener('input', onInput); host.removeEventListener('pointerdown', onDown); host.removeEventListener('touchmove', onTouch); ['touchend', 'touchcancel'].forEach((n) => host.removeEventListener(n, offTouch)); host.removeEventListener('wheel', onWheel); window.removeEventListener('pointermove', onMove); ups.forEach((n) => window.removeEventListener(n, onUp)); host.removeAttribute('data-init'); host.innerHTML = ''; };
}
/* single parts for the component sheets, drawn by the same functions: a pen, the card, the small map, a sheet */
function mountPart(el) { let o = {}; try { o = JSON.parse(el.getAttribute('data-part') || '{}'); } catch (e) { o = {}; }
  const st = initState(o); (o.do || []).forEach((e) => reduce(st, e[0], e[1])); const R = ROOMS[st.room]; el.classList.add('rm', 'rm-bare');
  if (o.part === 'stall') { const R2 = floorFor(R), k = o.k || kOf(R2, st), b = boxOf(R2, penOf(o.s), st.flip); if (o.s.includes('#')) el.innerHTML = `<div class="gp"><div class="${slotOf(R, o.s) ? 'bank' : 'loose'}">${Cell(R2, st, o.s)}</div></div>`; else { const B = { x: 0, y: 0, w: Math.round(b.w * k), h: Math.round(b.h * k), side: b.side }; el.style.width = B.w + 'px'; el.style.height = B.h + 'px'; el.innerHTML = `<div class="rm-pl">${Pen(R2, st, o.s, B)}</div>`; } }
  if (o.part === 'panel') el.innerHTML = `<section class="rm-pn">${PanelHTML(R, st)}</section>`;
  if (o.part === 'bit') { el.innerHTML = `<section class="rm-pn">${PanelHTML(R, st)}</section>`; const pn = el.firstChild, b = pn.querySelector(o.sel); pn.replaceChildren(b); pn.style.minHeight = 0; }   // one part of the card on its own, the very same one
  if (o.part === 'mini') el.innerHTML = `<div class="rm-mn">${Mini(floorFor(R), st)}</div>`;
  if (o.part === 'sheet') el.innerHTML = `<section class="rm-sh">${SheetHTML(R, st)}</section>`;
  el.__st = st; el.setAttribute('data-init', '1'); }

class Component extends DCLogic {
  renderVals() { return {}; }
  componentDidMount() { this.bt = setTimeout(() => this.boot(), 0); }
  componentWillUnmount() { clearTimeout(this.bt); (this.kills || []).forEach((k) => k && k()); }
  boot() { document.querySelectorAll('.rm-part:not([data-init])').forEach(mountPart);
    const hosts = [...document.querySelectorAll('.rm-host')].filter((h) => !h.getAttribute('data-init'));
    this.kills = hosts.map((h) => { h.setAttribute('data-init', '1'); return mountRoom(h); }); }
}
