/* Two shores. Production is the ground she stands on: words on the dark end of the map, at the thumb. Everything else hangs at the pen itself: the frame of the tapped pen opens to the side and holds it.
   One line of the opened frame is as high as one pen of the map, so it covers whole pens and never halves of them. No node calls in draw: runs in a browser too. */
const key = (l) => (l.btn ? `<button class="go ${l.state}" data-key="act">${l.btn}</button>` : '');
/* shore: who and when in one line. pen: short pieces, broken where a comma stands; only the late piece is amber */
const low = (l) => `<div class="ln ${l.state}"><button class="tx"><b>${l.title}</b><small>${[l.who, l.when].filter(Boolean).join(' · ')}</small></button>${key(l)}</div>`;
const side = (l, h) => { const w = l.when.split(', '), t = w.map((x, i) => `<span class="${l.state === 'late' && i === w.length - 1 ? 'am' : ''}">${x}${i < w.length - 1 ? ',' : ''}</span>`).join(' '), one = l.who && !l.btn;
  return `<div class="ln ${l.state} ${l.who && l.btn ? 'many' : ''} ${l.who && l.title.length > 16 ? 'tall' : ''}"><button class="tx"><b>${l.title.replace(/ (\S{1,2})$/, '\u00a0$1')}</b><small>${l.who ? `<span>${l.who}${one ? ' ·' : ''}</span>${one ? ' ' : '<br>'}` : ''}${t}</small></button>${l.btn ? key(l) : `<i class="sg">${h.ic(l.icon, 20, 1.8)}</i>`}</div>`; };
