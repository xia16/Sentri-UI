// round 42, F26: Start from says the same numbers as Add pens, the editor begins with them, and no pen stands in a list twice
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const P = require(process.env.FLOW + '/tools/pened.cjs');
walk('zF26', async (U) => {
  // every stage is opened in turn and read: name, size, pigs
  const read = async () => { const got = [], g = U.A.locator('[data-has]'), take = async () => got.push(...await U.peek(() => [...document.querySelectorAll('[data-hov][role="button"]')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()))); await take(); const n = await g.count(); for (let i = 0; i < n; i++) { if ((await g.nth(i).getAttribute('aria-expanded')) !== 'true') { await g.nth(i).scrollIntoViewIfNeeded(); await U.wait(300); const b = await U.locBox(g.nth(i)); await U.at(b.x + 60, b.y + b.height / 2, 400); } await take(); } return [...new Set(got)]; };
  const twice = (l) => { const n = {}; l.forEach((t) => { const k = t.replace(/ \d+ pigs.*$/, ''); n[k] = (n[k] || 0) + 1; }); return Object.keys(n).filter((k) => n[k] > 1); };
  await U.farm(); await U.edit();
  for (const room of ['Gestation 1', 'Nursery 1']) {
    await U.tag(room, 'room', 2200); await U.tag('A', 'lane', 1200); await U.press('Add pens', 900); const a = await read(); await U.shot(room.replace(' ', '') + '_add');
    await U.tap('[data-fl="np:open"]', 1500); const c = (await read()).filter((t) => !/^Empty pen/.test(t)); await U.shot(room.replace(' ', '') + '_start'); U.say(room, a, c.filter((t) => a.indexOf(t) < 0));
    U.ok(!c.some((t) => a.indexOf(t) < 0), room + ': the same words in both lists: ' + c.filter((t) => a.indexOf(t) < 0).join(' | ')); U.ok(!twice(a).length && !twice(c).length, room + ': no pen twice: ' + twice(a).concat(twice(c)).join(' | '));
    await U.tap('[data-fl="ed:cancel"]', 1200); for (let i = 0; i < 4 && !(await U.tags('room')).length; i++) await U.key('Escape', 700); for (let i = 0; i < 4 && (await U.state()).view === 'room'; i++) await U.key('Escape', 700);
  }
  await U.tag('Gestation 1', 'room', 2200); await U.tag('A', 'lane', 1200);
  for (const [id, n] of [['sick', 2], ['gilt', 10], ['nursery', 10], ['grow', 14]]) {
    if (!(await U.has('[data-fl="np:open"]'))) await U.press('Add pens', 900); await U.tap('[data-fl="np:open"]', 1500); const t = '[data-fl="np:pick:' + id + '"]'; const g = U.A.locator('[data-has]'); for (let i = 0; !(await U.has(t)) && i < await g.count(); i++) if ((await g.nth(i).getAttribute('aria-expanded')) !== 'true') { await g.nth(i).scrollIntoViewIfNeeded(); await U.wait(300); const b = await U.locBox(g.nth(i)); await U.at(b.x + 60, b.y + b.height / 2, 400); }
    const said = await U.peek((q) => { const e = document.querySelector(q); return e ? +(/(\d+) pigs/.exec(e.innerText) || [0, 0])[1] : null; }, t); await U.tap(t, 1800); const per = await P.val(U, 'edper'); await U.shot(id); U.ok(said === n && +per === n, id + ': the list says ' + said + ', the editor ' + per); await U.tap('[data-fl="ed:cancel"]', 1200);
  }
  U.ok(!U.errs.length, 'no page error ' + U.errs[0]);
});
