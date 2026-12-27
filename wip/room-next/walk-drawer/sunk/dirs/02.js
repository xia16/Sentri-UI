/* "Do it": there are no buttons beside the words, the plane itself is the key and its words say what the thumb does. Four depths:
     white slab (amber when late)  the one thing to do next, over the whole width
     raised plane                  what else can be done here, always verb first
     hollow                        the place of the slab when her task of production still waits: no verb, how long still at the right
     floor                         only to know and the way to the other pens, never scrolls away
   Order: slab or hollow, then late, then the jobs of the piglets under their number, then the rest. A long list slides under the slab. */
window.DIR = { name: 'Do it', idea: 'Every raised plane is one wide key that says what the thumb does; what has no verb lies low, so she never looks for a button.' };
window.DRAW = (X) => {
  const B = SUNK(X), shade = (a) => `color-mix(in srgb, var(--g), #000 ${a}%)`, light = (a) => `color-mix(in srgb, var(--txt) ${a}%, transparent)`;
  const css = `
:host { --in: 10px; --pad: 20px; --row: 54px; --gap: 6px; --main: 88px; color: var(--txt); }
b { font-weight: 600; display: block; white-space: nowrap; } em { font-weight: 600; } button { display: block; width: 100%; } .sub { display: block; white-space: nowrap; }
.ar { flex: none; display: grid; place-items: center; }
/* the slab, and the hollow it leaves when nothing is to do yet */
.top { position: relative; z-index: 2; margin: 0 var(--in); height: var(--main); border-radius: 24px; display: flex; align-items: center; padding: 0 var(--pad) 2px; width: calc(100% - 2 * var(--in)); text-align: left; }
.top .w { flex: 1; min-width: 0; } .top b { font-size: 30px; line-height: 36px; letter-spacing: -.8px; } .top .sub { font-size: 17px; line-height: 23px; }
.slab { background: var(--key); color: var(--keyt); box-shadow: 0 12px 22px -10px #0009, 0 2px 5px #0004; } .slab .sub { color: color-mix(in srgb, var(--keyt) 78%, var(--key)); } .slab strong { font-weight: 600; color: var(--keyt); } .slab.late { background: var(--late); color: var(--latet); } .slab.late .sub, .slab.late strong { color: var(--latet); }
.hole { background: ${shade(38)}; box-shadow: inset 0 4px 9px -2px #000a, inset 0 -1px 0 ${light(20)}; } .hole .sub { color: var(--soft); display: flex; justify-content: space-between; align-items: baseline; } .hole time { color: var(--txt); font-weight: 600; font-size: 20px; letter-spacing: -.3px; }
/* what else can be done */
.ls { position: relative; margin: -14px var(--in) 0; padding-top: 22px; max-height: calc(22px + var(--lab) + (var(--row) + var(--gap)) * var(--show) - var(--gap)); overflow: auto; border-radius: 0 0 18px 18px; }
.ln { display: flex; align-items: center; height: var(--row); margin-bottom: var(--gap); border-radius: 18px; padding: 0 16px 1px var(--pad); background: linear-gradient(color-mix(in srgb, var(--p1), var(--txt) 5%), var(--p1)); box-shadow: inset 0 1px 0 ${light(17)}, 0 3px 7px #0004; text-align: left; } .ln:last-child { margin-bottom: 0; }
.ln .ar { opacity: .8; } .ln.next .ar { opacity: 1; } .ln .w { flex: 1; min-width: 0; } .ln b { font-size: 17.5px; line-height: 22px; letter-spacing: -.2px; } .ln .sub { font-size: 15px; line-height: 20px; color: var(--soft); }
em.tag { color: var(--latet); background: var(--late); border-radius: 6px; padding: 0 6px 1px; } em.gap { margin-left: 7px; }
.ln.next { background: var(--key); color: var(--keyt); box-shadow: 0 8px 16px -8px #0009; } .ln.next .sub { color: color-mix(in srgb, var(--keyt) 78%, var(--key)); } .ln.next.late { background: var(--late); color: var(--latet); } .ln.next.late .sub { color: var(--latet); } .ln.next em { background: none; padding: 0; color: inherit; }
.lb { height: 26px; padding: 2px 0 0 var(--pad); font-size: 15px; line-height: 20px; color: var(--soft); }
.ls.cut-z { -webkit-mask: linear-gradient(#000 calc(100% - 20px), #0000); mask: linear-gradient(#000 calc(100% - 20px), #0000); }
/* the floor */
.fl { margin-top: 14px; padding: 0 var(--in) 12px; }
.kn { display: flex; gap: 4px; margin: -6px 0 9px; } .kn button { display: flex; align-items: center; gap: 10px; height: 48px; width: auto; flex: 0 1 auto; text-align: left; padding: 0 10px 0 var(--pad); } .kn i { width: 30px; height: 30px; border-radius: 9px; display: grid; place-items: center; background: var(--p0); color: var(--soft); } .kn .warn { background: var(--txt); color: var(--keyt); } .kn b { font-size: 16px; line-height: 20px; } .kn .sub { font-size: 15px; line-height: 20px; color: var(--soft); }
.go { display: grid; grid-template-columns: 104px 1fr 138px; height: 56px; } .go button { height: 56px; display: flex; align-items: center; justify-content: center; gap: 7px; white-space: nowrap; border-radius: 18px; } .go .a, .go .o { font-size: 20px; font-weight: 600; } .go button.a, .go .o { background: var(--p0); } .go .c { display: flex; align-items: center; justify-content: center; font-size: 17px; font-weight: 500; color: var(--soft); gap: 6px; } .go .on { background: var(--key); color: var(--keyt); }
.x { position: absolute; top: 50%; margin-top: -22px; width: 44px; height: 44px; display: grid; place-items: center; color: var(--x); } .left { left: calc(100% + 2px); } .right { right: calc(100% + 2px); }
@media (max-width: 379px) { :host { --pad: 17px; --main: 86px; } .top b { font-size: 28px; line-height: 34px; } .go { grid-template-columns: 96px 1fr 128px; } .ln b { font-size: 17px; } }`;
  const small = (t) => t[0].toLowerCase() + t.slice(1);
  /* the words of the facts with the verb in front */
  const say = (l) => { const t = l.title, k = l.btn; let m; if (!k) return t;
    if (/^Check/.test(k)) return t === 'Return check' ? 'Check for return' : (m = /^(\w+) check$/.exec(t)) ? 'Check ' + small(m[1]) : / check$/.test(t) ? t : 'Check ' + small(t);
    if (k === 'Give') return (m = /^Vaccination, (.+)$/.exec(t)) ? `Give ${m[1]} vaccination` : t === 'Coccidiosis' ? 'Give coccidiosis dose' : 'Give ' + t;
    if (k === 'Fix') return 'Fix ' + small(t.replace(/ (broken|stopped)$/, '')); if (k === 'Move') return /^\d+ \w+$/.test(l.who) ? t.replace('Move', 'Move ' + l.who) : t; if (k === 'Set feed') return t.replace('Feed, ', 'Set feed to '); if (/^Start/.test(k)) return 'Start ' + small(t); return k; };
  const arrow = (z) => `<span class="ar"><svg width="${z}" height="${z}" viewBox="0 0 24 24" stroke-width="2" aria-hidden="true"><path d="M4.500 12h15M13 5.500l6.500 6.500-6.500 6.500"/></svg></span>`;
  /* late words on an amber tag, no comma before it */
  const tag = (t) => t.replace(/^<em>/, '<em class="tag">').replace(/,?\s*(·\s*)?<em>/, '<em class="tag gap">');
  return { mapCss: B.mapCss, css, draw(s, h) {
    const p = h.plan(s), [a, ...pig] = p.prod, base = B.draw(s, h), doing = (l) => !!l.btn, know = p.rest.filter((l) => !l.btn), rest = p.rest.filter(doing), late = rest.filter((l) => l.state === 'late'), other = rest.filter((l) => l.state !== 'late');
    const nums = [...new Set(pig.map((l) => (/^\d+ piglets/.exec(l.who) || [''])[0]))], n = nums.length === 1 ? nums[0] : '', first = a && a.btn ? null : [...late, ...pig, ...other][0];
    const now = (l) => { const w = (/ (today|now)$/.exec(l.btn) || [])[1]; return w && !new RegExp(w, 'i').test(l.when) ? `<strong>${w[0].toUpperCase() + w.slice(1)}</strong> · ` : ''; };
    const top = !a ? `<div class="top hole"><span class="w"><b data-title>${s.empty ? 'Empty pen' : s.map}</b><span class="sub">Nothing planned</span></span></div>`
      : a.btn ? `<button class="top slab ${a.state}" data-line="${p.at(a)}" data-key="act" data-next><span class="w"><b data-title>${say(a)}</b><span class="sub">${now(a)}${h.sub(a)}</span></span>${arrow(26)}</button>`
      : `<button class="top hole" data-line="${p.at(a)}"><span class="w"><b data-title>${a.title}</b><span class="sub"><span>${a.wait ? a.wait.verb + ' ' + a.wait.at : a.when}</span><time>${a.wait ? a.wait.long : ''}</time></span></span></button>`;
    const line = (l, who) => { const sub = h.sub({ ...l, who: l.btn === 'Move' && /^\d+ \w+$/.test(l.who) ? '' : who ? l.who.replace(/^\d+ piglets(, )?/, '') : l.who }); return `<button class="ln ${l.state} ${l === first ? 'next' : ''}" data-line="${p.at(l)}" data-key="act" ${l === first ? 'data-next' : ''}><span class="w"><b>${say(l)}</b><span class="sub">${tag(sub)}</span></span>${arrow(20)}</button>`; };
    const list = [...late.map((l) => line(l)), ...(n ? [`<div class="lb">${n}</div>`] : []), ...pig.map((l) => line(l, n)), ...other.map((l) => line(l))], all = late.length + pig.length + other.length, low = s.h < 800, show = low ? (all > 2 ? (know.length ? 1.55 : 2.5) : all) : all > 3 ? 2.55 : all;
    return { room: 104, onmap: base.onmap, top: base.top,
      panel: `${top}${all ? `<div class="ls" style="--show:${show};--lab:${n ? 26 : 0}px" data-scroll="y">${list.join('')}</div>` : ''}<div class="fl">${know.length ? `<div class="kn">${know.map((l) => `<button data-line="${p.at(l)}"><i class="${l.icon}">${h.ic(l.icon, 19, 1.9)}</i><span><b>${l.title}</b><span class="sub">${h.sub(l)}</span></span></button>`).join('')}</div>` : ''}<div class="go">${h.way(s, -1, 'a', 17)}${s.empty ? `<span class="c">${s.pen}</span>` : `<button class="c" data-key="record">${h.who(s)}${h.ic('right', 15, 2.1)}</button>`}${p.any ? h.way(s, 1, 'o', 17) : h.way(s, 1, 'o on', 17).replace('<button', '<button data-next')}</div></div>` }; } };
};
