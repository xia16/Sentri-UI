// D18, second part: a pig stays with her own pen: a lane renamed, deleted, made anew with an old letter, letters changed round.
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('vuD18b', async (U) => {
  const V = require(process.env.FLOW + '/tools/viewhands.cjs')(U), tag = (w, c) => String(w[c] || 'none').split(':')[0], n = (w) => Object.keys(w).length;
  const ren = async (l, t) => { await U.tag(l, 'lane', 900); await U.tap('[data-fl-in="name"]', 500); await U.key('Meta+A', 100); await U.type(t); await U.key('Enter', 1300); };
  const del = async (l) => { await U.tag(l, 'lane', 900); await U.tap('[data-fl="dellane"]', 1300); }, edit = () => U.press('Edit layout', 2300), done = () => U.press('Done', 2300);
  await U.farm(); await V.room('g2'); const w0 = await V.who('g2'), own = (w, m) => Object.keys(w).filter((c) => { const l = c.replace(/\d+$/, ''), f = m[l]; return !f || tag(w, c) !== tag(w0, f + c.slice(l.length)); });
  const same = async (what, m) => { const w = await V.who('g2'), bad = own(w, m), k = Object.values(m), all = Object.keys(w0).filter((c) => k.indexOf(c.replace(/\d+$/, '')) >= 0).length; U.ok(!bad.length && n(w) === all, what + ': ' + n(w) + ' of ' + all + ' sows, each in her own pen' + (bad.length ? ', wrong: ' + bad.slice(0, 5).map((c) => c + '=' + w[c]).join(' ') : '')); };
  // letters changed round, a group moved in its lane is in uL7 (lanes)
  await edit(); await ren('A', 'X'); await ren('B', 'A'); await ren('X', 'B'); await done(); await same('A and B changed round', { A: 'B', B: 'A', C: 'C', D: 'D' });
  await edit(); await ren('A', 'Z'); await U.key('Meta+z', 1200); await done(); await same('renamed and undone', { A: 'B', B: 'A', C: 'C', D: 'D' });
  // lane B (the sows of A) goes, and a new lane at the left gets the letter B: it is another lane, without her sows
  await edit(); await del('B'); await U.press('Add lane', 1000); const p = (await U.tags('lane')).find((q) => q.text === 'A'); await U.shot('1_add');
  const spot = await U.peek(() => [...document.querySelectorAll('[data-fl^="spot:"]')].map((e) => { const b = e.getBoundingClientRect(); return { k: e.getAttribute('data-fl'), l: e.getAttribute('aria-label'), x: b.left + b.width / 2, y: b.top + b.height / 2 }; })); U.say(spot);
  const s = spot[0], q = await V.scr(s); await U.at(q.x, q.y, 1500); await U.shot('2_spot'); U.say((await U.panel()).slice(0, 200));
  await U.press('Same as lane', 1500).catch((e) => U.say(String(e))); await U.shot('3_same'); U.say((await U.state()).room.lanes); await done(); await same('a new lane B', { A: 'B', C: 'C', D: 'D' }); await U.shot('4_view');
});
