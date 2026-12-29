// the dark note under a room's name can be read to its end, also at the edge of the window (13)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('g13', async (U) => {
  await U.farm(); await U.edit();
  for (const chat of [0, 1]) {
    if (chat) await U.press('Show chat', 1700);
    for (const r of ['Quarantine 1', 'Nursery 2', 'Gestation 1']) {
      const t = (await U.tags('room')).find((q) => q.text === r || q.text === r.replace(/^(\w{3})\w* /, '$1 ')) || (await U.tags('room')).find((q) => q.text.endsWith(r)); if (!t) { U.say('no tag', r); continue; } await U.hover({ x: t.x, y: t.y }, 1300);
      const q = await U.peek(() => { const f = window.__flow, m = f.renderer.domElement.getBoundingClientRect(), e = [...document.querySelectorAll('[data-k="room"] i')].filter((x) => x.textContent.trim().length > 5).pop(); if (!e) return null; const b = e.getBoundingClientRect(); return { t: e.textContent, l: b.left - m.left, r: m.right - b.right }; });
      U.ok(!!q && q.l >= 0 && q.r >= 0, r + (chat ? ', chat open' : '') + ': the note is in the picture (' + (q ? q.t + ', ' + Math.round(q.l) + ' px left, ' + Math.round(q.r) + ' px right' : 'none') + ')'); await U.shot(r.replace(/\W/g, '') + (chat ? '_chat' : '')); await U.hover({ x: 700, y: 860 }, 400);
    }
  }
});
