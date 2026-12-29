// verify1 helpers on top of h.cjs
const H = require('./h.cjs');
exports.open = async (board, tag, o) => {
  const S = await H.open(board, tag, o);
  const { page } = S;
  S.dump = async (label) => {
    const r = await page.evaluate(() => [...document.querySelectorAll('[data-fl],[data-pre],[data-tgt],[data-gap],[data-edpart],[aria-label],[data-fl-in]')].filter(e => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; }).map(e => { const b = e.getBoundingClientRect(); const k = e.getAttribute('data-fl') ? 'fl:' + e.getAttribute('data-fl') : e.getAttribute('data-pre') ? 'pre:' + e.getAttribute('data-pre') : e.getAttribute('data-tgt') != null ? 'tgt:' + e.getAttribute('data-tgt') : e.getAttribute('data-gap') != null ? 'gap' : e.getAttribute('data-edpart') ? 'ed:' + e.getAttribute('data-edpart') : e.getAttribute('data-fl-in') ? 'in:' + e.getAttribute('data-fl-in') : 'aria:' + e.getAttribute('aria-label'); return k + '@' + Math.round(b.x) + ',' + Math.round(b.y) + ' ' + Math.round(b.width) + 'x' + Math.round(b.height); }));
    console.log('DUMP', label || '', r.filter(x => !/^pre:|aria:3D model|aria:Labels|aria:Zoom|aria:Fit|aria:More view/.test(x)).join(' | '));
  };
  S.clickSel = async (sel, nth) => { const b = await S.box(sel, nth); await page.mouse.click(b.x, b.y); await page.waitForTimeout(700); return b; };
  S.drag = async (from, to, o2) => { o2 = o2 || {}; await page.mouse.move(from.x, from.y); await page.mouse.down(); await page.mouse.move(from.x + (o2.kick || -30), from.y + 5, { steps: 4 }); await page.waitForTimeout(300); await page.mouse.move(to.x, to.y, { steps: o2.steps || 16 }); await page.waitForTimeout(o2.hold || 400); if (o2.mid) await S.shot(o2.mid); await page.mouse.up(); await page.waitForTimeout(o2.after || 800); };
  S.fl = (k) => S.box('[data-fl="' + k + '"]');
  S.focus = () => page.evaluate(() => { const i = document.activeElement; return { tag: i.tagName, v: i.value, s: i.selectionStart, e: i.selectionEnd, k: i.getAttribute && i.getAttribute('data-fl-in') }; });
  S.pigs = () => page.evaluate(() => { const f = window.__flow; let n = 0, vis = 0; const T = f && f.T; if (f && f.scene) f.scene.traverse((o) => { if (/pig/i.test(o.name || '') || (o.userData && (o.userData.pig || o.userData.kind === 'pig'))) { n++; let v = o.visible, p = o.parent; while (v && p) { v = p.visible; p = p.parent; } if (v) vis++; } }); return { n, vis }; });
  return S;
};
