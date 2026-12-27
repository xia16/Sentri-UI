/* 12 Tiles. One soft block cut into tiles, lying on the floor of the barn where the pens run out: production is the big one and says it in large words, each other open thing a smaller one in a row that is pushed sideways, the way on the two corner stones.
   Weight = size and tone: dark = do it now, sage = its time has not come, yellow = late, white = a smaller job, pale and half as high = only to know. Tiles are square cut, keys are round. */
const F = '#e7eedd';
module.exports = { id: 'v12', name: 'Tiles', idea: 'A soft mosaic at the thumb: the weight of a thing is the size and the tone of its tile.',
  mapCss: `.phone { container-type: size; } .phone::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; top: max(calc(var(--pb) + 3px), calc(100% - var(--ph) - 44px)); z-index: 3; pointer-events: none; background: linear-gradient(#e7eedd00, ${F} 34px); }`,
  css: `
.mo { padding: 0 10px 10px; display: grid; gap: 5px; }
button { -webkit-tap-highlight-color: transparent; }
.key { height: 48px; border-radius: 24px; padding: 0 20px; font-weight: 600; font-size: 16px; text-align: center; white-space: nowrap; flex: none; background: #e6ecda; color: var(--ink); }
small { font-size: 15px; line-height: 19px; }
.sg { flex: none; }

/* production */
.p { border-radius: 28px 28px 10px 10px; background: #2c382a; color: #fff; }
.p .key { background: #fff; }
.p.one { display: grid; grid-template-columns: 1fr auto; padding: 10px 12px 12px 20px; }
.p.one .t { grid-column: 1 / -1; grid-row: 1; }
.p.one b { display: block; font-size: 40px; line-height: 50px; letter-spacing: -.035em; }
.p.one .w { font-size: 17px; line-height: 22px; font-weight: 500; align-self: center; padding-top: 4px; }
.p.one .key { height: 56px; border-radius: 28px; font-size: 18px; padding: 0 24px; margin-top: 4px; }
.p.wait { background: #c3d1b2; color: var(--ink); padding-bottom: 18px; }
.p.wait .w { padding: 0; }
.p.one.wait b { font-size: 32px; line-height: 44px; }
.p.late { background: #fede82; color: var(--ink); }
.p.late .w { color: var(--amber-fill-ink); font-weight: 600; }
.p.late .key, .r.late .key { background: var(--ink); color: #fff; }
.p.many { padding: 6px 6px 6px 20px; display: grid; gap: 3px; }
.p.many .ln { display: flex; align-items: center; min-height: 48px; }
.p.many .t { flex: 1; min-width: 0; min-height: 48px; }
.p.more { max-height: 186px; overflow: auto; }
.p.many b { display: block; font-size: 18px; line-height: 23px; letter-spacing: -.01em; }
.p.many small { color: #d3dcc8; }
.p.many .key { width: 124px; padding: 0; }
.p.many em { margin-right: 6px; color: #fff; }

/* the rest */
.row { display: flex; gap: 5px; margin: 0 -10px; padding: 0 10px; overflow-x: auto; }
.r { border-radius: 10px; background: #fff; flex: 1 0 auto; }
.r b { display: block; font-size: 16px; line-height: 21px; white-space: nowrap; }
.r small { display: block; color: var(--ink-2); white-space: nowrap; }
.r.late { background: #fede82; }
.r.late small { color: var(--amber-fill-ink); font-weight: 600; }
.r.tall { display: flex; flex-direction: column; padding: 9px 6px 6px; }
.r.tall .t { padding: 0 5px; display: block; }
.r.tall .top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px; font-size: 15px; line-height: 20px; }
.r.tall .key { margin-top: 8px; width: 100%; }
.r.flat { display: flex; align-items: center; gap: 12px; padding: 7px 10px; min-height: 62px; }
.r.flat .t { flex: 1; min-height: 48px; }
.r.flat .key { margin: 0 -3px 0 0; }
.r.flat:first-child:last-child, .mo > .row > .r.flat { padding-left: 14px; }
.r.know, .r.open { background: #f4f6ee; }
.r em { margin-right: 6px; }
.st { display: grid; gap: 5px; flex: 1 0 auto; }
@container (max-width: 379px) { .r b { font-size: 15px; } .r small, .r.tall .top { font-size: 14px; } }

/* the way on */
.go { display: grid; grid-template-columns: minmax(72px, 86px) minmax(184px, 1fr) minmax(72px, 86px); gap: 5px; }
.go > button { height: 93px; display: grid; place-content: center; justify-items: center; gap: 3px; font-weight: 600; font-size: 22px; line-height: 28px; border-radius: 10px; background: #d3deC5; }
.go .back { border-bottom-left-radius: 30px; }
.go .on { border-bottom-right-radius: 30px; background: #c3d1b2; }
.mid { display: grid; grid-template-columns: 44px 1fr 44px; grid-template-rows: 44px 44px; gap: 5px; }
.mid button { border-radius: 10px; display: flex; align-items: center; justify-content: center; gap: 4px; font-size: 15px; font-weight: 500; color: var(--ink-2); background: #f4f6ee; }
.mid .no { grid-column: 1 / 3; grid-row: 1; font-size: 18px; font-weight: 600; color: var(--ink); }
.mid .x { grid-column: 3; grid-row: 1; }
.mid .low { grid-column: 1 / -1; grid-row: 2; display: grid; grid-template-columns: 44px 44px 1fr; gap: 5px; }
`,
  draw(s, h) {
    const p = s.lines.filter((l) => l.part === 'prod'), r = s.lines.filter((l) => l.part === 'rest'), jobs = r.filter((l) => l.btn), know = r.filter((l) => !l.btn);
    const key = (l) => l.btn ? `<button class="key" data-key="act">${l.btn}</button>` : '', who = (l) => l.who ? `<em>${l.who}</em> ` : '';
    const prod = p.length === 1 ? `<div class="p one ${p[0].state}"><button class="t"><b>${p[0].title}</b></button><span class="w">${p[0].when}</span>${key(p[0])}</div>`
      : `<div class="p many${p.length > 4 ? ' more' : ''}" data-scroll>${p.map((l) => `<div class="ln"><button class="t"><b>${l.title}</b><small>${who(l)}${l.when}</small></button>${key(l)}</div>`).join('')}</div>`;
    const flat = (l) => `<div class="r flat ${l.state}">${h.ic(l.icon, 22)}<button class="t"><b>${l.title}</b><small>${who(l)}${l.when}</small></button>${key(l)}</div>`;
    const tall = (l) => `<div class="r tall ${l.state}"><button class="t"><span class="top">${h.ic(l.icon, 22)}<span>${l.who || ''}</span></span><b>${l.title}</b><small>${l.when}</small></button>${key(l)}</div>`;
    const rest = r.length === 1 ? flat(r[0]) : !jobs.length ? know.map(flat).join('') : jobs.map(tall).join('') + (know.length ? `<div class="st">${know.map(flat).join('')}</div>` : '');
    return { panel: `<div class="mo">${prod}${r.length ? `<div class="row" data-scroll>${rest}</div>` : ''}<div class="go"><button class="back" data-key="back">${h.ic('down', 26, 2.2)}${h.prev(s)}</button><div class="mid"><button class="no" data-key="record">${s.no || s.pen}${h.ic('right', 18)}</button><button class="x" data-key="close" aria-label="Close">${h.ic('close', 20)}</button><span class="low"><button data-key="find" aria-label="Pig or pen">${h.ic('search', 20)}</button><button data-key="scan" aria-label="Scan">${h.ic('scan', 20)}</button><button data-key="add">${h.ic('plus', 18)}Record</button></span></div><button class="on" data-key="on">${h.ic('up', 26, 2.2)}${h.next(s)}</button></div></div>` };
  } };
