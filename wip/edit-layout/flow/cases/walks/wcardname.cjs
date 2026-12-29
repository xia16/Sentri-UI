// The card of a picked path gets longer when Exact sizes is opened: the names of rooms, sections and zones on the map make way for it, and are back when it is closed. (round 45)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('wcardname', async (U) => {
  const H = require(process.env.FLOW + '/tools/farmat.cjs')(U);
  const under = () => U.peek(() => { const l = window.__flow, c = l.pathEl.querySelector('[data-exact]'), b = c && c.closest('[style*="right:12px"]').getBoundingClientRect(); if (!b) return 'no card'; return [...l.labels.values()].filter((L) => /^(zone|sec|room)$/.test(L.kind) && L.el.style.display !== 'none' && +(getComputedStyle(L.el).opacity) > 0.05).filter((L) => { const q = L.el.getBoundingClientRect(); return q.width && Math.min(q.right, b.right) - Math.max(q.left, b.left) > 1 && Math.min(q.bottom, b.bottom) - Math.max(q.top, b.top) > 1; }).map((L) => L.el.textContent).join(', '); });
  await U.farm(); await U.edit(); await H.draw([[73.6, -49], [73.6, 4]]); await H.click(await H.scr(73.6, -30), 1200);
  // (the map is moved a little each time: another name stands just below the card)
  const pan = (dx, dy) => U.peek((q) => { const l = window.__flow; l.panBy(q[0], q[1]); l.dirty = true; }, [dx, dy]); let n = 0, bad = [];
  for (const d of [[0, 0], [60, 0], [60, 0], [0, 30], [0, 30], [0, 30], [-60, 0], [0, 30], [0, 30], [60, 0], [0, 30]]) {
    await pan(d[0], d[1]); await U.wait(500); const a = await under(); await U.press('Exact sizes', 700); const b = await under(); if (a || b) { bad.push(n + ': ' + a + ' / ' + b); await U.shot('bad' + n); } else if (n % 4 === 0) await U.shot('open' + n); await U.press('Exact sizes', 700); n++;
  }
  U.ok(!bad.length, n + ' places of the map: no name under the card, closed and open ' + bad.join(' | ')); U.ok(!U.errs.length, 'no errors');
}, { vw: +process.env.VW || 1280, vh: +process.env.VH || 720 });
