// plans.cjs: turns the collected real rooms into build plans for case.cjs: what a farmer would click and type, lane by lane.
//   node tools/plans.cjs <rooms.json> <plans.json>
// A room keeps its rows, counts, sizes, walkways and cross alleys. Things that lie inside a pen (`inside`) are the pen's own fittings and are listed in `inside`, not built here.
const fs = require('fs'), L = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const LET = (i) => (i >= 26 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + (i % 26));
const kind = (r, stage) => {
  const p = String(r.pen).toLowerCase(), one = r.w < 100;
  if (r.notPen) return 'Space';
  if (one) return /free|self/.test(p) ? 'Free-access stall' : 'Gestation stall';
  if (/crate/.test(p) && !/without/.test(p)) return 'Farrowing crate';
  if (/farrow/.test(p)) return 'Free farrowing pen';
  if (/boar|collect|mating|breeding|service/.test(p)) return 'Boar pen';
  if (/sick|recover|treat|separat|quarant|rest pen|out of use|spare|reserve/.test(p)) return 'Sick pen';
  if (/gilt/.test(p)) return 'Gilt pen';
  if (/wean-to/.test(p)) return 'Wean-to-finish pen';
  if (/deck/.test(p)) return 'Flat-deck nursery';
  if (/nurs|wean|climate/.test(p)) return 'Nursery pen';
  if (/straw|litter|bed/.test(p)) return 'Straw yard';
  if (/sow|group|esf|gestat/.test(p) || /Gestation/.test(stage)) return 'Floor-fed group pen';
  return 'Grow-finish pen';
};
const m = (cm) => String(Math.round(cm) / 100);
// groups of the same pens with only a post or a panel between them (under 40 cm) are one group: the number says it
L.forEach((c) => c.lanes.forEach((l) => { const out = []; l.runs.forEach((r) => { const p = out[out.length - 1]; if (p && (p.pen === r.pen || (!p.notPen && kind(p, c.stage) === kind(r, c.stage))) && p.w === r.w && p.l === r.l && !r.notPen && (r.gapBefore || 0) < 40) { p.n += r.n; p.slack = (p.slack || 0) + (r.gapBefore || 0); } else out.push(Object.assign({}, r)); }); l.runs = out; }));
const out = L.map((c) => {
  const rows = c.lanes.filter((l) => !l.endRow && !l.inside && !l.at), ends = c.lanes.filter((l) => l.endRow), loose = c.lanes.filter((l) => l.at && !l.inside && !l.endRow), inside = c.lanes.filter((l) => l.inside);
  const al = c.alleys || [], N = (i) => LET(i), sig = (l) => JSON.stringify(l.runs.map((r) => [kind(r, c.stage), r.pen, r.n, r.w, r.l, r.gapBefore || 0]));
  const depth = (l) => Math.max.apply(0, l.runs.map((r) => r.l)), runs = (l) => l.runs.map((r, k) => { const q = { type: kind(r, c.stage), n: r.n, w: m(r.w), l: m(r.l) }; if (r.notPen) q.name = r.pen; if (k && r.gapBefore >= 40) q.gap = m(r.gapBefore); return q; });
  const str = (l, i) => N(i) + ': ' + l.runs.map((r, k) => (k && r.gapBefore >= 40 ? Math.round(r.gapBefore) + ', ' : '') + r.n + ' x ' + Math.round(r.w) + 'x' + Math.round(r.l)).join(', ');
  const lanes = [], want = [];
  rows.forEach((l, i) => {
    const q = { at: i ? 'right:' + N(i - 1) : 'first' }, same = i ? rows.findIndex((x, k) => k < i && sig(x) === sig(l)) : -1;
    if (same >= 0) q.like = N(same); else q.runs = runs(l);
    q.walk = { left: m(al[i] || 0) }; if (i === rows.length - 1 && al[i + 1] != null) q.walk.right = m(al[i + 1]);
    if (!i || (same < 0 && (l.runs[0].gapBefore || 0) !== (rows[0].runs[0].gapBefore || 0))) q.walk.front = m(l.runs[0].gapBefore || 0);
    if (l.face === 'left' || l.face === 'right') q.face = l.face;
    lanes.push(q); want.push(str(l, i));
  });
  ends.forEach((l, k) => { lanes.push({ at: l.endRow === 'front' ? 'door' : 'far', runs: runs(l) }); want.push(str(l, rows.length + k)); });
  const len = (l) => l.runs.reduce((s, r) => s + r.n * r.w + (r.gapBefore || 0), 0), far = ends.filter((l) => l.endRow === 'back').reduce((s, l) => Math.max(s, (l.fromWall || 0) + depth(l)), 0), near = ends.filter((l) => l.endRow === 'front').reduce((s, l) => s + depth(l), 0);
  const back = rows.length ? Math.round(c.room.l - near - far - Math.max.apply(0, rows.map(len))) : 0;
  const pk = rows.map(len).indexOf(Math.max.apply(0, rows.map(len))); if (rows.length && !far && back >= 0) lanes[pk].walk.back = m(back);
  if (rows.length) ends.forEach((l, k) => { const e = lanes[rows.length + k]; e.walk = l.endRow === 'front' ? { lanes: m(Math.min.apply(0, rows.map((x) => x.runs[0].gapBefore || 0))) } : l.fromWall ? undefined : { lanes: m(Math.max(0, back - ends.filter((x) => x !== l && x.endRow === 'back' && l.fromWall == null && x.fromWall).reduce((s, x) => s + depth(x), 0))) }; if (!e.walk) delete e.walk; });
  const flags = []; if (inside.length) flags.push('inside'); if (loose.length) flags.push('loose'); if (c.room.outline) flags.push('outline'); if (c.lanes.some((l) => l.runs.some((r) => r.shapes || r.outline))) flags.push('shapes');
  return { id: c.id, name: 'R', weight: c.weight, stage: c.stage, title: c.title, flags: flags, inside: inside.map((l) => str(l, 0).slice(3)), loose: loose.map((l) => str(l, 0).slice(3)), lanes: lanes, want: { w: Math.round(c.room.w), l: Math.round(c.room.l), tol: 30, lanes: want } };
});
fs.writeFileSync(process.argv[3], JSON.stringify(out, null, 1)); console.log(out.length + ' plans, ' + out.filter((p) => p.lanes.some((l) => (l.runs || []).some((r) => r.type === 'Space'))).length + ' with a space that is no pen, flags: ' + JSON.stringify(out.reduce((s, p) => { p.flags.forEach((f) => { s[f] = (s[f] || 0) + 1; }); return s; }, {})));
