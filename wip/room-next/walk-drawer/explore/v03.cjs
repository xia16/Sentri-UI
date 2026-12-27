/* 03 Frosted. Barn glass: the map stays where it is and goes out of focus below her pen. Production is one thick, clear slab, everything else thin panes of the same glass.
   The right end of a pane is smoked: there one presses. No job, no smoked end. Late glass is amber all through. */
const info = (l) => `${l.who ? `<em>${l.who}</em> ` : ''}<span class="nb">${l.when}</span>`;
const key = (l) => l.btn ? `<button class="end" data-key="act">${l.btn}</button>` : '';
module.exports = { id: 'v03', name: 'Frosted', idea: 'The map goes out of focus and the words stand on glass: one thick slab for production, thin panes for the rest, and the smoked end is where one presses.',
  /* behind the glass only shapes are left: first every dark thing is lifted to the green of the floor, so no letter and no sign smudges behind the words; then the floor is burnt a tone deeper while white stays white, so the pens keep shimmering through */
  mapCss: `.phone { container-type: size; } .phone::before, .phone::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; top: max(calc(var(--pb) + 4px), calc(100% - var(--ph) - 44px)); z-index: 3; pointer-events: none; -webkit-mask: linear-gradient(#0000, #000 40px); mask: linear-gradient(#0000, #000 40px); }
.phone::before { background: #e8eddf; mix-blend-mode: lighten; } .phone::after { background: linear-gradient(#a0a0a0, #747a70 90px); mix-blend-mode: color-burn; -webkit-mask: linear-gradient(#0000, #000 90px); mask: linear-gradient(#0000, #000 90px); }`,
  css: `
.wrap { --m: 12px; --z: min(120px, calc(100cqh - var(--pb, 350px) - var(--ph, 400px) - 4px)); position: relative; padding: 0 var(--m) 12px; }
/* the frost: four panes of blur, each beginning a little lower, and a breath of the green of the floor */
.frost, .frost i { position: absolute; left: 0; right: 0; bottom: 0; pointer-events: none; }
.frost { top: calc(-1 * var(--z)); }
.frost i { top: 0; }
.frost i:nth-child(1) { -webkit-backdrop-filter: blur(1.5px); backdrop-filter: blur(1.5px); -webkit-mask: linear-gradient(#0000, #000 calc(var(--z) * .4)); mask: linear-gradient(#0000, #000 calc(var(--z) * .4)); }
.frost i:nth-child(2) { -webkit-backdrop-filter: blur(4px); backdrop-filter: blur(4px); -webkit-mask: linear-gradient(#0000 calc(var(--z) * .25), #000 calc(var(--z) * .75)); mask: linear-gradient(#0000 calc(var(--z) * .25), #000 calc(var(--z) * .75)); }
.frost i:nth-child(3) { -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); -webkit-mask: linear-gradient(#0000 calc(var(--z) * .6), #000 calc(var(--z) * 1.2)); mask: linear-gradient(#0000 calc(var(--z) * .6), #000 calc(var(--z) * 1.2)); }
.frost i:nth-child(4) { background: linear-gradient(#a3b69300, #a3b69326 var(--z), #869a7666); }

.glass { position: relative; display: block; width: 100%; background: #ffffff80; }
.sc { position: relative; display: grid; gap: 5px; max-height: 382px; overflow: auto; border-radius: 12px; }
.sc.more { -webkit-mask: linear-gradient(#000 calc(100% - 44px), #0000); mask: linear-gradient(#000 calc(100% - 44px), #0000); }

/* the slab */
.slab { border-radius: 12px; margin-bottom: 8px; background: #ffffff80; box-shadow: inset 0 0 0 1px #ffffffb3, 0 4px 0 var(--side, #6f8769), 0 14px 20px -10px #20291f4d; overflow: hidden; }
.row { display: flex; align-items: stretch; width: 100%; min-height: 52px; }
.row + .row { border-top: 1px solid #20291f2e; }
.row + .row .end { box-shadow: inset 0 1px 0 #ffffff33; }
.tx { flex: 1; min-width: 0; padding: 4px 8px 5px 16px; display: grid; align-content: center; gap: 1px; }
.tx b { font-size: 18px; line-height: 22px; font-weight: 600; letter-spacing: -.01em; }
.tx small { font-size: 15px; line-height: 19px; color: var(--ink-2); }
.tx em { margin-right: 6px; color: var(--ink); font-weight: 500; }
.nb { white-space: nowrap; }
.slab .end { width: 124px; background: #20291fd6; color: #fff; font-weight: 600; font-size: 16px; line-height: 20px; text-align: center; padding: 0 8px; flex: none; }
.slab.one .row { min-height: 92px; }
.slab.one b { font-size: 28px; line-height: 34px; font-weight: 500; letter-spacing: -.02em; }
.slab.one small { font-size: 17px; line-height: 22px; }
.slab.one .end { font-size: 17px; line-height: 22px; }

/* the panes */
.pane { border-radius: 10px; background: #ffffff8c; box-shadow: inset 0 0 0 1px #ffffff80, 0 1px 0 var(--side, #7f967a); overflow: hidden; }
.pane .row { min-height: 50px; }
.pane .row > svg { align-self: center; margin-left: 14px; color: var(--ink); }
.pane .tx { padding-left: 12px; }
.pane .tx b { font-size: 16px; line-height: 20px; }
.pane .end { width: 92px; background: #ffffffd9; color: var(--ink); font-weight: 600; font-size: 16px; text-align: center; flex: none; }
.duo { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; }

.late { --side: #a98634; background: #fede82cc; }
.late small .nb { color: var(--amber-fill-ink); font-weight: 600; }
.late .end { background: #20291fd6; color: #fff; }

/* the way on */
.rail { position: relative; display: grid; grid-template-columns: 112px 1fr 112px; gap: 5px; margin-top: 10px; }
.rail button { height: 60px; border-radius: 12px; display: flex; align-items: center; justify-content: center; gap: 8px; font: 500 20px 'IBM Plex Mono', monospace; background: #ffffff8c; box-shadow: inset 0 0 0 1px #ffffff80, 0 1px 0 #7f967a; }
.rail .w { background: none; box-shadow: none; gap: 4px; }
.rail .on { background: #ffffffd9; box-shadow: inset 0 0 0 1px #fff, 0 2px 0 #7f967a; }

/* the small keys stand in the aisle beside her pen */
.aisle { position: absolute; left: calc(var(--pr, 165px)); bottom: calc(100% - var(--pb, 350px)); width: 47px; display: grid; background: linear-gradient(#e8eddfe6 0 0) 3px 0 / calc(100% - 3px) 100% no-repeat; }
.aisle button { height: 48px; display: grid; place-items: center; color: var(--ink-2); }
.aisle .x { height: calc(var(--pb, 350px) - var(--pt, 286px)); }
.aisle .add { height: 56px; font-size: 13px; line-height: 16px; font-weight: 500; align-content: center; gap: 1px; }
`,
  draw(s, h) {
    const p = s.lines.filter((l) => l.part === 'prod'), r = s.lines.filter((l) => l.part === 'rest'), one = p.length === 1;
    const row = (l, z) => `<div class="row">${z ? h.ic(l.icon, z) : ''}<button class="tx"><b>${l.title}</b><small>${info(l)}</small></button>${key(l)}</div>`;
    const jobs = r.filter((l) => l.btn), know = r.filter((l) => !l.btn), pane = (l) => `<div class="glass pane ${l.state}">${row(l, 20)}</div>`;
    const high = p.length * (one ? 92 : 52) + 13 + jobs.length * 55 + Math.ceil(know.length / 2) * 55;
    return { over: `<div class="aisle"><button data-key="find" aria-label="Pig or pen">${h.ic('search', 20)}</button><button data-key="scan" aria-label="Scan">${h.ic('scan', 20)}</button><button class="add" data-key="add">${h.ic('plus', 20)}<span>Record</span></button><button class="x" data-key="close" aria-label="Close">${h.ic('close', 20)}</button></div>`,
      panel: `<div class="wrap"><div class="frost"><i></i><i></i><i></i><i></i></div>
<div class="sc${high > 390 ? ' more' : ''}" data-scroll><div class="glass slab ${one ? 'one ' + p[0].state : ''}">${p.map((l) => row(l)).join('')}</div>${jobs.map(pane).join('')}${know.length ? `<div class="${know.length > 1 ? 'duo' : ''}">${know.map(pane).join('')}</div>` : ''}</div>
<div class="rail"><button class="back" data-key="back">${h.ic('down', 20, 2.2)}${h.prev(s)}</button><button class="w" data-key="record">${s.no || s.pen}${h.ic('right', 18)}</button><button class="on" data-key="on">${h.next(s)}${h.ic('up', 20, 2.2)}</button></div></div>` };
  } };
