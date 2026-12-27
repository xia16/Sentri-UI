/* Time as a shape. Every line starts with a dial, all of one family:
   ticks = a distance (52 days, 2 hours on the face of a clock, 50 minutes), fields = days or doses one works through (pale = used, blue = today, thin = to come, amber = late),
   a closed blue ring = today, a full amber disc = late, a ring that does not close = goes on, no end known. In the middle stands the number; where there is none, the sign of the job. A line that is no matter of time has the sign alone.
   No node calls in draw: runs in a browser too. */
const P = (a, r) => { const t = (a - 90) * Math.PI / 180; return (24 + r * Math.cos(t)).toFixed(2) + ' ' + (24 + r * Math.sin(t)).toFixed(2); };
const arc = (a, b, c) => { const r = c ? 20.5 : 22; return b - a > 359 ? `<circle class="f ${c}" cx="24" cy="24" r="${r}"/>` : `<path class="f ${c}" d="M${P(a, r)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${P(b, r)}"/>`; };
const ring = (n, to, f) => Array.from({ length: n }, (_, i) => (n === 1 && to === 360 ? arc(0, 360, f(0)) : arc(i * to / n + 4.5, (i + 1) * to / n - 4.5, f(i)))).join('');
/* a plate of m ticks, those from a to b count, every k-th is a little longer */
const plate = (m, a, b, k, c) => Array.from({ length: m }, (_, i) => { const on = i >= a && i < b, w = i * 360 / m; return `<path class="t ${on ? c : 'r'}" d="M${P(w, 23)}L${P(w, on ? (i % k ? 18.5 : 16.5) : 21)}"/>`; }).join('');
const dial = (l, h) => { const on = /^Day (\d+)$/.exec(l.when), late = l.state === 'late', n = Math.abs(l.n || 0); let g, num = n;
  if (l.unit === 'h') { const [H, M] = l.date.split(':').map(Number), e = (H % 12) * 4 + Math.round(M / 15); g = plate(48, e - n * 4, e + 1, 4, 'ink'); }
  else if (n > 12) g = plate(Math.max(60, n), 0, n, l.unit === 'days' ? 7 : 10, late ? 'am' : 'ink');
  else if (l.of) { num = l.k; g = ring(l.of, 360, (i) => (i + 1 < l.k ? 'was' : i + 1 > l.k ? '' : late ? 'am' : 'now')); }
  else if (on) { num = +on[1]; g = ring(num, 290, (i) => (i + 1 < num ? 'was' : 'now')); }
  else if (n && late) g = '<circle class="all" cx="24" cy="24" r="23"/>';
  else if (n) g = ring(n, 360, () => '');
  else if (/today/.test(l.when)) { num = ''; g = ring(1, 360, () => 'now'); }
  else return `<i class="d no">${h.ic(l.icon, 24, 1.7)}</i>`;
  return `<i class="d"><svg viewBox="0 0 48 48" aria-hidden="true">${g}${num ? `<text x="24" y="30.5">${num}</text>` : ''}</svg>${num ? '' : h.ic(l.icon, 22, 2)}</i>`; };
const row = (l, h) => { const wait = l.state === 'wait', w = wait ? l.when.split(', ')[0] : l.when;
  return `<div class="ln ${l.state}"><button class="tx">${dial(l, h)}<span class="w"><span class="l1"><b>${l.title}</b>${l.who ? `<em>${l.who}</em>` : ''}</span><small>${w}${wait ? `<span class="at">${l.date}</span>` : ''}</small></span></button>${l.btn ? `<button class="go" data-key="act">${l.btn}</button>` : ''}</div>`; };
