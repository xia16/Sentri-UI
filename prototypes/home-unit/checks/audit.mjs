// Draws every distinct screen the walk found, in a real browser, and measures it: nothing cut, nothing overlapping, every target at least 44px.
// node audit.mjs walk-states-core.json [sheetPrefix]
import path from 'node:path'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
const root=process.env.SENTRI_ROOT || decodeURIComponent(new URL('../../../', import.meta.url).pathname).replace(/^\/([A-Za-z]:)/,'$1'); const { playwright } = await import(pathToFileURL(path.join(root,'scripts/playwright-path.mjs')).href);
const here=path.dirname(process.argv[1]); const states = JSON.parse(fs.readFileSync(path.join(here, process.argv[2]), 'utf8')); const prefix = process.argv[3] || 'sheet';
const b=await playwright().chromium.launch(); const pg=await b.newPage({viewport:{width:470,height:930},deviceScaleFactor:1});
const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
await pg.goto(pathToFileURL(path.join(here,'one.html')).href); await pg.waitForTimeout(1500);
const found = new Map(), shots = [];
for (let i = 0; i < states.length; i++) { const s = states[i];
  await pg.evaluate((st) => document.querySelector('.hf-host').__set(st), s.st); await pg.waitForTimeout(340);
  const bad = await pg.evaluate(() => { const out = [], h = document.querySelector('.hf-host'), root = h.querySelector('.hf'), R = root.getBoundingClientRect();
    const vis = (e) => { const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false; let o = 1; for (let n = e; n && n !== h; n = n.parentElement) { const cs = getComputedStyle(n); o *= +cs.opacity; if (cs.visibility === 'hidden' || cs.display === 'none') return false; } return o > 0.05; };
    const hover = h.querySelector('.u-hover'), sheet = h.querySelector('.hf-sheet'), bar = h.querySelector('.sb-bar'), top = h.querySelector('.u-toprow');
    const boxes = [['card', hover], ['drawer', sheet], ['bar', bar]].filter(([, e]) => e && vis(e) && !e.classList.contains('away') && !e.classList.contains('shut')).map(([n, e]) => [n, e.getBoundingClientRect(), e]);
    // 1 nothing leaves the phone, the bottom surfaces do not overlap each other or the top row
    for (const [n, r] of boxes) { if (r.left < R.left - 0.5 || r.right > R.right + 0.5 || r.bottom > R.bottom + 0.5) out.push(`${n} leaves the phone`); if (top && r.top < top.getBoundingClientRect().bottom + 4) out.push(`${n} runs into the top row`); }
    for (let a = 0; a < boxes.length; a++) for (let c = a + 1; c < boxes.length; c++) { const x = boxes[a][1], y = boxes[c][1]; if (x.left < y.right && y.left < x.right && x.top < y.bottom - 1 && y.top < x.bottom - 1) out.push(`${boxes[a][0]} overlaps ${boxes[c][0]}`); }
    if (boxes.filter(([n]) => n !== 'bar').length > 1) out.push('two things at the bottom at once');
    // 2 content fits its surface: no text or control cut by its card (scrolling lists aside)
    for (const [n, r, e] of boxes) e.querySelectorAll('button,b,span,small,em,p,i').forEach((c) => { if (!vis(c) || c.closest('.rc-list,.jo-body,.a-body,.h-list')) return; const q = c.getBoundingClientRect(); if (q.left < r.left - 1 || q.right > r.right + 1 || q.top < r.top - 1 || q.bottom > r.bottom + 1) out.push(`${n}: "${(c.textContent || c.className).trim().slice(0, 18)}" is cut by ${Math.round(Math.max(r.left - q.left, q.right - r.right, r.top - q.top, q.bottom - r.bottom))}px`); });
    h.querySelectorAll('.rc-list,.jo-body').forEach((l) => { if (vis(l) && l.scrollHeight > l.clientHeight + 1 && !l.closest('.jh') && l.scrollHeight - l.clientHeight < 30) out.push(`list is ${l.scrollHeight - l.clientHeight}px too tall for its card`); if (vis(l) && l.closest('.jh') && l.scrollHeight > l.clientHeight + 1) out.push(`overview body is ${l.scrollHeight - l.clientHeight}px too tall`); });
    for (const [n, r, e] of boxes) { const last = [...e.querySelectorAll('*')].filter(vis).reduce((m, c) => Math.max(m, c.getBoundingClientRect().bottom), 0); if (n !== 'bar' && r.bottom - last > 34) out.push(`${n} has ${Math.round(r.bottom - last)}px of nothing at its foot`); }
    // 3 words inside a row do not run into each other; nothing is ellipsised except a one-line ask
    for (const [n, r, e] of boxes) e.querySelectorAll('.s-n,.jh-say b,.jh-say small,.sb-t b,.sb-mid em,.q-ttl b,.u-why,.jh-fig,.jh-stat,.wk-n,.rc-br:not(.ask) .rc-n').forEach((c) => { if (vis(c) && c.scrollWidth > c.clientWidth + 1 && !c.closest('[data-act="askopen"]')) out.push(`${n}: "${c.textContent.trim().slice(0, 22)}" does not fit its line`); });
    // 4 every control is at least 44px
    h.querySelectorAll('[data-act]').forEach((c) => { if (!vis(c) || c.disabled || c.closest('.hf-map') || c.classList.contains('u-scrim')) return; const q = c.getBoundingClientRect(); if (q.width < 43.5 || q.height < 43.5) out.push(`control ${c.getAttribute('data-act')} is ${Math.round(q.width)}×${Math.round(q.height)}`); });
    // 5 text is never smaller than 11px, and what is acted on is at least 13px
    for (const [n, r, e] of boxes) e.querySelectorAll('*').forEach((c) => { if (!vis(c) || !c.childNodes.length || ![...c.childNodes].some((x) => x.nodeType === 3 && x.textContent.trim())) return; const f = parseFloat(getComputedStyle(c).fontSize); if (f < 11) out.push(`${n}: "${c.textContent.trim().slice(0, 14)}" is ${f}px`); else if (f < 13 && c.closest('button')) out.push(`${n}: "${c.textContent.trim().slice(0, 14)}" in a control is ${f}px`); });
    return [...new Set(out)]; });
  bad.forEach((m) => { if (!found.has(m)) found.set(m, []); found.get(m).push(s.sig); });
  shots.push(await pg.screenshot({ clip: { x: 0, y: 0, width: 390, height: 844 }, type: 'jpeg', quality: 70 })); }
console.log(`${states.length} screens measured`); console.log(found.size ? [...found].map(([m, s]) => `  ${m}   ×${s.length}  e.g. [${s[0]}]`).join('\n') : 'nothing cut, overlapping or too small'); if (errs.length) console.log('page errors:', errs.slice(0, 3).join(' | '));
// contact sheets, 8 across, half size
const per = 24; for (let k = 0; k * per < shots.length; k++) { const part = shots.slice(k * per, (k + 1) * per), sigs = states.slice(k * per, (k + 1) * per);
  const html = `<body style="margin:0;background:#eceee8;display:grid;grid-template-columns:repeat(8,205px);gap:14px 10px;padding:12px;font:10px system-ui">${part.map((p, i) => `<div><img src="data:image/jpeg;base64,${p.toString('base64')}" width="195" height="422" style="display:block;border-radius:10px"><div style="width:195px;overflow:hidden;white-space:nowrap">${k * per + i} ${sigs[i].sig}</div></div>`).join('')}</body>`;
  const p2 = await b.newPage({ viewport: { width: 1740, height: 1370 } }); await p2.setContent(html); await p2.screenshot({ path: path.join(here, `${prefix}${k}.png`), fullPage: true }); await p2.close(); }
await b.close();
