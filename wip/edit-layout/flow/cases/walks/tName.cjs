// the name of a picked space steps aside for its rings, but not onto the pens of the lane beside it while there is free floor
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('tName', async (U) => {
  const over = () => U.peek(() => { const f = window.__flow, r = f.flRoom(), L = [...f.labels.values()].find((x) => x.kind === 'lane' && /Lying/.test(x.text)), a = L.el.getBoundingClientRect(), b = f.flEl.getBoundingClientRect(), rm = f.flRm(), D = f.Dv().room[r.id], pts = [];
    for (let x = a.left + 4; x < a.right - 3; x += 6) for (let y = a.top + 4; y < a.bottom - 3; y += 6) pts.push([x - b.left, y - b.top]); const box = (p) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map((s) => { const q = f.flScr(rm, p.u + s[0] * p.su / 2, p.v + s[1] * p.sv / 2); return [q.x, q.y]; }), pens = D.pens.map(box); return +(pts.filter((p) => pens.some((q) => f.inPoly(q, p[0], p[1]))).length / pts.length).toFixed(2); });
  await U.farm(); await U.edit(); await U.press('Add room', 900); await U.at(1010, 760, 2300); await U.type('Group room'); await U.key('Enter', 700); await U.face(2);
  await U.press('Add the first lane', 900); await U.press('Add pens', 600); await U.press('Free-access stall', 900); await U.type('10'); await U.key('Enter', 900);
  await U.press('Add space', 1000); await U.tap('[data-fl="spot:0:right"]', 1000); await U.type('Lying area'); await U.key('Enter', 800); let o = await over(); U.ok(o === 0, 'picked: ' + o + ' of the name lies on pens'); await U.shot('1');
  for (const cm of ['4', '6', '8']) { if (!(await U.has('[data-fl-in="pz:w:0"]'))) await U.tap('[data-fl="exact:group"]', 600); const i = U.A.locator('[data-fl-in="pz:w:0"]').first(); const b = await i.boundingBox(); await U.page.mouse.click(b.x + b.width / 2, b.y + b.height / 2, { clickCount: 3 }); await U.type(cm); await U.key('Enter', 900); o = await over(); U.ok(o === 0, cm + ' m: ' + o); await U.shot('w' + cm); }
  await U.press('Plan', 1500); o = await over(); U.ok(o === 0, 'Plan: ' + o); await U.shot('plan');
});
