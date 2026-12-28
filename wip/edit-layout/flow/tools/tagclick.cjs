// tagclick.cjs: opens the first pen of each of the 92 real rooms (cases/pens/rooms.json) and clicks, in thought, on every number tag: in its middle and a third
// of its width to the left and to the right. Counts the tags where the pig found there is another one than the tag names, and those that find nobody.
//   . env; DBG=1 ROOT=<one> OUT=<dir> [SHARD=0/4] node tools/tagclick.cjs [room,room]
const { hands } = require('./farmer.cjs'), fs = require('fs'), path = require('path'), CASES = path.join(__dirname, '..', 'cases', 'pens') + path.sep;
(async () => {
  const only = (process.argv[2] || '').split(',').filter(Boolean), doc = JSON.parse(fs.readFileSync(CASES + 'rooms.json', 'utf8')), sh = (process.env.SHARD || '').split('/').map(Number);
  doc.rooms = doc.rooms.filter((r, i) => (!only.length || only.includes(r.name)) && (!sh[1] || i % sh[1] === sh[0]));
  let x = 0; doc.rooms.forEach((r) => { r.at.x = x; const t = doc.types.find((q) => q.id === r.lanes[0].runs[0].type); x += Math.max(t.w * r.lanes[0].runs[0].n, t.l) + 900; });
  const U = await hands('tag' + (sh[0] || 0), {}); await U.farm(); await U.peek(() => { const f = window.__l3; if (f.props.onWide) f.props.onWide(true); }); await U.wait(500);
  await U.peek((d) => { const f = window.__l3, K = window.__PK, M = f.M(); d.types.forEach((t) => { if (t.baseName) { const p = K.PRESETS.find((q) => q.name === t.baseName); t.base = t.preset = p && p.id; } }); Object.keys(M).forEach((k) => delete M[k]); Object.assign(M, d); f.sample = false; f.blankPlan = false; f.sync('all'); f.IPfull = f.introPlan(false); f.IP = f.IPfull; f.afterVm(); f.reframe(200); f.put({}); }, doc); await U.wait(600);
  const S = { rooms: 0, pens: 0, tags: 0, other: 0, none: 0, edge: 0 }, rows = [];
  for (const r of doc.rooms) {
    await U.peek((id) => window.__l3.goRoom(id), r.id); await U.wait(300); await U.peek(() => window.__l3.viewPick('A1')); await U.wait(950);
    const q = await U.peek(() => { const f = window.__l3, g = f.gpS(); if (!g || !g.pigs || !f.gpTagEl) return null; const o = { pigs: g.pigs.length, tags: 0, other: 0, none: 0, edge: 0 };
      [...f.gpTagEl.children].forEach((e) => { const t = e.textContent.replace('!', ''), b = e.getBoundingClientRect(), at = (d) => { const h = f.gpHitAt({ clientX: b.left + b.width * (0.5 + d), clientY: b.top + 9 }); return h ? (h.pig.p.id || 'No ID').endsWith(t) || (!t && !!h.pig.p.st) : null; }; if (e.querySelector('i')) return; o.tags++; const m = at(0); if (m === false) o.other++; else if (m === null) o.none++; if (at(-0.33) === false || at(0.33) === false) o.edge++; }); return o; });
    await U.peek(() => { const f = window.__l3; if (f.gpS()) f.gpClose(true); }); S.rooms++; if (!q) continue; if (q.tags > 1) S.pens++; ['tags', 'other', 'none', 'edge'].forEach((k) => { S[k] += q[k]; }); if (q.other + q.none || q.edge > q.tags * 0.2 || process.env.ALL) rows.push(r.name + ' ' + q.tags + ' tags of ' + q.pigs + ' pigs: another pig ' + q.other + ', nobody ' + q.none + ', an end on another pig ' + q.edge);
  }
  console.log(rows.join('\n')); console.log('SUM ' + JSON.stringify(S)); await U.close(); process.exit(0);
})();
