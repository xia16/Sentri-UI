// Farm view: the bar for what is picked beside an open card (21), a batch that is still moving in (24), Esc on the pages of a batch (26), the task without filters (25), the fan's last change (31).
process.env.DBG = '1'; // (what is read here is read from the page itself)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('h_view4_a', async (U) => {
  const V = require(process.env.FLOW + '/tools/viewhands.cjs')(U);
  const box = (q) => U.peek((q) => [...document.querySelectorAll(q)].map((e) => { const b = e.getBoundingClientRect(); return { l: Math.round(b.left), r: Math.round(b.right), t: e.innerText.trim(), a: e.getAttribute('data-a') }; }).filter((b) => b.r > b.l), q);
  await U.farm(); await V.room('g2'); await U.press('Select', 1000); await U.tag('A', 'lane', 900); await U.press('Devices', 1000);
  const bar = async (w) => { const c = (await box('[data-a="selcancel"]'))[0], acts = await box('[data-a^="act:"]'), arr = await box('[data-a^="actstep:"]'), p = (await box('[data-zone="panel"]'))[0], end = Math.max(...acts.concat(arr).map((x) => x.r)); U.ok(acts.length > 0 && end <= c.l && (!p || c.r <= p.l), w + ': the actions end before Cancel, Cancel before the card (' + acts.map((x) => x.t).join(', ') + '; ' + end + ' <= ' + c.l + (p ? ', ' + c.r + ' <= ' + p.l : '') + ')'); return acts; };
  await bar('Devices open'); await U.shot('bar_dev'); await U.press('Ventilation fan', 900); const acts = await bar('Fan open'); await U.shot('bar_fan');
  const last = await V.scr(await U.peek((a) => { const b = document.querySelector('[data-a="' + a + '"]').getBoundingClientRect(); return { x: b.right - 6, y: b.top + b.height / 2 }; }, acts[acts.length - 1].a)); await U.at(last.x, last.y, 700); { const say = await U.peek(() => (document.body.innerText.match(/[^\n]*preview: nothing[^\n]*/) || [''])[0]); U.ok(/for 48 sows/.test(say), 'a click on the end of the last action does that: ' + say); }
  await U.key('Escape', 700); await U.key('Escape', 700); await V.back('g2'); await V.up();
  // 24
  await V.room('fr4'); await V.pen('A2'); await U.press('Batch 33', 1000); const t1 = await V.txt(); await U.shot('batch33'); U.ok(/26 of 48 sows/.test(t1), 'the batch: ' + t1.slice(0, 90)); await U.tap('[data-a="task:move"]', 1000); const t2 = await V.txt(); await U.shot('task33'); U.ok(/of 48 moved in/.test(t2) && /48 sows/.test(t2), 'the task: ' + t2);
  await V.back('fr4'); await V.up();
  // 26, 25
  await V.room('fr2'); await V.pen('A9'); await U.press('Batch 32', 900); await U.press('All dates', 900); const at = async () => (await V.txt()).slice(0, 40), seen = [await at()];
  for (let i = 0; i < 3; i++) { await U.key('Escape', 1000); seen.push(await at()); await U.shot('esc' + (i + 1)); }
  U.ok(/^All dates/.test(seen[0]) && /^Batch 32/.test(seen[1]) && /Sow/i.test(seen[2]) && !/^Batch/.test(seen[2]) && seen[3] === '', 'Esc goes back page by page: ' + seen.join(' | '));
  U.ok((await V.view()) === 'room', 'and the room stays open'); await U.key('Escape', 1300); U.ok((await V.view()) === 'farm', 'one more Esc: the farm');
  await V.room('fr2'); await V.pen('A9'); await U.press('Batch 32', 900); await U.tap('[data-a="task:post"]', 1000); const t3 = await V.txt(); await U.shot('task32'); U.ok(!/All parities|All rooms/.test(t3), 'no field that does nothing: ' + t3.slice(0, 90));
  await U.key('Escape', 900); const b1 = await at(); await U.key('Escape', 900); const b2 = await at(); U.ok(/^Batch 32/.test(b1) && !/^Batch/.test(b2) && b2, 'Esc from the task: ' + b1 + ' | ' + b2);
  await U.press('Batch 32', 900); await U.press('All dates', 900); await U.tap('[data-a="donetask"]', 900); await U.press('Compare', 1200); await U.shot('compare');
  await V.back('fr2'); await V.up();
  // 31
  const pill = async (k) => { const p = await V.scr(await U.peek((k) => { const r = document.querySelector('[data-fanpill]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * k }; }, k)); await U.at(p.x, p.y, 700); };
  await V.room('n2'); await U.press('Devices', 900); await U.press('Ventilation fan', 900); U.ok(/G. Hansen/.test(await V.txt()), 'the fan before'); await pill(0.7); U.ok(/G. Hansen/.test(await V.txt()), 'not applied yet: still the last one'); await U.press('Apply 30 %', 900); U.ok(/You · just now/.test(await V.txt()), 'applied: mine'); await pill(0.5); const f = await V.txt(); await U.shot('fan'); U.ok(/You · just now/.test(f) && /Apply/.test(f), 'moved on: still mine, ' + f);
});
