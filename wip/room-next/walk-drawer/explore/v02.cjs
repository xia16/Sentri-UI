/* 02 Night floor. The light map sinks into the dark and the words stand in it.
   White is spent once per pen: on the key that comes next. A job of production, else the first other job, else the way on.
   Production stands free on the dark, large. Other work lies below on bands one tone lighter, with the signs the pen on the map carries.
   The right column holds the key, or, where nothing can be done, the time. */
const split = (l) => { const m = /^(Expected|Starts) in (.+), (.+)$/.exec(l.when); return m ? [m[1] + ' in ' + m[2], m[3]] : ['', l.when]; };
const late = (l) => l.state === 'late' && l.late && l.when !== l.late ? l.when.replace(l.late, '<em>' + l.late + '</em>') : l.when;
const sub = (l) => (l.who ? `<i>${l.who}</i>` : '') + `<i class="${l.state === 'late' ? 'late' : ''}">${late(l)}</i>`;
const key = (l, on) => `<button class="k${on ? ' on' : ''}" data-key="act">${l.btn}</button>`;
const lead = (l, on) => l.btn
  ? `<div class="ld"><button class="w"><b>${l.title}</b><span>${sub(l)}</span></button>${key(l, on)}</div>`
  : (([a, b]) => `<button class="ld q"><b>${l.title}</b><span><i>${a}</i><time>${b}</time></span></button>`)(split(l));
const next = (l, on) => `<div class="nx"><button class="w"><b>${l.title}</b><span>${sub(l)}</span></button>${key(l, on)}</div>`;
const band = (l, on, h) => l.btn
  ? `<div class="bd"><button class="w">${h.ic(l.icon, 22, 1.8)}<span class="t"><b>${l.title}</b><span>${sub(l)}</span></span></button>${key(l, on)}</div>`
  : `<button class="bd q">${h.ic(l.icon, 22, 1.8)}<b>${l.title}</b>${l.who ? `<i>${l.who}</i>` : ''}<time>${l.when}</time></button>`;
