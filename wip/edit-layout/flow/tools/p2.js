module.exports = [
[`function mergeRuns(l) { const out = []; l.runs.forEach((u) => { const p = out[out.length - 1]; if (p && p.type === u.type) p.n += u.n; else out.push(u); }); l.runs = out; }`,
`// (a run that starts a walkway after the one before it, or is mirrored where the one before is not, stays its own run)
const joinable = (p, u) => !!p && p.type === u.type && !(num(u.gap) && u.gap >= WALK) && (p.pattern || '') === (u.pattern || '');
function mergeRuns(l) { const out = []; l.runs.forEach((u) => { const p = out[out.length - 1]; if (joinable(p, u)) p.n += u.n; else out.push(u); }); l.runs = out; }`],
[`const merged = []; l.runs.forEach((u) => { const p = merged[merged.length - 1]; if (p && p.type === u.type) p.n += u.n; else merged.push(u); }); l.runs = merged; });`,
`const merged = []; l.runs.forEach((u) => { const p = merged[merged.length - 1]; if (joinable(p, u)) p.n += u.n; else merged.push(u); }); l.runs = merged; });`],
[`    d.types.push({ id: id, name: String(o.name).trim(), uses: uses.slice(), perPen: perPen, w: o.w, l: o.l, color: o.color != null ? o.color : d.types.length % 8 });`,
`    const nt = { id: id, name: String(o.name).trim(), uses: uses.slice(), perPen: perPen, w: o.w, l: o.l, color: o.color != null ? o.color : d.types.length % 8 };
    if (o.preset) nt.preset = o.preset;
    if (o.mine) nt.mine = true;
    if (o.hidden) nt.hidden = true;
    if (o.spec) nt.spec = clone(o.spec);
    d.types.push(nt);`],
[`    if (o.pens) r.pens = o.pens.map((p) => ({ type: typeRef(d, p.type).id, polygon: normPoly(p.polygon, 'A drawn pen') }));
    if (o.door) {`,
`    if (o.pens) r.pens = o.pens.map((p) => ({ type: typeRef(d, p.type).id, polygon: normPoly(p.polygon, 'A drawn pen') }));
    if (o.base && num(o.base.l)) r.base = { w: num(o.base.w) ? round(o.base.w) : 0, l: round(o.base.l) };
    if (o.door) {`],
[`    if (o.num != null) r.num = o.num;
    if (o.section !== undefined)`,
`    if (o.num != null) r.num = o.num;
    if (o.base !== undefined) { if (o.base === null) delete r.base; else r.base = { w: num(o.base.w) ? round(o.base.w) : 0, l: round(o.base.l) }; }
    if (o.section !== undefined)`],
[`      if (now[i] !== was) {
        (r.devices || []).forEach((x) => {`,
`      if (now[i] !== was) {
        (r.lanes || []).forEach((l) => { if (l.inline && l.inline.of === was) l.inline.of = now[i]; });
        (r.devices || []).forEach((x) => {`],
[`function removeLane(ctx, r, i) {
  const before = rowNames(r);
  r.lanes.splice(i, 1);`,
`function removeLane(ctx, r, i) {
  const before = rowNames(r);
  const kids = r.lanes.some((l) => l.inline);
  if (kids) pinNames(r);
  r.lanes.splice(i, 1);
  r.lanes.forEach((l) => { if (l.inline && l.inline.of === before[i]) delete l.inline; });`],
[`function shiftNote(Lt, firstOld, lastOld, by) {`,
`// every lane and row keeps the letter it has now, whatever is added or taken away round it
function pinNames(r) {
  const nm = rowNames(r);
  (r.lanes || []).concat(r.ends || []).forEach((x, i) => { if (!x.name) x.name = nm[i]; });
}
function freeName(r) {
  const used = new Set(rowNames(r));
  for (let k = 0; k < 26; k++) if (!used.has(letter(k))) return letter(k);
  fail('There are no letters left for another lane');
}
const rowsOf = (r) => (r.lanes || []).concat(r.ends || []);
// every run of one row: where its pens start (the number of the first)
function penStart(row, k) { let a = 0; for (let j = 0; j < k; j++) a += row.runs[j].n; return a; }
function shiftNote(Lt, firstOld, lastOld, by) {`],
[`  auto_layout(ctx) {`,
`  // ---------- the joined flow (18 Dec): a lane placed beside, in line or across; pens dragged in as runs, counted, spaced ----------
  // place_lane { room, beside: lane, side: 'left'|'right' } | { inline: lane, gap?, continue? } | { end: 'far'|'door' }, name?
  // 'beside' puts an empty lane a corridor away on that side of the lane (left and right are the room's own: across from the left wall as you walk in).
  // 'inline' with continue: the lane carries on after a walkway (same name, numbers go on); without: a new lane stands straight on from its end
  // 'end' puts an empty row across the room.
  place_lane(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room);
    r.lanes = r.lanes || [];
    if (o.end != null) {
      const at = endAt(o.end);
      pinNames(r);
      const nm = o.name ? nameVal(o.name) : freeName(r);
      if (rowNames(r).indexOf(nm) >= 0) fail('Lane ' + nm + ' is already in ' + r.name);
      r.ends = r.ends || [];
      r.ends.push({ at: at, runs: [], name: nm });
      ctx.info = { lane: r.lanes.length + r.ends.length - 1, name: nm, end: r.ends.length - 1 };
      ctx.rebuild.add(r.id);
      ctx.changes.push('Row ' + nm + ' added');
      return;
    }
    if (o.inline != null) {
      const i = laneIndex(r, o.inline), host = r.lanes[i], hn = rowNames(r)[i];
      if (o.continue) {
        if (!host.runs.length) fail('Lane ' + hn + ' has no pens yet: drag a pen type onto it first');
        if (host.cont) fail('Lane ' + hn + ' already carries on');
        const g = o.gap != null ? gapVal(o.gap) : INLINE_GAP;
        host.cont = { gap: g };
        ctx.info = { lane: i, name: hn, cont: true };
        ctx.rebuild.add(r.id);
        ctx.changes.push('Lane ' + hn + ' carries on after ' + g + ' cm');
        return;
      }
      if (r.lanes.some((l) => l.inline && l.inline.of === hn)) fail('Another lane already stands after lane ' + hn);
      pinNames(r);
      const nm = o.name ? nameVal(o.name) : freeName(r);
      if (rowNames(r).indexOf(nm) >= 0) fail('Lane ' + nm + ' is already in ' + r.name);
      const ln = { runs: [], name: nm, inline: { of: hn, gap: o.gap != null ? gapVal(o.gap) : INLINE_GAP } };
      if (host.flip) ln.flip = true;
      r.lanes.push(ln);
      ctx.info = { lane: r.lanes.length - 1, name: nm };
      ctx.rebuild.add(r.id);
      ctx.changes.push('Lane ' + nm + ' added after lane ' + hn);
      return;
    }
    // beside another lane, or the first lane of an empty room
    pinNames(r);
    const nm = o.name ? nameVal(o.name) : freeName(r);
    if (rowNames(r).indexOf(nm) >= 0) fail('Lane ' + nm + ' is already in ' + r.name);
    const ln = { runs: [], name: nm };
    if (o.beside == null) { if (r.lanes.length) fail('Say which lane the new one goes beside'); r.lanes.push(ln); }
    else {
      const g = roomGeom(r, typesMap(d)), i = laneIndex(r, o.beside), me = g.lanes[i], root = me.inline ? me.root : i;
      const right = o.side !== 'left', later = right === !g.rev;
      const at = later ? root + 1 : root;
      if (o.gap != null) ln.gap = gapVal(o.gap);
      r.lanes.splice(at, 0, ln);
    }
    ctx.info = { lane: r.lanes.indexOf(ln), name: nm };
    ctx.rebuild.add(r.id);
    ctx.changes.push('Lane ' + nm + ' added');
  },
  // a run of a pen type, n pens, into a lane or row: at the end (after the walkway if it was told to carry on), or at a join (at: the place it takes, 0 is first)
  add_run(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room), i = rowIndex(r, o.lane), row = rowsOf(r)[i], t = typeRef(d, o.type);
    const n = o.n == null ? 1 : o.n;
    if (!(n >= 1) || n !== Math.floor(n) || n > 500) fail('A run is a whole number of pens, from 1 to 500, not ' + n);
    row.runs = row.runs || [];
    const at = o.at == null || o.at === 'end' ? row.runs.length : o.at;
    if (!(at >= 0 && at <= row.runs.length) || at !== Math.floor(at)) fail('There is no place ' + at + ' in lane ' + nameAt(r, i));
    const run = { type: t.id, n: n };
    if (at === row.runs.length) {
      if (row.cont && row.runs.length) { run.gap = row.cont.gap; delete row.cont; } else if (row.runs.length) run.gap = 0;
    } else {
      if (at > 0) run.gap = 0; else row.runs[0].gap = 0;
    }
    if (o.gap != null && row.runs.length && at > 0) run.gap = gapVal(o.gap);
    const first = penStart(row, at);
    row.runs.splice(at, 0, run);
    mergeRuns(row);
    let k = 0;
    while (k < row.runs.length - 1 && penStart(row, k + 1) <= first) k++;
    ctx.info = { lane: i, name: nameAt(r, i), run: k, n: row.runs[k].n, first: first + 1 };
    ctx.rebuild.add(r.id);
    ctx.changes.push(n + ' ' + (n === 1 ? t.name.toLowerCase() : t.name.toLowerCase() + 's') + ' added to lane ' + nameAt(r, i));
  },
  // one run changed: n pens (0 takes the run out), the gap before it, mirrored pairs or the same each time, another pen type
  set_run(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room), i = rowIndex(r, o.lane), row = rowsOf(r)[i], k = o.run, ru = (row.runs || [])[k];
    if (!ru) fail('Run ' + (k + 1) + ' not found in lane ' + nameAt(r, i));
    const nm = nameAt(r, i), said = [];
    if (o.type != null) { ru.type = typeRef(d, o.type).id; said.push('Lane ' + nm + ': another pen type'); }
    if (o.pattern !== undefined) {
      if (!o.pattern || o.pattern === 'same') { delete ru.pattern; said.push('Lane ' + nm + ': every pen the same way'); }
      else { if (PATTERNS.indexOf(o.pattern) < 0) fail("A run's pattern is 'same' or 'mirror-pairs', not '" + o.pattern + "'"); ru.pattern = o.pattern; said.push('Lane ' + nm + ': pens in mirrored pairs'); }
    }
    if (o.gap !== undefined) {
      if (k === 0) fail('The first run of a lane has nothing before it');
      ru.gap = gapVal(o.gap);
      said.push(ru.gap >= WALK ? ru.gap + ' cm between the pens before and after' : 'No walkway there');
    }
    if (o.n !== undefined) {
      if (!(o.n >= 0) || o.n !== Math.floor(o.n) || o.n > 500) fail('A run is a whole number of pens, from 1 to 500, not ' + o.n);
      if (o.n === 0) { row.runs.splice(k, 1); if (!row.runs.length) delete row.cont; said.push('Run taken out of lane ' + nm); }
      else { const was = ru.n; ru.n = o.n; said.push('Lane ' + nm + ' run is now ' + o.n + (o.n > was ? ' (+' + (o.n - was) + ')' : ' (-' + (was - o.n) + ')')); }
    }
    if (!said.length) fail('set_run needs n, gap, pattern or type');
    mergeRuns(row);
    ctx.info = { lane: i, name: nm, run: Math.min(k, Math.max(0, row.runs.length - 1)) };
    ctx.rebuild.add(r.id);
    said.forEach((x) => ctx.changes.push(x));
  },
  remove_run(ctx, o) { OPS.set_run(ctx, { room: o.room, lane: o.lane, run: o.run, n: 0 }); },
  // a lane slid across the room: its corridor to the lane on one side grows by 'by' cm, to the other shrinks (neither below 0)
  move_lane(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room), g = roomGeom(r, typesMap(d)), i = laneIndex(r, o.lane), me = g.lanes[i], col = me.inline ? g.lanes[me.root] : me;
    const cols = g.lanes.filter((x) => !x.inline).sort((a, b) => a.x0 - b.x0), p = cols.indexOf(col), L = cols[p - 1], R = cols[p + 1];
    const by = round(Number(o.by));
    if (!num(by)) fail('Say how far to move: by, in cm');
    if (!L && !R) fail('A lane on its own has nothing to move against');
    const gl = L ? col.x0 - L.x1 : null, gr = R ? R.x0 - col.x1 : null;
    let b = by;
    if (L) b = Math.max(b, -gl);
    if (R) b = Math.min(b, gr);
    if (b === 0 && by !== 0) { return; }
    if (L) r.lanes[Math.max(L.i, col.i)].gap = gapVal(gl + b);
    if (R) r.lanes[Math.max(R.i, col.i)].gap = gapVal(gr - b);
    ctx.info = { lane: col.i, left: L ? gl + b : null, right: R ? gr - b : null };
    ctx.rebuild.add(r.id);
    ctx.changes.push('Lane ' + nameAt(r, col.i) + ' moved' + (L ? ' · ' + (gl + b) + ' cm from lane ' + nameAt(r, L.i) : '') + (R ? ' · ' + (gr - b) + ' cm from lane ' + nameAt(r, R.i) : ''));
  },
  // the room made long (and wide) enough for every pen in it: only for a room whose size was set by hand
  fit_room(ctx, o) {
    const d = ctx.d, r = roomRef(d, o.room);
    if (!(r.outline && r.outline.length === 4)) fail(r.name + ' already grows to fit its pens');
    const g = roomGeom(r, typesMap(d)), xs = r.outline.map((p) => p[0]), zs = r.outline.map((p) => p[1]);
    const W = round(Math.max(Math.max(...xs) - Math.min(...xs), g.dW)), L = round(Math.max(Math.max(...zs) - Math.min(...zs), g.dL));
    keepOrigin(d, r, () => { r.outline = [[0, 0], [W, 0], [W, L], [0, L]]; });
    ctx.rebuild.add(r.id);
    ctx.changes.push(r.name + ' is ' + (W / 100) + ' × ' + (L / 100) + ' m');
  },
  auto_layout(ctx) {`],
[`  const ctx = { d: d, changes: [], problems: [], rebuild: new Set(), moved: new Set(), gone: new Set(), made: [], rebuildAll: false };`,
`  const ctx = { d: d, changes: [], problems: [], rebuild: new Set(), moved: new Set(), gone: new Set(), made: [], rebuildAll: false, info: null };`],
[`gone: Array.from(ctx.gone), made: ctx.made };`, `gone: Array.from(ctx.gone), made: ctx.made, info: ctx.info };`],
];
