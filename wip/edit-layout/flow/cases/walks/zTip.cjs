// the box that comes up over a pen in Farm view holds what it says: nothing sticks out of it, in 3D and Plan
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const room = async (U, id) => { const t = (await U.tags('room')).find((q) => q.room === id); if (!t) throw new Error('no name for ' + id); await U.at(t.x, t.y, 2400); };
walk('zTip', async (U) => {
  await U.farm();
  const sees = () => U.peek(() => { const e = window.__l3.tipEl; if (!e || e.style.display === 'none') return null; const b = e.getBoundingClientRect(); return { t: e.innerText.replace(/\s+/g, ' '), w: Math.round(b.width), h: Math.round(b.height), out: [...e.querySelectorAll('*')].filter((x) => { const q = x.getBoundingClientRect(); return q.width && (q.right > b.right + 1 || q.left < b.left - 1 || q.bottom > b.bottom + 1); }).map((x) => x.textContent).slice(0, 2) }; });
  for (const id of ['fr4', 'fr2', 'g2', 'n1', 'q1', 'sick']) { if ((await U.state()).view === 'room') { await U.press('Up one level', 1300); await U.press('Up one level', 1500).catch(() => 0); if (!(await U.tags('room')).some((q) => q.room === id)) await U.press('Up one level', 1500).catch(() => 0); }
    await room(U, id); for (const plan of [0, 1]) { if (plan) await U.press('Plan', 1500); let n = 0; const bad = []; for (const t of (await U.tags('pen')).slice(0, 14)) { await U.hover({ x: t.x, y: t.y }, 130); const q = await sees(); if (!q) continue; n++; if (q.out.length) bad.push(q.t + ' (out: ' + q.out + ')'); if (n === 3) await U.shot(id + plan); } U.ok(n > 0 && !bad.length, id + (plan ? ' Plan' : ' 3D') + ': ' + n + ' boxes, not whole: ' + (bad[0] || 'none')); if (plan) await U.press('3D', 1200); } }
});