module.exports = { id: 'v02', name: 'Night floor', idea: 'The light map sinks into the dark; one key is white, and it is the one that comes next.',
  mapCss: `
.phone::before, .phone::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; z-index: 3; pointer-events: none; height: calc(var(--ph) + 120px); }
.phone::before { mix-blend-mode: multiply; background: linear-gradient(to top, #2f4231 var(--ph), #4f684f calc(var(--ph) + 32px), #8aa283 calc(var(--ph) + 60px), #c3d2ba calc(var(--ph) + 83px), #e6ede0 calc(var(--ph) + 101px), #f8faf5 calc(var(--ph) + 113px), #fff calc(var(--ph) + 120px)); }
.phone::after { background: linear-gradient(to top, #0f1811 calc(var(--ph) + 12px), #0f1811ee calc(var(--ph) + 26px), #0f1811ab calc(var(--ph) + 47px), #0f181159 calc(var(--ph) + 69px), #0f18111f calc(var(--ph) + 93px), #0f181100 calc(var(--ph) + 116px)); }
.stage .pl:not(.here) { background: #f5f8f0; }`,
  css: `
:host { --n0: #0f1811; --n1: #1d2a20; --n2: #2b3b2e; --soft: #b5c3b1; --late: #fed97a; color: #fff; }
.n { container-type: inline-size; padding: 0 12px 8px; background: var(--n0); }
.sc { max-height: 332px; overflow-y: auto; margin: 0 -12px; padding: 0 12px; } .sc.more { max-height: 342px; margin-top: -10px; padding-top: 10px; padding-bottom: 24px; --m: linear-gradient(#0000, #000 10px, #000 calc(100% - 32px), #0000); -webkit-mask: var(--m); mask: var(--m); }
b { font-weight: 500; }
i { white-space: nowrap; }
.w { display: block; flex: 1; min-width: 0; } .w b, .w .t { display: block; } .w > span:not(.t), .t > span { display: flex; flex-wrap: wrap; column-gap: 12px; }
span i, .q i { color: var(--soft); } i.late, i em { color: var(--late); }
.k { flex: none; width: 132px; min-height: 48px; border-radius: 4px 14px 14px 4px; background: var(--n2); font-weight: 600; font-size: 16px; text-align: center; }
.k.on { background: #fff; color: #0f1811; }
.ld { display: flex; align-items: center; width: 100%; min-height: 64px; padding-left: 14px; }
.ld b { font-size: 30px; line-height: 36px; letter-spacing: -.6px; } .ld .w > span { font-size: 16px; line-height: 22px; margin-top: 2px; }
.ld .k { height: 60px; border-radius: 16px; }
.ld.q { display: block; padding-right: 14px; } .ld.q b { display: block; } .ld.q > span { display: flex; justify-content: space-between; align-items: baseline; font-size: 16px; line-height: 24px; margin-top: 2px; } .ld time { font-size: 24px; color: var(--soft); }
.ld i.late { font-size: 19px; font-weight: 500; }
.nx { display: flex; align-items: center; padding-left: 14px; min-height: 52px; } .ld + .nx { margin-top: 4px; } .nx b { font-size: 19px; line-height: 24px; } .nx .w > span { font-size: 15px; line-height: 20px; } .nx .k { border-radius: 14px; }
.r { display: grid; grid-template-columns: minmax(0, 1fr); gap: 4px; margin-top: 18px; }
.bd { display: flex; gap: 2px; width: 100%; font-size: 15px; } .bd b { font-size: 17px; line-height: 22px; letter-spacing: -.3px; } .bd .t { min-width: 0; } .bd .t > span { line-height: 20px; }
.bd .w { display: flex; align-items: center; gap: 10px; background: var(--n1); border-radius: 14px 4px 4px 14px; padding: 7px 2px 7px 14px; min-height: 56px; }
.bd.q { align-items: center; gap: 10px; background: var(--n1); border-radius: 14px; padding: 0 14px; min-height: 48px; } .bd time { margin-left: auto; color: var(--soft); }
.go { display: grid; grid-template-columns: 1fr 1fr 132px; margin-top: 18px; } .more + .go { margin-top: 6px; } .go button { height: 60px; display: flex; align-items: center; gap: 8px; font-size: 20px; font-weight: 500; }
.go .a { padding-left: 12px; } .go .c { justify-content: center; color: var(--soft); } .go .o { justify-content: center; border-radius: 16px; background: var(--n2); } .go .on { background: #fff; color: #0f1811; }
.tl { display: flex; justify-content: space-between; margin-top: 4px; color: var(--soft); font-size: 15px; } .tl button { height: 44px; min-width: 48px; padding: 0 12px; display: flex; align-items: center; justify-content: center; gap: 8px; }
@container (max-width: 350px) { .k { width: 114px; font-size: 15px; } .go { grid-template-columns: 1fr 1fr 114px; } .ld b { font-size: 28px; } .bd b { letter-spacing: -.5px; } .bd .w { gap: 8px; padding-left: 12px; } .w > span:not(.t), .t > span { column-gap: 8px; } }`,
  draw(s, h) { const p = s.lines.filter((l) => l.part === 'prod'), r = s.lines.filter((l) => l.part === 'rest'), one = s.lines.find((l) => l.btn), high = 68 + (p.length - 1) * 52 + (r.length ? 16 : 0) + r.reduce((n, l) => n + (l.btn ? 60 : 52), 0);
    return { penY: 268, panel: `<div class="n"><div class="sc${high > 336 ? ' more' : ''}" data-scroll><div class="p">${p.map((l, i) => i ? next(l, l === one) : lead(l, l === one)).join('')}</div>${r.length ? `<div class="r">${r.map((l) => band(l, l === one, h)).join('')}</div>` : ''}</div>
<div class="go"><button class="a" data-key="back">${h.ic('down', 20)}${h.prev(s)}</button><button class="c" data-key="record">${s.no || s.pen}${h.ic('right', 16)}</button><button class="o${one ? '' : ' on'}" data-key="on">${h.next(s)}${h.ic('up', 20)}</button></div>
<div class="tl"><button data-key="find">${h.ic('search', 18)}Pig or pen</button><button data-key="scan" aria-label="Scan">${h.ic('scan', 20)}</button><button data-key="add">${h.ic('plus', 18)}Record</button><button data-key="close" aria-label="Close">${h.ic('close', 20)}</button></div></div>` }; } };
