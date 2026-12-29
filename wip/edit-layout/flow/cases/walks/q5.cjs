// Suggest paths on the sample farm: Gestation 3 opens on a gap of 0.6 m and gets no path; the message names it, whole and readable, also in a narrow window. (The second time nothing changes, and the message says "No new paths" first)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('q5', async (U) => {
  await U.farm(); await U.edit();
  const said = () => U.peek(() => { const e = [...document.querySelectorAll('*')].filter((q) => q.children.length === 0 && /paths? added for|No new paths/.test(q.textContent) && q.getBoundingClientRect().width).pop(); if (!e) return null; const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect(), c = e.getBoundingClientRect(); return { t: e.textContent.trim(), cut: e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible', in: b.left >= 0 && b.right <= innerWidth + 1, h: Math.round(c.height) }; });
  for (const w of [1440, 1280]) { await U.page.setViewportSize({ width: w, height: w === 1440 ? 900 : 720 }); await U.wait(900); await U.press('Add path', 800); await U.press('Suggest paths', 900); const s = await said(); await U.shot('said_' + w); U.ok(s && /No path to Gestation 3/.test(s.t), w + ': the message names the room: ' + (s && s.t)); U.ok(s && !s.cut && s.in, w + ': all of it can be read ' + JSON.stringify(s)); await U.key('Escape', 400); }
});
