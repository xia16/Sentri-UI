// B33, B36, B41: a kind picked in the Pigs card ends with the card; in an open room the pigs of the other kinds go out of sight with it; the card is of the place the bar names. (round 38)
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('tB33', async (U) => {
  const { V, see } = require('../view_see.cjs')(U), esc = async () => { await U.key('Escape', 1200); };
  const vf = () => U.peek(() => { const v = window.__l3.ui().vf; return v ? v.kind + ':' + v.id : ''; });
  // how many pigs of each kind are drawn in the open room, and the signs that are seen
  const drawn = () => U.peek(() => { const c = window.__l3, rm = c.rooms.find((r) => r.id === c.ui().roomId), out = { flags: [...c.labels.values()].filter((L) => L.kind === 'flag' && L.vis && L.roomId === rm.id).length }, of = new Map(); Object.keys(rm.penRec).forEach((p) => rm.penRec[p].adds.forEach((a) => of.set(a[1], c.IP.cell[rm.id][p].kind))); const seen = new Set(), m4 = new c.T.Matrix4(); c.gpMeshes(rm).forEach((m) => m.userData.items.forEach((o, i) => { m.getMatrixAt(i, m4); const e = m4.elements; if (Math.hypot(e[0], e[1], e[2]) > 1e-4) seen.add(o); })); [...of.keys()].forEach((o) => { const k = of.get(o); out[k] = out[k] || [0, 0]; out[k][1]++; if (seen.has(o)) out[k][0]++; }); return out; });
  const row = (w) => U.A.locator('[data-zone="panel"] [data-a^="kind:"]', { hasText: w }).first(), kind = async (w) => { const b = await row(w).boundingBox(); await U.at(b.x + 40, b.y + b.height / 2, 1300); };
  await U.farm(); const pigs = async () => { await U.tap('[data-a="pigspanel"]', 1200); };
  await pigs(); U.say('rows', await U.peek(() => [...document.querySelectorAll('[data-zone="panel"] [data-a]')].map((e) => e.getAttribute('data-a')))); await kind('Weaners'); U.ok(!!(await vf()), 'weaners are shown on the farm: ' + (await vf())); await U.shot('1weaners'); await U.press('Close', 1200); U.ok(!(await vf()), 'B33: the X ends it: ' + (await vf())); await U.shot('2closed');
  await pigs(); await kind('Weaners'); await U.tap('[data-a="find"]', 1200); U.ok(!!(await vf()), 'Search over the card keeps it'); await esc(); U.ok(!!(await vf()) && /^Pigs/.test(await V.txt()), 'and it is there after Esc'); await pigs(); U.ok(!(await vf()) && !(await V.txt()), 'the Pigs button ends it too: ' + (await vf()));
  await pigs(); await kind('Weaners'); await U.tap('[data-a="devices"]', 1300); U.ok(!(await vf()), 'Devices in its place ends it'); await esc();
  await pigs(); await kind('Weaners'); await esc(); U.ok(!(await vf()), 'Esc too');
  // ----- B36
  await V.room('g1'); const d0 = await drawn(); U.say('all', d0); await pigs(); await kind('Boars'); let d = await drawn(); await U.shot('3boars'); U.say('boars', d); U.ok(d.sow[0] === 0 && d.boar[0] === d.boar[1] && d.boar[1] > 0, 'B36: only the boars are drawn'); U.ok(d.flags <= d0.flags && d.flags === 0, 'no sign over a pen that is out of sight: ' + d.flags);
  await kind('Sows'); d = await drawn(); await U.shot('4sows'); U.say('sows', d); U.ok(d.boar[0] === 0 && d.sow[0] === d.sow[1], 'only the sows'); await U.press('Plan', 1300); await U.shot('4plan'); d = await drawn(); U.ok(d.boar[0] === 0, 'in Plan too'); await U.press('3D', 1300);
  await U.press('Close', 1300); d = await drawn(); await U.shot('5all'); U.ok(d.boar[0] === d.boar[1] && d.sow[0] === d.sow[1] && d.flags === d0.flags, 'the X: every pig and sign is back: ' + JSON.stringify(d));
  await pigs(); await kind('Boars'); await V.pen('C3'); let s = await see('a sow that is out of sight'); d = await drawn(); await U.shot('6c3'); U.ok(/C3/.test(s.card) && d.sow[0] === d.sow[1], 'a click on a pen that is pale opens it, and everyone is back: ' + JSON.stringify(d));
  await esc(); await V.back('g1');
  // ----- B41: up with the card open
  const num = async (n) => { const t = await V.txt(), b = await V.bar(), p = (/Pigs ([\d,]+)/.exec(b) || [])[1], sum = (t.match(/(Sows|Boars|Gilts|Weaners|Growers|Finishers) ([\d,]+)/g) || []).reduce((a, x) => a + +x.replace(/\D/g, ''), 0); U.say(n, b.slice(0, 40), '| ' + t.slice(0, 110)); U.ok(p && +p.replace(',', '') === sum, 'B41 ' + n + ': the kinds add up to the number in the bar: ' + p + ' ' + sum); };
  await pigs(); await num('room'); for (let i = 0; i < 3; i++) { await U.press('Up one level', 1500); await num('up ' + (i + 1)); } await U.shot('7farm');
  // a group pen that is open keeps its pigs, and the kind goes with the card
  await esc(); await V.room('q1'); await pigs(); const g = await V.txt(); U.say(g); await V.pen('A1', 2200); await U.shot('8open'); s = await see('q1 A1'); await esc(); await U.wait(900); d = await drawn(); U.say(d); U.ok(Object.keys(d).every((k) => k === 'flags' || d[k][0] === d[k][1]), 'everyone is back after the open pen closed');
  U.ok(!U.errs.length, 'no errors');
});
