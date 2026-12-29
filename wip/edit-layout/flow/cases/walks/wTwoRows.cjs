// round 45: two kinds of pens with the same name, size and number of pigs say in the list where they stand
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), H = require(process.env.FLOW + '/tools/pened.cjs');
walk('wTwoRows', async (U) => {
  const rows = () => U.peek(() => [...document.querySelectorAll('[data-hov]')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter((t) => /^Nursery pen/.test(t)));
  const more = async () => { const i = (await H.ed(U)).parts.findIndex((p) => p.k === 'drinker'); await U.tap('[data-fl="ed:part:' + i + '"]', 900); await U.tap('[data-fl="ed:dn:1"]', 900); await U.tap('[data-fl="ed:keep"]', 900); await U.press('Done', 1800); };
  await H.open(U, 'Nursery 2', 'A'); await more(); await U.press('Leave them', 1000); await U.press('Add pens', 1200); let r = await rows(); await U.shot('lanes'); U.ok(r.length === 2 && /10 pigs · lane A/.test(r[0]) && /10 pigs · lane B/.test(r[1]), 'by their lanes: ' + r.join(' / '));
  // one pen of lane B: now both kinds stand in lane B
  await U.tap('[data-fl="pick:close"]', 800); await U.key('Escape', 800); const b3 = async () => { const t = (await U.tags()).find((x) => x.text === 'B5'); if (t) await U.at(t.x, t.y, 900); }; await U.tag('B', 'lane', 1200); await b3(); if (!(await U.has('[data-fl="onedel"]'))) await b3(); await U.press('Edit only pen B5', 1800); await more();
  if (await U.has('[data-fl="sameno"]')) await U.tap('[data-fl="sameno"]', 800); await U.press('Add pens', 1200); r = await rows(); await U.shot('pens'); U.ok(r.length === 2 && /A1–A26, B5$/.test(r[0]) && /B1–B4, B6–B26$/.test(r[1]), 'by their pens (B5 is of the kind of lane A now): ' + r.join(' / '));
});
