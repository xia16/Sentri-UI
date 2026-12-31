// Round 47, a farm of two wings and eighteen rooms: every room with a sign has its name on the map, also beside the open list; a row that names one pig of a pen opens that pig, one that counts several opens the pen; Back goes over the pen to the list, with that row marked
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), { load } = require(process.env.FLOW + '/tools/viewfarm.cjs');
walk('r47large', async (U) => {
  const marks = () => U.peek(() => { const f = window.__l3; return f.M().rooms.filter((r) => { const q = f.IP.room[r.id]; return q && (q.urgent || q.need); }).map((r) => { const L = f.labels.get('room:' + r.id); return r.name + (L && L.el.offsetParent && +getComputedStyle(L.el).opacity > 0.5 ? '' : ' MISSING'); }); });
  await U.farm(); await load(U, 'cases/farms/two-wings.json'); let m = await marks(); await U.shot('farm'); U.ok(m.length > 5 && !m.some((t) => /MISSING/.test(t)), 'named on the farm: ' + m.join(', '));
  await U.tap('[data-a="look"]', 1800); m = await marks(); await U.shot('list'); U.ok(!m.some((t) => /MISSING/.test(t)), 'named beside the list: ' + m.join(', '));
  const rows = await U.peek(() => window.__l3.lkL.map((x, i) => ({ i: i, code: x.code, id: x.id, who: x.who, n: x.n }))), one = rows.find((x) => x.who), more = rows.find((x) => x.n > 1), pane = () => U.peek(() => (document.querySelector('[data-zone="panel"]') || { innerText: '' }).innerText.replace(/\s+/g, ' ').trim());
  await U.tap('[data-a="lkgo:' + one.i + '"]', 2500); let t = await pane(); await U.shot('pig'); U.ok(t.indexOf(one.who) === 0, 'the row of ' + one.who + ' opens it: ' + t.slice(0, 60));
  await U.press('Up one level', 1500); U.ok((await pane()).indexOf('Pen ' + one.code) === 0, 'Back is its pen'); await U.press('Up one level', 1800); t = await pane(); U.ok(/^Needs a look/.test(t), 'Back is the list: ' + t.slice(0, 40)); await U.tap('[data-a="lkgo:' + more.i + '"]', 2500); t = await pane(); U.ok(t.indexOf('Pen ' + more.code) === 0, 'a row for several opens the pen: ' + t.slice(0, 60));
});
