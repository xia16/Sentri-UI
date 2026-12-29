const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
// The card of Search grows with what it finds: the names of the map step aside from it at once.
walk('tfind', async (U) => {
  const under = () => U.peek(() => {
    const p = document.querySelector('[data-zone="panel"]'), r = p.getBoundingClientRect(), names = /^(Quarantine|Quarantine 1|Isolation Zone|Nursery|Nursery 1|Nursery 2|Gestation 3|Sick room)$/, seen = [], out = [];
    const all = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = all.nextNode(); n; n = all.nextNode()) { const t = n.nodeValue.trim(); if (!names.test(t) || p.contains(n)) continue; const e = n.parentElement, g = document.createRange(); g.selectNode(n); const b = g.getBoundingClientRect(); if (b.width < 4 || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue; seen.push(t); if (b.left < r.right && b.right > r.left && b.top < r.bottom && b.bottom > r.top) out.push(t); }
    return { seen: seen.length, out };
  });
  await U.farm(); await U.press('Search', 900);
  for (const q of ['G2 B14', 'nurs']) { await U.key('Meta+a', 80); await U.type(q, 1100); await U.shot(q.replace(' ', '')); const l = await under(); U.ok(l.seen > 0 && !l.out.length, '"' + q + '": no name of the map under the card of Search (' + l.seen + ' names seen): ' + l.out.join(', ')); }
}, process.env.SMALL ? { vw: 1280, vh: 720 } : undefined);
