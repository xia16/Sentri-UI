/* Good tools: a small instrument. Raised = to press, sunk = to read. The window reads production, the dark keys do it, the light keys are everything else. More than two other things lie on a slide that runs out under the edge of the plate. */
const say = (l) => [l.who, l.when].filter(Boolean);
const nb = (t, k) => t.split(', ').map((x, i, a) => `<i>${x}${i < a.length - 1 && !k ? ',' : ''}</i>`).join(k ? '<br>' : ' ');
const small = (l, k) => say(l).map((t) => `<small>${nb(t, k)}</small>`).join('');
const cap = (l, k) => `<button class="k ${k} ${l.state}" data-key="act"><span class="top"><b>${l.title}</b>${small(l, k === 'dk')}</span><span class="lip">${l.btn}</span></button>`;
const sunk = (l) => `<button class="s"><b>${l.title}</b>${small(l)}</button>`;
module.exports = {
  id: 'v18', name: 'Good tools', idea: 'A small instrument for one pen: what is raised can be pressed, what is sunk can be read.',
  css: `:host { --plate: #d9dfd0; --print: #3a4536; }
.plate { padding: 10px 10px 2px; border-radius: 16px 16px 0 0; container-type: inline-size; background: linear-gradient(#e2e7da, var(--plate) 60px); box-shadow: inset 0 1px 0 #fafbf7, 0 0 0 1px #98a28c, 0 -2px 14px #20291f2e; }
.win { display: grid; width: 100%; padding: 6px 10px; border-radius: 8px; background: linear-gradient(#b9c4ab, #c9d3bc 12px); box-shadow: inset 0 1px 3px #20291f59, inset 0 0 0 1px #20291f1f, 0 1px 0 #f3f6ee; }
.win b { font-size: 23px; line-height: 28px; letter-spacing: -.3px; } .win span { font: 500 clamp(16px, 4.8cqw, 18px)/24px 'IBM Plex Mono', monospace; letter-spacing: -.3px; text-align: right; } .win.late span { color: #653f00; font-weight: 600; }
.k { display: flex; flex-direction: column; border-radius: 9px; overflow: hidden; } .big { align-items: center; justify-content: center; width: 100%; height: 58px; margin-top: 8px; font-size: 20px; font-weight: 600; }
.row { display: flex; gap: 8px; margin-top: 9px; } .row > * { flex: 1 1 0; min-width: 0; }
.slide { margin: 0 -10px; padding: 9px 10px 5px; overflow-x: auto; } .slide > * { flex: 0 0 43.6cqw; }
.top { flex: 1; display: grid; align-content: start; padding: 6px 10px; } .top b, .s b { font-size: 15px; line-height: 19px; letter-spacing: -.25px; } small { display: block; font-size: 14px; line-height: 17px; letter-spacing: -.2px; } small i { white-space: nowrap; } .lip { height: 28px; display: grid; place-items: center; font-size: 15px; font-weight: 600; }
.lt { background: linear-gradient(#fdfdfb, #f0f3ea); box-shadow: 0 0 0 1px #929c86, 0 2px 0 1px #7f8a75, 0 3px 4px 1px #20291f40; } .lt .lip { background: #d5dcca; box-shadow: inset 0 1px 0 #fff; }
.dk { color: #fff; background: linear-gradient(#3b4739, #283226); box-shadow: 0 0 0 1px #161d15, 0 2px 0 1px #10160f, 0 3px 4px 1px #20291f55; } .big.dk { box-shadow: inset 0 1px 0 #66735f, 0 0 0 1px #161d15, 0 2px 0 1px #10160f, 0 3px 4px 1px #20291f55; } .dk .lip { background: #1a2219; box-shadow: inset 0 1px 0 #4d5a49; }
.k.late { color: #3d2a00; background: linear-gradient(#ffe89f, #f9d56e); box-shadow: inset 0 1px 0 #fff4cd, 0 0 0 1px #a27a22, 0 2px 0 1px #8b671a, 0 3px 4px 1px #20291f40; } .k.late .lip { background: #ecc454; box-shadow: inset 0 1px 0 #fff0bd; }
.s { padding: 6px 10px; border-radius: 8px; display: grid; align-content: start; min-height: 52px; background: #ced7c2; box-shadow: inset 0 1px 3px #20291f59, inset 0 0 0 1px #20291f14, 0 1px 0 #f3f6ee; }
.cut { height: 2px; margin: 10px -10px 0; background: #98a48b; box-shadow: 0 1px 0 #f6f8f2; } .slide + .cut { margin-top: 6px; } .cut + .nav { margin-top: 9px; }
.nav { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 11px; } .nav button { height: 56px; border-radius: 9px; display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 19px; font-weight: 600; background: linear-gradient(#f1f4ec, #e1e6d8); box-shadow: inset 0 1px 0 #fff, 0 0 0 1px #98a28c, 0 2px 0 1px #87927c, 0 3px 4px 1px #20291f33; }
.tools { display: flex; justify-content: space-between; margin-top: 1px; color: var(--print); font-size: 14px; font-weight: 500; } .tools button { height: 44px; min-width: 44px; padding: 0 12px; display: flex; align-items: center; justify-content: center; gap: 7px; }`,
  mapCss: `.stage .here { background: linear-gradient(#d3dbc8, #e3e8da 14px); box-shadow: inset 0 2px 4px #20291f66 !important; }`,
  draw(s, h) {
    const P = s.lines.filter((l) => l.part === 'prod'), R = s.lines.filter((l) => l.part === 'rest'), p = P[0], more = P.slice(1), rest = R.map((l) => l.btn ? cap(l, 'lt') : sunk(l)).join('');
    return { panel: `<div class="plate"><button class="win ${p.state}"><b>${p.title}</b><span>${say(p).join(', ')}</span></button>${p.btn ? `<button class="k big dk ${p.state}" data-key="act">${p.btn}</button>` : ''}${more.length ? `<div class="row">${more.map((l) => cap(l, 'dk')).join('')}</div>` : ''}
${R.length ? `<div class="cut"></div>${R.length > 2 ? `<div class="row slide" data-scroll>${rest}</div>` : `<div class="row">${rest}</div>`}<div class="cut"></div>` : ''}
<div class="nav"><button data-key="back">${h.ic('down', 20, 2.2)}${h.prev(s)}</button><button data-key="record">${s.no || s.pen}${h.ic('right', 16, 2.2)}</button><button data-key="on">${h.next(s)}${h.ic('up', 20, 2.2)}</button></div>
<div class="tools"><button data-key="find">${h.ic('search', 18)}Pig or pen</button><button data-key="scan" aria-label="Scan">${h.ic('scan', 18)}</button><button data-key="add">${h.ic('plus', 18)}Record</button><button data-key="close" aria-label="Close">${h.ic('close', 18)}</button></div></div>` };
  },
};
