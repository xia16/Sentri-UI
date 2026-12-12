// The spec check of the milestone loop (docs/design-workflow/milestone-loop.md, Explore step 4).
// node spec.mjs page.html [page2.html …]   (each page holds one or more phones: elements with class "phone")
// Measures, after fonts load, at the page's own width:
//   type   every text's font size, weight and line height is on the scale below
//   rows   in a list ([data-list]), between two items ([data-item]): gap >= 12px and >= 2x the larger gap inside either item
//   lead   inside an item, a [data-support] text is smaller and no heavier than its [data-lead]
//   bold   at most one text at weight >= 600 per item
//   rule   >= 8px from an item's content to a divider ([data-rule] or a border on the item)
//   cut    no text overflows its box or the phone
// Prints one line per problem and a total; exits 1 on any problem.
import path from 'node:path'; import { pathToFileURL } from 'node:url';
const root = process.env.SENTRI_ROOT || decodeURIComponent(new URL('../../../', import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1');
const { playwright } = await import(pathToFileURL(path.join(root, 'scripts/playwright-path.mjs')).href);

// the type scale: ux/design-system/README.md, Type (sizes in px), plus the map's figure sizes
const SIZES = [11, 12, 13, 14, 15, 16, 18, 20, 22, 28, 34];
const WEIGHTS = [400, 500, 600, 700];

const pages = process.argv.slice(2);
if (!pages.length) { console.error('usage: node spec.mjs page.html …'); process.exit(2); }
const browser = await playwright().chromium.launch();
let total = 0;
for (const file of pages) {
  const pg = await browser.newPage({ viewport: { width: 1800, height: 1000 } });
  await pg.goto(pathToFileURL(path.resolve(file)).href);
  await pg.evaluate(() => document.fonts.ready);
  const found = await pg.evaluate(({ SIZES, WEIGHTS }) => {
    const out = [];
    const label = (el) => { const ph = el.closest('.phone'); const name = ph ? (ph.dataset.name || ph.id || 'phone') : 'page'; return `${name} › ${(el.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 28)}`; };
    const texts = [...document.querySelectorAll('.phone *')].filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && el.getClientRects().length);
    for (const el of texts) {
      const cs = getComputedStyle(el), fs = parseFloat(cs.fontSize), fw = parseInt(cs.fontWeight, 10);
      if (!SIZES.includes(Math.round(fs * 2) / 2)) out.push(`type   ${label(el)}: ${fs}px is off the scale`);
      if (!WEIGHTS.includes(fw)) out.push(`type   ${label(el)}: weight ${fw} is off the scale`);
      if (el.scrollWidth > el.clientWidth + 1 && cs.overflow !== 'visible' && cs.textOverflow !== 'ellipsis') out.push(`cut    ${label(el)}: text wider than its box`);
      const ph = el.closest('.phone'); if (ph) { const a = el.getBoundingClientRect(), b = ph.getBoundingClientRect(); if (a.right > b.right + 0.5 || a.left < b.left - 0.5) out.push(`cut    ${label(el)}: runs past the phone`); }
    }
    // the ink box of an item: the union of its text and icon boxes
    const ink = (el) => { const rs = [...el.querySelectorAll('*')].filter((c) => c.getClientRects().length && ([...c.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) || c.tagName === 'svg' || c.tagName === 'IMG')).map((c) => c.getBoundingClientRect()); if (!rs.length) return el.getBoundingClientRect(); return { top: Math.min(...rs.map((r) => r.top)), bottom: Math.max(...rs.map((r) => r.bottom)), left: Math.min(...rs.map((r) => r.left)), right: Math.max(...rs.map((r) => r.right)) }; };
    const lines = (el) => [...el.querySelectorAll('*')].filter((c) => c.getClientRects().length && [...c.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())).map((c) => c.getBoundingClientRect()).sort((a, b) => a.top - b.top);
    const innerGap = (el) => { const ls = lines(el); let g = 0; for (let i = 1; i < ls.length; i++) { const d = ls[i].top - ls[i - 1].bottom; if (d > 0) g = Math.max(g, d); } return g; };
    for (const list of document.querySelectorAll('[data-list]')) {
      const items = [...list.querySelectorAll('[data-item]')].filter((i) => i.closest('[data-list]') === list);
      for (let i = 1; i < items.length; i++) {
        const a = ink(items[i - 1]), b = ink(items[i]), gap = b.top - a.bottom, need = Math.max(12, 2 * Math.max(innerGap(items[i - 1]), innerGap(items[i])));
        if (gap < need - 0.5) out.push(`rows   ${label(items[i])}: ${gap.toFixed(1)}px to the item above, needs ${need.toFixed(1)}`);
      }
      for (const it of items) {
        const lead = it.querySelector('[data-lead]'), sups = it.querySelectorAll('[data-support]');
        if (lead) { const L = getComputedStyle(lead); for (const s of sups) { const S = getComputedStyle(s); if (parseFloat(S.fontSize) >= parseFloat(L.fontSize) || parseInt(S.fontWeight, 10) > parseInt(L.fontWeight, 10)) out.push(`lead   ${label(s)}: support as large or heavy as its lead`); } }
        const bold = lines(it).length && [...it.querySelectorAll('*')].filter((c) => [...c.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseInt(getComputedStyle(c).fontWeight, 10) >= 600 && !c.closest('[data-figure]'));
        if (bold && bold.length > 1) out.push(`bold   ${label(it)}: ${bold.length} bold texts in one item`);
        const k = ink(it), r = it.getBoundingClientRect(), cs = getComputedStyle(it);
        if (parseFloat(cs.borderTopWidth) > 0 && k.top - r.top < 8 - 0.5) out.push(`rule   ${label(it)}: ${(k.top - r.top).toFixed(1)}px from its top rule`);
        if (parseFloat(cs.borderBottomWidth) > 0 && r.bottom - k.bottom < 8 - 0.5) out.push(`rule   ${label(it)}: ${(r.bottom - k.bottom).toFixed(1)}px to its bottom rule`);
      }
      for (const rule of list.querySelectorAll('[data-rule]')) { const R = rule.getBoundingClientRect(); for (const it of items) { const k = ink(it); const d = R.top >= k.bottom ? R.top - k.bottom : k.top >= R.bottom ? k.top - R.bottom : -1; if (d >= 0 && d < 8 - 0.5) out.push(`rule   ${label(it)}: ${d.toFixed(1)}px to a divider`); } }
    }
    return out;
  }, { SIZES, WEIGHTS });
  console.log(`${path.basename(file)}: ${found.length ? found.length + ' problem(s)' : 'clean'}`);
  for (const f of found) console.log('  ' + f);
  total += found.length;
  await pg.close();
}
await browser.close();
console.log(total ? `SPEC: ${total} problem(s)` : 'SPEC: clean');
process.exit(total ? 1 : 0);
