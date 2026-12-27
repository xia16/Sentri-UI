/* Short first. One raised plane is the whole main task: what, when, and one row of keys with the task in the middle and the pens beside it. It has one height and one place at every pig; the time stands where the key stands, her number at the right of the line under the title.
   All other work lies one step lower: one strip that looks out from behind the plane, up to two full rows, a warning first. What is beyond is a count on a line of its own at the upper edge of the strip. Only this count lets the strip rise into the full list and sink again; the words of a row always open that row.
   When the main task only waits, its plane lies low and flat and the strip stands free above it, with ground between them; it has an edge and a shade only when it holds the filled key. */
window.DIR = { name: 'Short first', idea: 'One raised plane holds the main task and one row of keys; other work waits in one strip behind it.' };
window.DRAW = (X) => { const B = SUNK(X), FULL = 2;
  const css = `
:host { --row: 49px; --cnt: 36px; --o: 86px; --cg: 15px; --hi: inset 0 1px 0 #ffffff24; color: var(--txt); --up: color-mix(in srgb, var(--p1) 92%, var(--p2)); --k0: color-mix(in srgb, var(--p1) 90%, var(--p2)); --k1: color-mix(in srgb, var(--p1) 26%, var(--p2)); }
b { font-weight: 600; } button { white-space: nowrap; } em { font-weight: 600; color: var(--txt); } em.tag { color: var(--latet); background: var(--late); border-radius: 7px; padding: 1px 7px 2px; margin-left: 7px; } em.tag.on { margin-left: -1px; }
.n { padding: 0 8px 8px; }
/* the plane of the main task: one height at every pig */
.hd { position: relative; border-radius: 30px; padding: 13px 8px 8px; background: var(--up); box-shadow: var(--hi), 0 -5px 14px -6px #00000073; }
.hd b { display: block; padding: 0 8px; font-weight: 700; font-size: 34px; line-height: 36px; letter-spacing: -.9px; white-space: nowrap; }
.wh { display: flex; justify-content: space-between; height: 24px; padding: 0 8px; } .wh .w { font-size: 18px; line-height: 24px; color: var(--soft); white-space: nowrap; }
.no { position: relative; display: flex; align-items: center; justify-content: flex-end; gap: 5px; height: 48px; min-width: 64px; margin: -14px -8px 0 0; padding: 14px 8px 10px 12px; font-size: 17px; line-height: 24px; font-weight: 500; color: var(--soft); }
.go { display: grid; grid-template-columns: var(--o) 1fr var(--o); column-gap: var(--cg); height: 56px; margin-top: 16px; } .go > * { display: flex; align-items: center; justify-content: center; border-radius: 22px; }
.go .a { font-size: 18px; font-weight: 600; gap: 6px; } .go button.a { background: var(--k1); box-shadow: var(--hi); }
.go .k, .go button.a.on { background: var(--key); color: var(--keyt); box-shadow: 0 8px 18px -8px #00000099; } .go .k { font-size: 19px; font-weight: 700; letter-spacing: -.2px; } .go .k.late { background: var(--late); color: var(--latet); }
.go time { font-size: 21px; font-weight: 500; letter-spacing: -.3px; white-space: nowrap; color: var(--soft); }
/* it only waits: the plane lies low, no edge, no shade */
.wt .hd { background: var(--p0); box-shadow: none; } .wt .hd b { font-weight: 500; color: var(--soft); } .wt .go button.a:not(.on) { background: var(--k0); }
/* the strip behind it */
.tr { position: relative; margin-bottom: -28px; padding: 5px 0 34px; border-radius: 26px 26px 0 0; background: var(--p0); } .wt .tr { margin-bottom: 6px; padding-bottom: 5px; border-radius: 26px; background: var(--p1); } .wt .tr.up { background: var(--up); box-shadow: var(--hi), 0 10px 20px -10px #00000099; } .tr.has { padding-top: var(--cnt); }
.cn { position: absolute; top: calc(var(--cnt) - 48px); left: 0; right: 0; height: 48px; padding-top: calc(50px - var(--cnt)); display: flex; align-items: center; justify-content: center; gap: 5px; font-size: 15.5px; font-weight: 600; color: var(--soft); } .cn em { color: var(--late); }
.ln { display: flex; align-items: center; height: var(--row); padding-right: 8px; } .ln .w { flex: 1; min-width: 0; height: 100%; display: flex; align-items: center; gap: 11px; padding-left: 13px; text-align: left; }
.sg { flex: none; width: 26px; height: 26px; display: grid; place-items: center; } .sg.warn { background: var(--txt); color: var(--keyt); border-radius: 8px; }
.t { min-width: 0; } .t b, .t i { display: block; line-height: 21px; } .t b { font-size: 16.5px; } .t i { font-size: 15px; color: var(--soft); }
.ln.wait b { font-weight: 500; color: var(--soft); } .ln.wait .sg { color: var(--soft); }
.ln .k { flex: none; height: 100%; display: grid; place-items: center; font-size: 16px; font-weight: 600; } .ln .k i { width: var(--o); height: 41px; display: grid; place-items: center; border-radius: 18px; background: var(--k0); box-shadow: var(--hi); } .up .k i { background: var(--p2); } .ln .k.next i { background: var(--key); color: var(--keyt); box-shadow: none; } .ln .k.next.late i { background: var(--late); color: var(--latet); }
.wt .tr.up .ls { border-radius: 0 0 26px 26px; }
/* risen: it comes up from behind the plane, and a list that goes on runs down behind it */
.open .ls { height: calc(var(--row) * var(--show)); overflow: auto; scrollbar-width: none; } .open.on .ls { height: calc(var(--row) * var(--show) + 34px); padding-bottom: 34px; margin-bottom: -34px; } .wt .open.on .ls { height: calc(var(--row) * var(--show) + 5px); padding-bottom: 5px; margin-bottom: -5px; }
.ls.cut-a { -webkit-mask: linear-gradient(#0000, #000 14px); mask: linear-gradient(#0000, #000 14px); } .wt .ls.cut-z { -webkit-mask: linear-gradient(to top, #0000, #000 8px); mask: linear-gradient(to top, #0000, #000 8px); } .wt .ls.cut-a.cut-z { -webkit-mask: linear-gradient(#0000, #000 14px calc(100% - 8px), #0000); mask: linear-gradient(#0000, #000 14px calc(100% - 8px), #0000); }
.open { animation: up .2s cubic-bezier(.2, .8, .3, 1); } @keyframes up { from { transform: translateY(calc(var(--row) * (var(--show) - ${FULL}))); } } @media (prefers-reduced-motion: reduce) { .open { animation: none; } }
.tl { display: flex; justify-content: flex-end; margin: -50px 8px 2px; } .tl button { min-width: 48px; min-height: 48px; display: grid; place-items: center; } .tl [data-key=add] { margin-left: 12px; }
.x { position: absolute; top: 50%; margin-top: -22px; width: 44px; height: 44px; display: grid; place-items: center; color: var(--x); } .left { left: calc(100% + 2px); } .right { right: calc(100% + 2px); }
@media (max-width: 379px) { :host { --o: 78px; --cg: 14px; --row: 48px; --cnt: 34px; } .hd b { font-size: 31px; line-height: 34px; } .go .a { font-size: 17.5px; } .go .k { font-size: 18px; } .go time { font-size: 19.5px; } .ln .w { gap: 9px; } }`;
  /* a warning, what is late, the jobs of the piglets, the rest by the days left, what is only to know */
  const rank = (l) => { const m = /^(\d+) days? left/.exec(l.when); return l.icon === 'warn' ? 0 : l.state === 'late' ? 1 : l.btn ? (l.part === 'prod' ? 2 : 100) + (m ? +m[1] : 0) : l.state === 'wait' ? 900 : 800; }, num = (l) => (/^\d+ piglets/.exec(l.who) || [''])[0];
  return { mapCss: B.mapCss + ' .stage .pl.goal.gone { outline: none; }', css, draw(s, h) {
    const p = h.plan(s), [a, ...pig] = p.prod, due = !!(a && a.btn), list = [...pig, ...p.rest].map((l, k) => [l, rank(l), k]).sort((x, y) => x[1] - y[1] || x[2] - y[2]).map(([l]) => l), first = due ? null : list.find((l) => l.btn);
    /* the number of the piglets stands once, at the first of their jobs */
    const jobs = [due && a, ...list.filter((l) => l.part === 'prod')].filter((l) => l && num(l)), who = (l) => jobs.indexOf(l) > 0 && num(l) === num(jobs[0]) ? { ...l, who: l.who.replace(/^\d+ piglets(, )?/, '') } : l;
    /* amber once: on the key when that is the one to press next, else behind the late words */
    const when = (l) => { const t = h.sub(who(l)); return l.late && l !== first ? t.replace(/^<em>/, '<em class="tag on">').replace(/,?\s*(· )?<em>/, '<em class="tag">') : t; };
    const row = (l) => `<div class="ln ${l.state === 'wait' ? 'wait' : ''}" data-line="${p.at(l)}"><button class="w"><span class="sg ${l.icon === 'warn' ? 'warn' : ''}">${h.ic(l.icon, 20, 1.9)}</span><span class="t"><b>${l.title}</b><i>${when(l)}</i></span></button>${l.btn ? `<button class="k ${l.state} ${l === first ? 'next' : ''}" data-key="act" ${l === first ? 'data-next' : ''}><i>${l.btn}</i></button>` : ''}</div>`;
    const more = list.slice(FULL), late = more.filter((l) => l.late).length, open = more.length > 0 && s.pick === 1, slim = s.w < 380, R = slim ? 48 : 49;
    /* how many rows the risen list shows: a piece of the next one says that it goes on */
    const fit = Math.floor(s.h * (slim ? .48 : .45) - (slim ? 193 : 197) - (due ? 6 : 11)), show = Math.min(list.length, fit / R, Math.floor(fit / R) + 24 / R);
    const count = !more.length ? '' : more.reduce((w, l) => `<span data-line="${p.at(l)}">${w}</span>`, `<button class="cn" data-pick="${open ? 0 : 1}" aria-expanded="${open}"><span>${more.length} more${late ? `, <em>${late} late</em>` : ''}</span>${h.ic(open ? 'down' : 'up', 16, 2.2)}</button>`);
    const strip = !list.length ? '' : `<div class="tr ${first ? 'up' : ''} ${count ? 'has' : ''} ${open ? 'open' : ''} ${show < list.length ? 'on' : ''}" style="--show:${show}">${count}<div class="ls" ${open ? 'data-scroll="y"' : ''}>${(open ? list : list.slice(0, FULL)).map(row).join('')}</div></div>`;
    const no = s.empty ? `<span class="no">${s.pen}</span>` : `<button class="no" data-key="record">${h.who(s)}${h.ic('right', 15, 2.1)}</button>`, on = h.way(s, 1, 'a' + (p.any ? '' : ' on'), 17), i = a ? `data-line="${p.at(a)}"` : '';
    return { room: 104, top: `<div class="tl"><button data-key="find" aria-label="Search pig or pen">${h.ic('search', 21)}</button><button data-key="scan" aria-label="Scan">${h.ic('scan', 21)}</button><button data-key="add" aria-label="Record">${h.ic('plus', 23)}</button></div>`, onmap: `<button class="x ${s.side}" data-key="close" aria-label="Close">${h.ic('close', 20, 2.1)}</button>`,
      panel: `<div class="n ${due ? '' : 'wt'}">${strip}<div class="hd"><div ${i}><b data-title>${a ? a.title : s.empty ? 'Empty pen' : s.map}</b></div><div class="wh"><span class="w" ${i}>${!a ? 'Nothing planned' : a.wait ? a.wait.verb + ' ' + a.wait.at : h.sub(a)}</span>${no}</div><div class="go">${h.way(s, -1, 'a', 17)}${due ? `<button class="k ${a.state}" ${i} data-key="act" data-next>${a.btn}</button>` : `<time ${i}>${a && a.wait ? a.wait.long : ''}</time>`}${p.any ? on : on.replace('<button', '<button data-next')}</div></div></div>` }; } }; };
