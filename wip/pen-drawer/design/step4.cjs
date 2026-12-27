// Steps 4 and 5: everything both models drew by themselves, Opus 5.6 on the left and Astra 6.3 on the right, one row per part.
// Step 4 = all ideas, each with a number the owner can name ("Opus 3", "Astra 7"). Step 5 = what each model chose, in every state and in the drawer.
// Astra's cards come as plain data (sub/astra/<part>.json, copied from its last round); none of its code runs here.
const fs = require('fs'), path = require('path'), { C } = require('./widget.cjs');
const PARTS = [['heat', 'heat2', 'Heat and return'], ['breeding', 'mating2', 'Breeding'], ['once', 'once2', 'Pregnancy, sow check, weaning'], ['farrowing', 'farrowing2', 'Farrowing'], ['piglets', 'piglets2', 'Piglet processing']];
const F = "font-family:'Plus Jakarta Sans',sans-serif;", GAP = 24, HEAD = 56, LAB = 30, COLS = 4;
const read = (f) => { try { return f.endsWith('.json') ? JSON.parse(fs.readFileSync(f, 'utf8')) : require(f); } catch (e) { if (fs.existsSync(f)) throw e; return []; } };
// a sheet: cards in rows of four, a label over each
function sheet(title, groups) { let y = HEAD, s = '', W = 0;
  for (const g of groups) { if (g.t) { s += `<div style="position:absolute;left:0;top:${y}px;font-size:20px;line-height:28px;font-weight:700">${g.t}</div>`; y += 38; }
    for (let i = 0; i < g.c.length; i += COLS) { const row = g.c.slice(i, i + COLS), h = Math.max(...row.map((c) => c.h)); let x = 0;
      row.forEach((c) => { s += `<div style="position:absolute;left:${x}px;top:${y}px;font-size:15px;line-height:22px;font-weight:600;white-space:nowrap">${c.l}</div><div style="position:absolute;left:${x}px;top:${y + LAB}px;width:${c.w}px;height:${c.h}px;overflow:hidden">${c.m}</div>`; x += c.w + 20; }); W = Math.max(W, x - 20); y += LAB + h + GAP; } }
  return { w: Math.max(W, 4 * 410 + 60) + 60, h: y + 30, m: (w, h) => `<div style="${F}position:relative;width:${w}px;height:${h}px;box-sizing:border-box;padding:30px;background:#E3E7E2;color:${C.ink}"><div style="position:relative"><div style="font-size:28px;line-height:36px;font-weight:700;letter-spacing:-.6px">${title}</div>${s}</div></div>` }; }
const ideas = [], picks = [], count = {};
let yi = 0, yp = 0;
for (const [id, file, name] of PARTS) { const both = [['O', 'Opus 5.6', read(path.join(__dirname, 'sub', file + '.cjs'))], ['A', 'Astra 6.3', read(path.join(__dirname, 'sub/astra', id + '.json'))]]; let hi = 0, hp = 0;
  both.forEach(([k, model, cards], i) => { const e = cards.filter((c) => /^EXPLORED/.test(c.v)), r = cards.filter((c) => !/^EXPLORED/.test(c.v)), x = i * 1820; count[id + k] = e.length; if (!cards.length) return;
    const a = sheet(`${name}, ${model}: ${e.length} ideas`, [{ c: e.map((c, j) => ({ ...c, l: `${model.split(' ')[0]} ${j + 1}, ${c.n}` })) }]); ideas.push({ f: `ideas-${id}-${k.toLowerCase()}.dc.html`, title: `${name}, ${model}`, x, y: yi, w: a.w, h: a.h, m: a.m(a.w, a.h) }); hi = Math.max(hi, a.h);
    const vs = [...new Set(r.map((c) => c.v))], b = sheet(`${name}, ${model}: its own choice`, vs.map((v) => ({ t: v.replace(/^PICK in the drawer$/, 'In the drawer').replace(/^PICK /, '1 ').replace(/^Second /, '2 ').replace(/^Third /, '3 ').replace(/^Fourth /, '4 '), c: r.filter((c) => c.v === v).map((c) => ({ ...c, l: c.n })) })));
    picks.push({ f: `picks-${id}-${k.toLowerCase()}.dc.html`, title: `${name}, ${model}`, x, y: yp, w: b.w, h: b.h, m: b.m(b.w, b.h) }); hp = Math.max(hp, b.h); });
  yi += hi ? hi + 120 : 0; yp += hp ? hp + 120 : 0; }
module.exports = () => [{ page: { id: 'step4', name: 'Step 4, ideas (dropped)' }, boards: ideas, notes: {} }, { page: { id: 'step5', name: 'Step 5, choices (dropped)' }, boards: picks, notes: {} }];
module.exports.count = count;
