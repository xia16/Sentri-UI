// node check.mjs <roundDir>: the mechanical checks on every specimen of all.html. Prints findings grouped, then one summary line per check.
// cut: text wider or taller than its own box (ellipsis counts). wrap: a one-line part that runs to a second line. spill: text outside the control or card that holds it; anything outside the phone.
// overlap: two texts on top of each other. small: acted-on text under 13 px, any text under 11 px. target: a control under 44 x 44. contrast: under 4.5:1.
// frame: a specimen that does not show what its caption says (the open pen, the texts it must and must not hold).
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const root = process.env.SENTRI_ROOT;
const { playwright } = await import(pathToFileURL(path.join(root, 'scripts/playwright-path.mjs')).href);
const { routeFonts } = await import(pathToFileURL(path.join(root, 'scripts/font-route.mjs')).href);
const dir = process.argv[2];
const b = await playwright().chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1500, height: 1100 }, deviceScaleFactor: 1 });
const missing = new Set(); await routeFonts(ctx, root, missing);
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push('pageerror: ' + e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); }); page.on('requestfailed', (r) => errs.push('request failed: ' + r.url()));
await page.goto(pathToFileURL(path.resolve(dir, 'all.html')).href, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(900);
for (const u of missing) errs.push('font not served: ' + u);
const fontsOk = await page.evaluate(() => document.fonts.check("500 14px 'Plus Jakarta Sans'") && document.fonts.check("600 19px 'IBM Plex Mono'"));
const cells = await page.$$('.cell');
const found = [];           // { check, id, sel, text, detail }
let stats = { cells: 0, texts: 0, targets: 0, pairs: 0, framed: 0 };
for (const c of cells) {
  await c.scrollIntoViewIfNeeded();
  const res = await c.evaluate((cell) => {
    const id = cell.getAttribute('data-id'), kind = cell.getAttribute('data-kind'), root = cell.querySelector('.rm'), R = root.getBoundingClientRect();
    const ref = /^O[1256]$/.test(id);                                   // the options that were not picked are drawn as they are, not held to the checks
    const out = [], add = (check, el, detail) => out.push({ check, id, sel: (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : el.tagName.toLowerCase()), text: (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 44), detail });
    const shown = (el) => { const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; const cs = getComputedStyle(el); return cs.visibility !== 'hidden' && cs.display !== 'none'; };
    const all = [...root.querySelectorAll('*')].filter(shown);
    const leaves = all.filter((el) => !(el instanceof SVGElement) && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
    const ownLines = (el, cs) => { const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2; let m = 0; for (const n of el.childNodes) if (n.nodeType === 3 && n.textContent.trim()) { const rg = document.createRange(); rg.selectNodeContents(n); m = Math.max(m, rg.getBoundingClientRect().height / lh); } return m; };
    const textRect = (el) => { const rg = document.createRange(); rg.selectNodeContents(el); const r = rg.getBoundingClientRect(); return r; };
    const clip = (el) => { let r = { l: R.left, t: R.top, r: R.right, b: R.bottom }; for (let p = el.parentElement; p && root.contains(p); p = p.parentElement) { const cs = getComputedStyle(p); if (/(auto|scroll|hidden)/.test(cs.overflowX + cs.overflowY)) { const q = p.getBoundingClientRect(); r = { l: Math.max(r.l, q.left), t: Math.max(r.t, q.top), r: Math.min(r.r, q.right), b: Math.min(r.b, q.bottom) }; } } return r; };
    const inView = (el) => { const r = el.getBoundingClientRect(), k = clip(el); return r.left >= k.l - 1 && r.right <= k.r + 1 && r.top >= k.t - 1 && r.bottom <= k.b + 1; };
    const onTop = (el) => { const r = el.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!t && (t === el || el.contains(t) || t.contains(el)); };
    const scroller = (el) => { for (let p = el.parentElement; p && root.contains(p); p = p.parentElement) { const cs = getComputedStyle(p); if (/(auto|scroll)/.test(cs.overflowX + cs.overflowY)) return p; } return null; };
    const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
    const rgba = (s) => { const m = s.match(/[\d.]+/g).map(Number); return [m[0], m[1], m[2], m.length > 3 ? m[3] : 1]; };
    const over = (f, g) => [0, 1, 2].map((i) => f[i] * f[3] + g[i] * (1 - f[3]));
    const bgOf = (el) => { let stack = []; for (let p = el; p; p = p.parentElement) { const c = rgba(getComputedStyle(p).backgroundColor); if (c[3] > 0) { stack.push(c); if (c[3] >= 1) break; } } let g = [236, 238, 232]; for (let i = stack.length - 1; i >= 0; i--) g = over(stack[i], g); return g; };
    const box = '.rm-st,.rm-an,.rm-btn,.rm-key,.rm-k,.rm-go,.rm-ch,.rm-pill,.rm-sq,.rm-card,.rm-pn,.rm-sh,.rm-mid,.rm-act,.rm-toast,.rm-tu,.rm-tl,.rm-cl span,.rm-und,.rm-rw,.rm-stamp,.rm-pad button,.rm-stp,.rm-val';
    let texts = 0, targets = 0, pairs = 0; const seen = [];
    for (const el of leaves) {
      const cs = getComputedStyle(el), px = parseFloat(cs.fontSize), act = !!el.closest('button,[data-act]');
      texts++;
      if (!ref && (px < 11 || (act && px < 13))) add('small', el, px + 'px' + (act ? ' in a control' : ''));
      if (!ref && (el.scrollWidth > el.clientWidth + 1 && cs.display !== 'inline' || (cs.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth))) add('cut', el, 'needs ' + el.scrollWidth + 'px, has ' + el.clientWidth + 'px');
      if (!ref && !el.closest('.w') && el.closest('.rm-st,.rm-facts,.rm-mid,.rm-an,.rm-btn,.rm-key,.rm-k,.rm-go,.rm-ch,.rm-pill,.rm-fig,.rm-side,.rm-cp,.rm-act,.rm-shh h2,.rm-gl,.rm-tt,.rm-tu,.rm-door,.rm-ti,.rm-stamp,.rm-stp,.rm-val,.rm-fld') && !el.matches('.rm-shh p') && ownLines(el, cs) > 1.6) add('wrap', el, 'runs to ' + Math.round(ownLines(el, cs)) + ' lines');
      if (!inView(el) || !onTop(el)) continue;
      const tr = textRect(el), holder = el.closest(box);
      if (!ref && holder && kind !== 'stall' || (!ref && holder && holder.matches('.rm-st'))) { const h = holder.getBoundingClientRect(), pad = holder.matches('.rm-st') ? 8 : 0; if (tr.left < h.left + pad - 0.6 || tr.right > h.right - pad + 0.6 || tr.top < h.top - 0.6 || tr.bottom > h.bottom + 0.6) add('spill', el, 'text ' + Math.round(tr.left - h.left) + '..' + Math.round(tr.right - h.left) + ' in a ' + Math.round(h.width) + 'px ' + holder.className.split(' ')[0]); }
      if (kind !== 'stall' && !scroller(el) && (tr.left < R.left - 0.6 || tr.right > R.right + 0.6)) add('spill', el, 'outside the phone');
      const fg = rgba(cs.color), bg = bgOf(el); let op = 1; for (let p = el; p && root.contains(p); p = p.parentElement) op *= parseFloat(getComputedStyle(p).opacity);
      const f = over([fg[0], fg[1], fg[2], fg[3] * op], bg), l1 = lum(f), l2 = lum(bg), ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      if (!ref && ratio < 4.5) add('contrast', el, ratio.toFixed(2) + ':1 at ' + px + 'px');
      seen.push({ el, tr });
    }
    for (let i = 0; i < seen.length; i++) for (let j = i + 1; j < seen.length; j++) { const a = seen[i], c2 = seen[j]; if (a.el.contains(c2.el) || c2.el.contains(a.el)) continue; pairs++;
      const w = Math.min(a.tr.right, c2.tr.right) - Math.max(a.tr.left, c2.tr.left), h = Math.min(a.tr.bottom, c2.tr.bottom) - Math.max(a.tr.top, c2.tr.top); if (w > 1.5 && h > 1.5) add('overlap', a.el, 'with "' + c2.el.textContent.trim().slice(0, 24) + '" by ' + Math.round(w) + 'x' + Math.round(h)); }
    // icons and clips on top of text
    for (const g of all.filter((el) => el.matches('.rm-cl span,.rm-pk'))) { if (!inView(g) || !onTop(g)) continue; const q = g.getBoundingClientRect(); for (const s of seen) { if (g.contains(s.el)) continue; const w = Math.min(q.right, s.tr.right) - Math.max(q.left, s.tr.left), h = Math.min(q.bottom, s.tr.bottom) - Math.max(q.top, s.tr.top); if (w > 0.5 && h > 0.5) add('overlap', s.el, 'under ' + g.className.split(' ')[0] + ' ' + (g.parentElement.className.split(' ')[0]) + ' by ' + Math.round(w) + 'x' + Math.round(h)); } }
    for (const el of all.filter((e) => e.matches('button,[data-act]') && !e.matches('.rm-scrim'))) { if (!inView(el) || !onTop(el)) continue; targets++; const r = el.getBoundingClientRect(); if (!ref && (r.width < 43.5 || r.height < 43.5)) add('target', el, Math.round(r.width) + 'x' + Math.round(r.height)); }
    if (kind === 'phone') { const pn = root.querySelector('.rm-pn'), sh = root.querySelector('.rm-sh'), hd = root.querySelector('.rm-hd'); for (const el of [pn, sh]) { if (!el) continue; const r = el.getBoundingClientRect(); if (Math.abs(r.bottom - R.bottom) > 0.6 || r.left < R.left - 0.6 || r.right > R.right + 0.6) add('spill', el, 'does not sit in the phone'); if (el === sh && r.top < R.top + 42) add('spill', el, 'covers the status bar'); }
      const free = pn.getBoundingClientRect().top - hd.getBoundingClientRect().bottom; if (!sh && free < 150) add('spill', pn, 'only ' + Math.round(free) + 'px of map left');
      if (Math.abs(R.width - 390) > 0.5 || Math.abs(R.height - 844) > 0.5) add('spill', root, 'phone is ' + R.width + 'x' + R.height); }
    const want = JSON.parse(cell.getAttribute('data-expect') || 'null');
    if (want) { const stt = root.__st, seenTxt = root.innerText.replace(/\s+/g, ' ');
      if ('open' in want && stt && stt.open !== want.open) add('frame', root, 'open pen is ' + stt.open + ', caption needs ' + want.open);
      for (const h of want.has || []) if (!seenTxt.includes(h)) add('frame', root, 'does not show "' + h + '"');
      for (const h of want.no || []) if (seenTxt.includes(h)) add('frame', root, 'shows "' + h + '"'); }
    return { out, texts, targets, pairs, framed: want ? 1 : 0 };
  });
  found.push(...res.out); stats.cells++; stats.texts += res.texts; stats.targets += res.targets; stats.pairs += res.pairs; stats.framed += res.framed;
}
const groups = new Map();
for (const f of found) { const k = f.check + ' | ' + f.sel + ' | ' + f.text + ' | ' + f.detail.replace(/\d+/g, '#'); const g = groups.get(k) || { ...f, ids: [] }; g.ids.push(f.id); groups.set(k, g); }
const order = ['cut', 'wrap', 'spill', 'overlap', 'small', 'target', 'contrast', 'frame'];
for (const k of order) for (const g of [...groups.values()].filter((x) => x.check === k)) console.log(`${g.check.padEnd(8)} ${g.sel} "${g.text}" ${g.detail}  [${g.ids.slice(0, 5).join(' ')}${g.ids.length > 5 ? ' +' + (g.ids.length - 5) : ''}]`);
console.log(`\nchecked ${stats.cells} specimens, ${stats.texts} texts, ${stats.targets} controls, ${stats.pairs} text pairs, ${stats.framed} frames held to their captions; fonts loaded: ${fontsOk}`);
for (const k of order) console.log(`${k.padEnd(8)} ${found.filter((f) => f.check === k).length}`);
console.log(`errors   ${errs.length}${errs.length ? '\n' + [...new Set(errs)].join('\n') : ''}`);
fs.writeFileSync(path.join(dir, 'check.json'), JSON.stringify({ stats, found, errs }, null, 0));
await b.close();
process.exit(found.length || errs.length ? 1 : 0);
