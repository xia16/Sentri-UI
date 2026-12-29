// B25, B26: the ID field of a group pen says when nobody or more than one has the digits; gilts stay gilts when their pens hold one pig. (round 38)
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('tB25', async (U) => {
  const { V, see } = require('../view_see.cjs')(U), line = () => U.peek(() => { const e = document.querySelector('[data-gpfound]'); return e ? e.textContent : null; });
  const field = async (w) => { await U.tap('[data-gpfind]', 300); await U.key('Meta+A', 100); await U.key('Backspace', 100); for (const c of w) { await U.type(c); await U.wait(120); } await U.wait(700); };
  await U.farm(); await V.room('g3'); await V.pen('A2', 2200); const ids = await U.peek(() => window.__l3.gpPeople('g3', 'A2').map((p) => p.id)); U.say(ids);
  await field('50'); U.ok((await line()) === '', 'two digits: nothing yet'); await U.shot('0'); await field('5040'); U.ok((await line()) === 'Nothing found', 'nobody has 5040: ' + (await line())); await U.shot('1none'); await U.key('Enter', 700); U.ok((await line()) === 'Nothing found', 'it still says so after Enter: ' + (await line()));
  await field('20'); U.ok(!(await line()), 'two digits: it goes'); const one = ids.filter(Boolean)[1].slice(-4); await field(one); let s = await see('one match'); await U.shot('2one'); U.ok(s.card.indexOf(ids.filter(Boolean)[1]) >= 0, 'one match opens the pig'); await U.key('Escape', 1200);
  await V.back('g3'); await V.pen('A1', 2200); await field('205'); const l = await line(); await U.shot('3many'); U.ok(/^\d+ have it$/.test(l), 'several: ' + l); await U.key('Escape', 900); await U.key('Escape', 900);
  // ----- B26
  await V.back('g3'); await V.up(); await V.room('q1'); const who = () => U.peek(() => { const c = window.__l3; return JSON.stringify([Object.keys(c.IP.cell.q1).filter((k) => c.IP.cell.q1[k].kind).map((k) => k + c.IP.cell.q1[k].kind + (c.IP.cell.q1[k].n || 1)), c.gpPeople('q1', 'A1').map((p) => p.id)]); }); U.say(await who());
  await U.edit(); await U.tag('A', 'lane', 1200); const l0 = await U.peek(() => [...document.querySelectorAll('[data-fl-in]')].map((e) => e.getAttribute('data-fl-in'))); const k = l0.find((x) => /^pp/.test(x)); await U.tap('[data-fl-in="' + k + '"]', 300); await U.key('Meta+A', 100); await U.type('1'); await U.key('Enter', 1000); await U.shot('4edit'); await U.press('Done', 2600); await V.pen('A1', 1800); s = await see('A1 with one pig per pen'); await U.shot('5gilt'); U.say(await who()); U.ok(!/Gestation day|Sow /.test(s.card) && /gilt/i.test(s.card + (await who())) && !/sow/.test(await who()), 'B26: a gilt stays a gilt');
  U.ok(!U.errs.length, 'no errors');
});
