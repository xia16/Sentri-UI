// E8: Duplicate room: no name of a copy lies over that of another one, and every number can be read
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('yE8', async (U) => {
  const T = () => U.peek(() => [...window.__flow.flEl.querySelectorAll('div')].filter((e) => /^(rgb\(31, 93, 62\))$/.test(getComputedStyle(e).backgroundColor) && e.style.pointerEvents === 'none' && e.style.transform.indexOf('-50%') >= 0).map((e) => { const b = e.getBoundingClientRect(); return { t: e.innerText.replace(/\s+/g, ' ').trim(), l: b.left, r: b.right, o: b.top, u: b.bottom, cut: [...e.querySelectorAll('span')].some((s) => s.scrollWidth > s.clientWidth + 1 && s.clientWidth) }; }));
  const look = async (n, name) => { const l = await T(), over = []; l.forEach((a, i) => l.slice(i + 1).forEach((b) => { if (Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1 && Math.min(a.u, b.u) - Math.max(a.o, b.o) > 1) over.push(a.t + ' / ' + b.t); })); await U.shot(name); U.ok(l.length > 0 && !over.length, name + ': ' + l.length + ' tags, over each other: ' + JSON.stringify(over)); U.ok(l.every((q) => /\d$/.test(q.t) && (n > 1 || !q.cut)), 'numbers: ' + l.map((q) => q.t).join(' | ')); return l; };
  const num = async (n) => { await U.tap('[data-fl-in="dupn"]', 300); await U.key('ControlOrMeta+a', 100); await U.type(n, 1900); };
  await U.farm(); await U.edit(); await U.press('Plan', 1800); await U.tag('Room 2', 'room'); await U.tap('[data-fl="rsz:open"]', 900); await U.press('Duplicate room', 1800);
  const l1 = await look(1, 'one'); U.ok(/Farrowing Room \d+/.test(l1[0].t), 'one copy has its whole name: ' + l1[0].t);
  for (const n of [2, 3, 8, 14, 30]) { await num(String(n)); await look(n, 'n' + n); }
  await U.press('3D', 2000); await look(30, 'd30'); await num('14'); await look(14, 'd14'); await num('3'); await look(3, 'd3'); await num('1'); await look(1, 'd1');
});
