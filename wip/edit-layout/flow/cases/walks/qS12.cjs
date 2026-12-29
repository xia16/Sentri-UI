// S12: a pig keeps her number: the numbers of the pigs in group pens are the same whichever pen is opened first, and after a session in Edit layout
process.env.DBG = '1'; const { walk, hands } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('qS12', async (U) => {
  const read = (Q, back) => Q.peek((back) => { const f = window.__l3 || window.__flow, P = f.IPfull || f.IP, out = {}, ks = []; Object.keys(P.cell).forEach((r) => Object.keys(P.cell[r]).forEach((k) => { const c = P.cell[r][k]; if (c && c.kind) ks.push([r, k]); })); if (back) ks.reverse(); ks.forEach(([r, k]) => { const c = P.cell[r][k]; out[r + ':' + k] = f.gpGroupCell(r, k) ? f.gpPeople(r, k).map((p) => p.id).join() : c.tag || ''; }); return Object.keys(out).sort().map((k) => k + '=' + out[k]); }, back), all = (back) => read(U, back);
  const same = (a, b, t) => { const B = new Map(b.map((x) => x.split('='))), d = a.filter((x) => { const q = x.split('='); return B.has(q[0]) && B.get(q[0]) !== q[1]; }); U.ok(d.length === 0, t + ': ' + d.length + ' pens with another number' + (d[0] ? ', ' + d[0].slice(0, 90) + ' / ' + B.get(d[0].split('=')[0]).slice(0, 60) : '')); };
  await U.farm(); const a = await all(false), ids = a.map((x) => x.split('=')[1]).join().split(',').filter(Boolean); U.ok(new Set(ids).size === ids.length, ids.length + ' numbers, each once');
  // the page opened anew, as on another day, and the pens opened from the other end
  const V = await hands('qS12_again'); try { await V.farm(); same(a, await read(V, true), 'the page opened anew, the last pen first'); } finally { await V.close(); }
  // in Edit layout and out again, then the pens are opened from the other end
  await U.edit(); await U.press('Done', 1800); same(a, await all(true), 'opened in the other order after Edit layout');
  // a lane taken out and brought back
  await U.edit(); await U.tag('Nursery 1', 'room', 2600); await U.tag('A', 'lane', 1000); await U.press('Delete lane', 1200); await U.press('Back', 1200).catch(() => 0); await U.press('Done', 1800); const b = await all(true); same(a, b, 'a lane deleted'); U.say(a.length, b.length); const jb = b.map((x) => x.split('=')[1]).join().split(',').filter(Boolean); U.ok(new Set(jb).size === jb.length, 'each number once');
});