module.exports = { id: 'v08', name: 'Two shores', idea: 'Production lies at the thumb where the map sinks into the dark. Everything else hangs at the pen: its frame opens to the side.',
  mapCss: `.phone::after { content: ''; position: absolute; inset: var(--pb) 0 0 0; z-index: 3; pointer-events: none; --d: (100% - var(--ph)); background: linear-gradient(to bottom, #52684700 0, #5268471f calc(var(--d) * .2), #4a5f4052 calc(var(--d) * .42), #3b4c3496 calc(var(--d) * .62), #2b3829d4 calc(var(--d) * .8), #232d21f5 calc(var(--d) * .94), #20291f calc(var(--d) + 10px)); }`,
  css: `:host { --lit: #f6f7f1; --dim: #bcc5b4; }
.shore { color: var(--lit); padding: 0 14px 8px; }
.sc { max-height: 232px; overflow: auto; margin-bottom: 6px; }
.shore .ln { display: flex; align-items: center; gap: 12px; min-height: 54px; }
.tx { display: block; flex: 1; min-width: 0; min-height: 44px; }
.shore b { display: block; font-size: 20px; line-height: 24px; letter-spacing: -.01em; }
.shore small { display: block; font-size: 15px; line-height: 20px; color: var(--dim); }
.shore .late small { color: var(--amber-fill); font-weight: 600; }
.shore .go { height: 48px; padding: 0 18px; border-radius: 24px; background: var(--lit); color: var(--ink); font-weight: 600; font-size: 16px; white-space: nowrap; }
.shore .go.late { background: var(--late-mark); }
.one .ln { min-height: 72px; } .one b { font-size: 28px; line-height: 34px; letter-spacing: -.02em; } .one small { font-size: 17px; line-height: 24px; } .one .go { height: 56px; border-radius: 28px; padding: 0 22px; font-size: 17px; }
.way { display: grid; grid-template-columns: 104px 1fr 104px; gap: 8px; height: 56px; }
.way button { display: flex; align-items: center; justify-content: center; gap: 6px; font-size: 18px; font-weight: 600; border-radius: 28px; }
.way [data-key=back], .way [data-key=on] { background: #ffffff1f; } .way svg { opacity: .75; }
.tools { display: flex; margin: 4px -6px 0; color: var(--dim); height: 44px; font-size: 15px; }
.tools button { min-width: 44px; height: 44px; padding: 0 12px; display: flex; align-items: center; justify-content: center; gap: 7px; } .tools .x { margin-left: auto; }
.flag { position: absolute; top: calc(var(--pt) - 1px); left: calc(var(--pr) + 5px); right: 0; background: var(--paper); border: 3px solid var(--ink); border-right: 0; border-radius: 0 0 0 14px; pointer-events: auto; padding: 0 14px 0 9px; }
.flag.solo { border-radius: 0; }
.joint { position: absolute; top: calc(var(--pt) - 1px); left: calc(var(--pr) - 14px); width: 22px; height: calc(var(--pb) - var(--pt) + 2px); border: solid var(--ink); border-width: 3px 0; --p: linear-gradient(var(--paper), var(--paper)); background: var(--p) 0 0 / 100% 8px no-repeat, var(--p) 0 100% / 100% 8px no-repeat, var(--p) 100% 0 / 15px 100% no-repeat; }
.joint.l::after { content: ''; position: absolute; left: 14px; top: 100%; margin-top: 3px; width: 5px; height: 5px; background: radial-gradient(circle at 0 100%, #0000 4.5px, var(--ink) 5px); }
.flag .ln { display: flex; align-items: center; gap: 5px; min-height: 68px; padding: 3px 0; } .flag .ln:first-child { min-height: 60px; } .flag .tall { min-height: 102px; } .flag .tall:first-child { min-height: 94px; }
.flag .ln + .ln { border-top: 1px solid var(--line); }
.flag .tx { display: flex; flex-direction: column; justify-content: center; }
.flag b, .flag small { font-size: 15px; line-height: 17.5px; letter-spacing: -.015em; } .flag small { color: var(--ink-2); letter-spacing: -.005em; } .flag .many small { letter-spacing: -.02em; } .flag small span { white-space: nowrap; }
.am { color: var(--amber); font-weight: 600; }
.flag .go { height: 48px; padding: 0 13px; min-width: 56px; text-align: center; border-radius: 24px; background: var(--ink); color: var(--paper); font-weight: 600; font-size: 15px; white-space: nowrap; }
.flag .go.late { background: var(--late-mark); color: var(--ink); }
.sg { width: 32px; display: grid; place-items: center; color: var(--ink-2); }
.dense .open, .dense .know { min-height: 50px !important; }
.full .sc { max-height: 190px; } .full .sc, .flag.more > div { -webkit-mask: linear-gradient(#000 calc(100% - 24px), #0000); mask: linear-gradient(#000 calc(100% - 24px), #0000); }
.flag.more > div { overflow: auto; max-height: 226px; }`,
  draw(s, h) { const p = s.lines.filter((l) => l.part === 'prod'), r = s.lines.filter((l) => l.part === 'rest');
    return { penY: 292,
      over: r.length ? `<div class="flag ${r.length === 1 ? 'solo' : r.length > 2 ? 'dense' : ''} ${r.length > 4 ? 'more' : ''}"><div data-scroll>${r.map((l) => side(l, h)).join('')}</div></div><div class="joint ${r.length > 1 ? 'l' : ''}"></div>` : '',
      panel: `<div class="shore ${p.length === 1 ? 'one' : p.length > 4 ? 'full' : ''}"><div class="sc" data-scroll>${p.map(low).join('')}</div><div class="way"><button data-key="back">${h.ic('down', 20, 2.2)}${h.prev(s)}</button><button data-key="record">${s.no || s.pen}${h.ic('right', 18, 2.2)}</button><button data-key="on">${h.next(s)}${h.ic('up', 20, 2.2)}</button></div><div class="tools"><button data-key="find">${h.ic('search', 19)}Pig or pen</button><button data-key="scan" aria-label="Scan">${h.ic('scan', 20)}</button><button data-key="add">${h.ic('plus', 19)}Record</button><button class="x" data-key="close" aria-label="Close">${h.ic('close', 20)}</button></div></div>` }; } };
