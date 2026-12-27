/* 15 Colour blocks. Flat fields, edge to edge, on a grid of three equal columns.
   Hue says which part: moss = production, sky = everything else. Strength says whether there is work: full = can be done, pale = nothing to do.
   The right column is ink = press here. Amber = late. */
const time = (l) => { const m = /^(Expected|Starts) in (.+), (.+)$/.exec(l.when); return m ? { a: m[1] + ' ' + m[3], n: l.n, u: l.unit } : null; };
const sub = (l) => [l.who, l.when].filter(Boolean).map((t) => `<i>${t}</i>`).join('');
const key = (l) => `<button class="k" data-key="act">${l.btn}</button>`;
const big = (l) => { const t = !l.btn && time(l); return l.btn
  ? `<div class="f big ${l.state}"><button class="w"><b>${l.title}</b><span>${sub(l)}</span></button>${key(l)}</div>`
  : `<button class="f big wait"><span class="w"><b>${l.title}</b><span><i>${t.a}</i></span></span><time>in<b>${t.n}</b>${t.u}</time></button>`; };
const row = (l, h) => l.btn
  ? `<div class="f ${l.state}"><button class="w"><b>${l.title}</b><span>${sub(l)}</span></button>${key(l)}</div>`
  : `<button class="f know"><span class="w"><b>${l.title}</b>${l.who ? `<span><i>${l.who}</i></span>` : ''}</span><time>${l.when}</time></button>`;
module.exports = { id: 'v15', name: 'Colour blocks', idea: 'Flat fields edge to edge: the hue says which part, the strength says whether there is work.',
  mapCss: `
.phone.t-due .stage .here { background: #a1c47e; } .phone.t-late .stage .here { background: #ffcf4d; } .phone.t-wait .stage .here { background: #d2e2bc; } .stage .here .r2, .stage .here .r2 * { color: var(--ink) !important; }`,
  css: `
:host { --moss: #a1c47e; --moss0: #d2e2bc; --sky: #a0caf9; --sky0: #d6e7fb; --late: #ffcf4d; }
.d { background: #fff; }
.sc { max-height: 338px; overflow-y: auto; display: grid; gap: 8px; }
.pt { display: grid; gap: 2px; }
b { display: block; } .f .w > span { display: flex; flex-wrap: wrap; column-gap: 12px; } i { white-space: nowrap; }
.f { display: flex; width: 100%; min-height: 58px; } .w { flex: 1; min-width: 0; padding: 7px 8px 7px 18px; align-self: center; }
.f b { font-size: 19px; line-height: 23px; letter-spacing: -.2px; } .f span { font-size: 15px; line-height: 20px; font-weight: 500; }
.k { width: 33.333%; flex: none; background: var(--ink); color: #fff; font-weight: 600; font-size: 17px; text-align: center; padding: 0 8px; }
.p .f { background: var(--moss); } .r .f { background: var(--sky); } .p .f.wait { background: var(--moss0); } .r .f.know { background: var(--sky0); min-height: 50px; }
.p .f:not(.big) .w { padding: 4px 8px 6px 18px; } .p .f:not(.big) b { font-size: 24px; line-height: 28px; letter-spacing: -.6px; }
.p .late { background: var(--late); } .r .late .k { background: var(--late); color: var(--ink); }
.big { min-height: 104px; position: relative; } .big .w { padding: 10px 0 12px 18px; } .big .w > b { font-size: 39px; line-height: 42px; letter-spacing: -1.6px; } .big .w > span { font-size: 17px; line-height: 24px; margin-top: 4px; } .big .k { font-size: 20px; line-height: 24px; }
time { flex: none; align-self: center; font-size: 15px; font-weight: 500; padding-right: 18px; white-space: nowrap; } .big time { position: absolute; right: 0; bottom: 19px; font-size: 17px; font-weight: 600; } .big time b { display: inline; font-size: 44px; line-height: 40px; letter-spacing: -1.8px; margin: 0 7px 0 5px; }
.go { display: grid; grid-template-columns: repeat(3, 1fr); } .go button { height: 64px; display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 26px; font-weight: 600; letter-spacing: -.6px; } .go .c { font-weight: 400; }
.tl { background: var(--well); display: grid; grid-template-columns: 2fr 1fr 2fr 1fr; padding-bottom: 8px; color: var(--ink-2); } .tl button { height: 48px; display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 15px; font-weight: 500; }`,
  draw(s, h) { const p = s.lines.filter((l) => l.part === 'prod'), r = s.lines.filter((l) => l.part === 'rest');
    return { penY: 350, cls: 't-' + p[0].state, panel: `<div class="d"><div class="sc" data-scroll><div class="pt p">${p.length > 1 ? p.map((l) => row(l, h)).join('') : big(p[0])}</div>${r.length ? `<div class="pt r">${r.map((l) => row(l, h)).join('')}</div>` : ''}</div>
<div class="go"><button data-key="back">${h.ic('down', 22, 2.4)}${h.prev(s)}</button><button class="c" data-key="record">${s.no || s.pen}</button><button data-key="on">${h.next(s)}${h.ic('up', 22, 2.4)}</button></div>
<div class="tl"><button data-key="find">${h.ic('search', 18, 2.2)}Pig or pen</button><button data-key="scan" aria-label="Scan">${h.ic('scan', 20, 2.2)}</button><button data-key="add">${h.ic('plus', 18, 2.2)}Record</button><button data-key="close" aria-label="Close">${h.ic('close', 20, 2.2)}</button></div></div>` }; } };
