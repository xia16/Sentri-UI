// E17: Leads to: a door that was given a path and is dragged to another wall shows where it leads now
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('yE17', async (U) => { const H = require(process.env.FLOW + '/tools/farmat.cjs')(U);
  const on = () => U.peek(() => [...document.querySelectorAll('[data-panel] [role=radio],[data-panel] [aria-checked],[data-panel] [aria-pressed]')].map((e) => [e.innerText.replace(/\s+/g, ' ').trim(), e.getAttribute('aria-checked') || e.getAttribute('aria-pressed')].join('=')).filter((x) => /path|outside|room/i.test(x)));
  await U.farm(); await U.edit(); await U.press('Plan', 1200); const b1 = await H.box('Gestation 1'), b3 = await H.box('Gestation 3');
  await U.press('Add path', 900); await H.click(await H.scr(b1.x0 + 3, b1.z0 - 1), 600); await H.click(await H.scr(b3.x1 - 1, b1.z0 - 1), 600); await U.key('Enter', 900); await U.key('Escape', 900); await H.home();
  await U.tag('Gestation 2', 'room', 1800); const s = (await U.state()).room; await U.press('Add door', 800); const p = await U.pt(s.w / 2, s.l); await U.at(p.x, p.y, 1200); await U.press('A path', 900); const a = await on(); U.ok(a.filter((x) => /=true/.test(x)).length === 1 && a.some((x) => /path=true/i.test(x)), 'chosen: ' + JSON.stringify(a)); await U.shot('1picked');
  const t = (await U.tags('door')).find((x) => x.text === 'Door'), q = await U.pt(s.w, s.l / 2); await U.drag(t, { x: q.x + 30, y: q.y }, { ms: 1400 }); await U.shot('2dragged'); const b = await on(); U.ok(b.filter((x) => /=true/.test(x)).length === 1, 'dragged to another wall, one is ticked: ' + JSON.stringify(b));
  const t2 = (await U.tags('door')).find((x) => x.text === 'Door'), q2 = await U.pt(s.w / 2, s.l); await U.drag(t2, { x: q2.x, y: q2.y - 20 }, { ms: 1400 }); await U.shot('3back'); const c = await on(); U.ok(c.filter((x) => /=true/.test(x)).length === 1 && c.some((x) => /path=true/i.test(x)), 'and back: ' + JSON.stringify(c));
});
