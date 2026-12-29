// lowline.cjs: the line or message at the bottom of the map beside the bar at the bottom left, for walks (round 36, point 12). Reads the page, changes nothing.
//   const B = require(process.env.FLOW + '/tools/lowline.cjs')(U);  await B.step('Add door', () => U.press('Add door', 900), 'picture');
// one line only, with the bottom edge and the height of the bar when it stands beside it, else above it; never cut, never under the card
module.exports = (U) => {
  const look = () => U.peek(() => { const vis = (e) => { for (let q = e; q && q !== document.body; q = q.parentElement) { const s = getComputedStyle(q); if (+s.opacity < 0.1 || s.visibility === 'hidden' || s.display === 'none') return false; } return e.getBoundingClientRect().width > 2; }, R = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; };
    const z = [...document.querySelectorAll('[aria-label="Zoom in"]')].filter(vis)[0], bar = z && z.parentElement, p = document.querySelector('[data-panel],[data-edcard]');
    const box = [...document.querySelectorAll('div')].filter((e) => { const s = getComputedStyle(e), b = e.getBoundingClientRect(); return /rgb\(255, 255, 255\)|rgba\(255, 255, 255, 0\.9/.test(s.backgroundColor) && b.top > innerHeight - 175 && b.height >= 28 && b.height < 110 && b.width > 90 && e.innerText.trim() && (!bar || (e !== bar && !bar.contains(e))) && !e.closest('[data-panel],[data-edcard],[data-pcard],aside,[role=menu]') && !e.closest('[data-k]') && vis(e); }).filter((e, i, a) => !a.some((o) => o !== e && o.contains(e)));
    return { bar: bar && R(bar), panel: p && vis(p) ? R(p) : null, box: box.map((e) => Object.assign(R(e), { tx: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 70), cut: e.scrollWidth > e.clientWidth + 1 })) }; });
  let low = 0, barH = 0;
  const same = async (n, shot) => { await U.wait(500); const q = await look(), x = q.box[q.box.length - 1]; if (q.bar) { low = q.bar.b; barH = q.bar.b - q.bar.t; } if (!x) { U.ok(false, n + ': no line at the bottom'); await U.shot('none_' + n.replace(/\W+/g, '_')); return null; }
    const h = x.b - x.t, beside = !q.bar || x.l >= q.bar.r || x.r <= q.bar.l, r = Math.round; U.ok(q.box.length === 1, n + ': one line, not ' + q.box.length + (q.box.length > 1 ? ' (' + q.box.map((b) => b.tx).join(' / ') + ')' : ''));
    if (beside && Math.abs(x.b - low) < 40) U.ok(Math.abs(x.b - low) < 1.5 && Math.abs(h - barH) < 1.5, n + ': ' + r(x.t) + ' to ' + r(x.b) + ', the bar ' + r(low - barH) + ' to ' + r(low) + '  "' + x.tx + '"'); else U.ok(!!q.bar && x.b <= q.bar.t - 6 && h >= barH - 1.5, n + ': above the bar, ' + r(x.t) + ' to ' + r(x.b) + ', the bar begins at ' + r(q.bar ? q.bar.t : 0) + '  "' + x.tx + '"');
    U.ok(!x.cut && (!q.panel || x.r <= q.panel.l || x.b <= q.panel.t || x.t >= q.panel.b), n + ': nothing of it is cut or under the card'); if (shot) await U.shot(shot); return x; };
  const step = async (n, fn, shot) => { try { await fn(); return await same(n, shot); } catch (e) { U.ok(false, n + ' was not reached: ' + String(e.message || e).slice(0, 160)); await U.shot('stuck_' + n.replace(/\W+/g, '_')); } };
  const free = async () => { for (let i = 0; i < 6 && await U.peek(() => { const F = window.__flow.FL; return F && (F.add || F.sel || F.pk || F.pick || F.ed) ? 1 : 0; }); i++) await U.key('Escape', 400); };
  return { look, same, step, free };
};