module.exports = { id: 'v17', name: 'Time as a shape', idea: 'Every line starts with a dial: how far, how many, how late is seen before it is read.',
  mapCss: `.stage .pl:not(.here) { opacity: .82; }`,
  css: `:host { --steel: #1f4470; --was: #9fb9d9; --open: #8b9992; }
.box { max-height: 356px; overflow: auto; border-top: 2px solid var(--ink); }
.reg { background: #fff; padding: 4px 16px; } .two { background: #d9e3eb; --open: #72848e; --was: #8aa7ca; }
.ln { display: flex; gap: 10px; align-items: center; min-height: 54px; }
.tx { flex: 1; min-width: 0; min-height: 44px; display: flex; align-items: center; gap: 10px; } .w { flex: 1; min-width: 0; } .d { width: 42px; height: 42px; flex: none; display: grid; place-items: center; color: var(--steel); } .d > * { grid-area: 1 / 1; } .d > svg:first-child:not(:last-child), .d > svg:only-child:not([stroke-width]) { width: 100%; height: 100%; } .no { color: var(--ink-2); }
.f { stroke: var(--open); stroke-width: 1.5; stroke-linecap: butt; } .was { stroke: var(--was); stroke-width: 5; } .now { stroke: var(--steel); stroke-width: 5; } .f.am { stroke: var(--late-mark); stroke-width: 5; }
.t { stroke-width: 1; stroke: var(--ink); stroke-linecap: butt; } .t.r { stroke: var(--open); stroke-width: .7; } .t.am { stroke: #c98f1a; stroke-width: 1.3; }
.all { fill: var(--late-mark); stroke: none; }
text { font: 500 19px 'IBM Plex Mono', monospace; fill: var(--ink); stroke: none; text-anchor: middle; letter-spacing: -.05em; }
.l1 { display: flex; align-items: baseline; flex-wrap: wrap; gap: 0 7px; } b { font-size: 17px; line-height: 22px; letter-spacing: -.01em; white-space: nowrap; } em { font-size: 15px; line-height: 20px; color: var(--ink-2); white-space: nowrap; } small { display: block; font-size: 15px; line-height: 20px; color: var(--ink-2); }
.late small { color: #7a5410; font-weight: 600; }
.go { height: 48px; min-width: 60px; padding: 0 13px; text-align: center; background: var(--steel); color: #fff; border-radius: 8px; font-weight: 600; font-size: 16px; white-space: nowrap; } .late .go { background: var(--late-mark); color: var(--ink); }
.wait small { display: flex; justify-content: space-between; align-items: baseline; } .at { font: 400 22px/20px 'IBM Plex Mono', monospace; letter-spacing: -.04em; word-spacing: -.25em; color: var(--ink); }
.one .ln { min-height: 84px; } .one .d { width: 66px; height: 66px; } .one .d > [stroke-width] { width: 32px; height: 32px; } .one .tx { gap: 12px; } .one b { font-size: 20px; line-height: 27px; } .one .l1 { padding-bottom: 2px; }
.two b { font-size: 16px; } .two .open, .two .know { min-height: 48px; }
.box { container-type: inline-size; } @container (max-width: 372px) { .one .d { width: 52px; height: 52px; } .one .d > [stroke-width] { width: 26px; height: 26px; } .one .tx, .ln { gap: 9px; } .one b { font-size: 18px; } .go { padding: 0 11px; } }
.foot { background: #fff; padding: 0 16px 8px; } .bar { display: flex; height: 44px; font-size: 15px; align-items: center; margin-right: -12px; } .bar button { height: 44px; min-width: 44px; display: flex; align-items: center; justify-content: center; gap: 6px; } .bar [data-key=add] { padding: 0 8px 0 10px; } .bar [data-key=record] { width: 96px; justify-content: flex-start; margin-right: auto; font: 500 18px 'IBM Plex Mono', monospace; }
.way { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; } .way button { height: 56px; border-radius: 8px; background: var(--well); font: 500 20px 'IBM Plex Mono', monospace; display: flex; align-items: center; justify-content: center; gap: 10px; }`,
  draw(s, h) { const p = s.lines.filter((l) => l.part === 'prod'), r = s.lines.filter((l) => l.part === 'rest');
    return { penY: 330, panel: `<div class="box" data-scroll><div class="reg ${p.length === 1 ? 'one' : ''}">${p.map((l) => row(l, h)).join('')}</div>${r.length ? `<div class="reg two">${r.map((l) => row(l, h)).join('')}</div>` : ''}</div><div class="foot"><div class="bar"><button data-key="record">${s.no || s.pen}${h.ic('right', 18)}</button><button data-key="find" aria-label="Pig or pen">${h.ic('search')}</button><button data-key="scan" aria-label="Scan">${h.ic('scan')}</button><button data-key="add">${h.ic('plus')}Record</button><button data-key="close" aria-label="Close">${h.ic('close')}</button></div><div class="way"><button data-key="back">${h.ic('down')}${h.prev(s)}</button><button data-key="on">${h.next(s)}${h.ic('up')}</button></div></div>` }; } };
