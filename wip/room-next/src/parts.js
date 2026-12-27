/* ===== THE PARTS =====
   Every part has fixed areas, and an area takes only its own kind of fact (parts/1-facts-and-areas.md).
   Nothing here knows a pig, a task or a room: say.js fills the areas, and a part draws what it is given.

   PEN     1 who    2 daily signs    3 place    4 the line of the view that is on
   DRAWER  1 who and how it is    2 what else is open here    3 the work in hand    4 the way on
   The same four areas stand in every drawer: a pig, a pen, a room, a task, a kind of work. */

/* the sign of a kind of daily work. All kinds look alike: filled = something to do, outlined = something to know, pale = done today.
   Signs stand on pens, chips and tags. A row and the work in hand have a plain picture, the same for a dose and for a mating */
const mark = (k, done, late) => `<i class="mk ${done ? 'dn' : KIND[k].act ? 'act' : 'know'} ${k}${late ? ' due' : ''}">${ic(KIND[k].icon, 14, 2.2)}</i>`;
const lt = (w, t) => !w ? '' : t === 'late' ? `<em class="lt">${w}</em>` : w;

/* AREA 2 of a pen: up to max signs. What is done goes first when there are too many, then the rest is a number */
function SIGNS(l, max, count) {
  let q = l.slice(); while (q.length > max && q.some((x) => x.done)) q.splice(q.map((x) => !!x.done).lastIndexOf(true), 1);
  const cut = q.length > max ? q.slice(0, Math.max(1, max - 1)) : q, one = (x) => (x.i ? `<i class="mk dn rec">${ic(x.i, 14, 2.2)}</i>` : mark(x.k, x.done, x.late)) + (count && !x.done && !x.i && (x.all || x.p || x.n > 1) ? `<i class="more">${x.all ? 'all' : x.n}</i>` : '');
  return q.length ? `<span class="mks n${cut.length}">${cut.map(one).join('')}${q.length > cut.length ? `<i class="mk know nx">+${q.length - cut.length}</i>` : ''}</span>` : '';
}
/* AREA 4 of a pen. i: the sign of the view that is on, always in front of the word. t: late, amber, good, busy, mute */
const LINE = (l) => l && l.w ? `<span class="r2${l.t ? ' t-' + l.t : ''}${l.in ? ' in' : ''}">${l.i ? `<i class="li${l.go1 ? ' q' : ''}">${ic(l.i, 14, l.i === 'tick' ? 3 : 2.1)}</i>` : ''}${l.n != null && l.n !== '' ? `<em>${l.n}</em>` : ''}<span class="el">${/^\d{1,3}$/.test(l.n) && /^(Pregnant|Bred|Weaned|Farrow|Gilt)/.test(l.w) ? l.w[0].toLowerCase() + l.w.slice(1) : l.w}</span>${l.sg && l.sg.length ? SIGNS(l.sg, 2) : ''}</span>` : '';
/* face: plain (nothing is on: every pen looks the same and only the signs speak), todo (white, work for the view that is on), off (nothing to answer here now), good, amber (needs somebody), late (its day has passed), busy (goes on now), empty
   form: pen, group, stall, loose. The areas are the same, only their places on the small tiles differ */
function PEN(o) {
  const c = `${o.face || 'off'}${o.empty ? ' empty' : ''}${o.here ? ' here' : ''}${o.pick ? ' pick' : ''}${o.cls ? ' ' + o.cls : ''}`, at = `data-part="${o.form}" data-do="${o.go[0]}" data-a="${esc(o.go[1])}"`, L = o.lines || (o.line ? [o.line] : []), sg = SIGNS(o.signs || [], o.max || 3, o.count);
  if (o.form === 'stall') return `<button class="st ${c}" ${at}><span class="no">${o.place}<span class="rs">${sg}</span></span>${o.who ? `<b>${o.who}</b>` : ''}${L.map(LINE).join('')}</button>`;
  if (o.form === 'loose') return `<button class="lo ${c}" ${at}><span class="r1"><b>${o.who}</b><span class="rs">${sg}</span></span>${L.map(LINE).join('')}</button>`;
  if (o.form === 'group' && L.some((l) => l && l.i) && L.some((l) => l && !l.i && l.n)) L.forEach((l) => { if (l && !l.i) l.in = 1; });   // numbers stand under numbers, also when only some lines have a sign
  const inside = `<span class="r1"><b${o.quiet ? ' class="q"' : String(o.who).length > 5 ? ' class="lng"' : ''}>${o.who}</b>${o.cells && o.place ? `<i>${o.place}</i>` : ''}<span class="rs">${sg}</span>${!o.cells && o.place ? `<i>${o.place}</i>` : ''}</span>${L.map(LINE).join('')}`;
  return `<button class="pl${o.form === 'group' ? ' grp' : ''} ${c}" style="${o.style || ''}" ${at}>${o.form === 'group' ? `${(o.cells || [])[0] || ''}<span class="lab">${inside}</span>${(o.cells || [])[1] || ''}` : inside}</button>`;
}

/* AREA 2 of a drawer: one row that slides sideways, sign and name side by side (owner, 13 and 22 December). The same part for a room, where a kind has a number, and for a pig, where a thing has its name.
   n: how many. on: it is the one in area 3 now. late: only what has a day of its own. The last one that fits is cut by the edge on purpose: it says that there is more */
/* the X stands on the thing it closes: on her card, on the row of the task, on the tag of a kind of work. Never beside them, where nobody can say what goes (blind reading, 23 December) */
const XKEY = (w, s) => `<button class="ibtn xk${s ? ' xw' : ''}" data-do="close" data-a="me" aria-label="Close ${esc(w || '')}">${ic('close', 20, 2.2)}${s ? `<small>${s}</small>` : ''}</button>`;   // s: a word under it, where the X leaves a place and not only a card
const TAG = (o) => o.n != null ? `<button class="tag kt${o.on ? ' on' : ''}" data-do="${o.go[0]}" data-a="${esc(o.go[1])}"${o.on ? ' aria-pressed="true"' : ''}>${mark(o.k)}<span class="kw">${o.w}</span> <b${o.t === 'late' ? ' class="lt"' : ''}>${o.n}${o.of || ''}</b>${o.x ? ic('close', 14, 2.4) : ''}</button>` : `<button class="tag${o.done ? ' done' : ''}${o.on ? ' on' : ''}${o.set ? ' set' : ''}" data-do="${(o.go || ['none'])[0]}" data-a="${esc((o.go || ['', ''])[1])}"${o.on ? ' aria-pressed="true"' : ''}>${o.done ? ic('tick', 16, 2.8) : o.k ? mark(o.k) : o.i ? `<i class="dsg">${ic(o.i, 18, 2)}</i>` : ''}<span>${o.w}${o.n != null ? ` <b${o.t === 'late' ? ' class="lt"' : ''}>${o.n}</b>` : ''}${o.late ? ` <em class="lt">${o.late}</em>` : ''}</span>${o.x ? ic('close', 14, 2.4) : o.go && o.go[0] !== 'none' && !o.on && !o.done ? ic('right', 13, 2.4) : ''}</button>`;
const TAGS = (l) => l && l.length ? `<div class="tags">${l.map(TAG).join('')}</div>` : '';
/* AREA 3 of a drawer, in one of four forms: a row that opens something, a question with its keys, an answer with what comes next, or nothing planned */
const ROW = (o) => row({ lead: o.pc ? `<b class="pc">${o.pc}</b>` : lead(o.k ? KIND[o.k].icon : o.i || 'tick', o.later ? 'later' : o.done ? 'ok' : ''), title: o.w, line: lt(o.s, o.t), go: o.go, undo: o.undo, cls: o.later ? 'later' : o.done ? 'done' : 'prod' });   // two lines, in a sheet
const RING = '<i class="ring"></i>';   // a choice, not a way to another page
const MORE = (w) => `<span class="mr">${w}</span>`;   // the word before the arrow: more about it, or that it is recorded behind the arrow
const ROW1 = (o) => { const b = `${o.bare ? '' : lead(o.k ? KIND[o.k].icon : o.i || 'tick', o.later ? 'later' : o.done ? 'ok' : '')}<span class="tx"><b>${nb(o.w)}</b>${o.sub ? `<small>${nb(o.sub)}</small>` : ''}</span>${o.on && !o.keep || !o.s ? '' : `<span class="s1${o.t === 'late' ? ' lt' : ''}">${nb(o.s)}</span>`}${o.sx ? `<span class="hx">${o.sx}</span>` : ''}${o.on ? '' : o.go && !o.undo ? (o.go[0] === 'only' ? `<span class="fp">Changed${ic('right', 14, 2.6)}</span>` : ic(o.ar || 'right', 18, 2)) : ''}`; if (o.on && !o.go) o.go = ['none', ''];   /* the one that is on does nothing: the X at its end ends it */ return `<div class="row one${o.later ? ' later' : o.done ? ' done' : ' prod'}${o.on ? ' on' : ''}">${o.go ? `<button class="hit" data-do="${o.go[0]}" data-a="${esc(o.go[1])}"${o.on ? ' aria-pressed="true"' : ''}>${b}</button>` : `<div class="hit">${b}</div>`}${o.x ? XKEY(o.w, 'Show all') : ''}${o.undo ? `<button class="word" data-do="undo" data-a="${o.undo}">Undo</button>` : ''}</div>`; };   // one line, in a drawer
const ASKL = (o) => {
  const body = `${o.res ? `<i class="bd rs ${o.res}">${ic(o.res === 'good' ? 'tick' : o.i || (o.k ? KIND[o.k].icon : 'Eye'), 20, o.res === 'good' ? 2.8 : 2)}</i>` : `<i class="ai">${ic(o.k ? KIND[o.k].icon : o.i || 'tick', 20, 2)}</i>`}<span class="aw"><b>${o.w}</b>${o.s ? `<small>${lt(o.s, o.t)}</small>` : ''}</span>`;
  const right = o.hint ? `<span class="hint">${o.hint.join('<br>')}</span>` : o.chip ? `<button class="dose${o.chip.t ? ' ' + o.chip.t : ''}" data-do="${o.chip.go[0]}" data-a="${esc(o.chip.go[1])}">${ic(o.chip.i, 16, 2)}<span>${o.chip.w}</span>${ic('right', 14, 2.2)}</button>` : o.key ? `<button class="word" data-do="${o.key[1]}" data-a="${esc(o.key[2])}">${WORD2(o.key[0], o.key[3])}</button>` : '';
  return o.more ? `<button class="askl" data-do="${o.more[0]}" data-a="${esc(o.more[1])}">${body}${Math.max(...String(o.s || '').split('<br>').map((w) => w.replace(/<[^>]*>/g, '').length)) <= (tiny() ? 21 : slim() ? 28 : 36) && !(slim() && (o.k === 'note' || String(o.w).length > 21)) ? MORE('Details') : ''}${ic('right', 18, 2)}</button>` : `<div class="askl${o.res ? ' res ' + o.res : ''}">${body}${right}</div>`;
};
/* a key that opens something first ends with an arrow. A key without one records at once */
const OPENS = ['form', 'why', 'half', 'miss', 'dose', 'sample', 'finish-task', 'heatlog'], opens = (w, d) => OPENS.includes(d) ? `${w}<i class="go2">${ic('right', 14, 2.6)}</i>` : w;
const WORD2 = (w, s) => s ? `<span class="w2"><span>${w}</span><small>${s}</small></span>` : w;   // a second line says what the key does to the rest
const KEYS = (l) => l && l.length ? keys(...l.map(([w, d, a, c, i, s]) => key(WORD2(opens(w, d), s), d, a, c, i))) : '';
/* AREA 1. t: how it is, in few words. Under it one quiet line: the batch, then one fact. On the right only the key that ends or picks. It never holds more */
const HEADL = (o) => { const only = /^\u200bonly/.test(o.s || ''); if (only) o.s = o.s.slice(5); const l = [o.batch ? `${only ? 'Only ' : ''}<b class="bt">${o.batch}</b>` : '', [lt(o.s, o.st), o.q].filter(Boolean).join(', ')].filter(Boolean).join(' '); return `<div class="hd">${o.go ? `<button class="tx" data-do="${o.go}">` : '<span class="tx">'}<h2${o.tt === 'late' ? ' class="lt"' : ''}>${cap(o.t)}</h2>${l || o.go ? `<small>${l}${o.go ? `<span class="nw">\u2060${ic('right', 14, 2.2)}</span>` : ''}</small>` : ''}${o.go ? '</button>' : '</span>'}${o.end ? `<button class="word${o.end[3] ? ' ' + o.end[3] : ''}" data-do="${o.end[1]}" data-a="${esc(o.end[2] || '')}">${WORD2(opens(o.end[0], o.end[1]), o.end[4])}</button>` : ''}${o.x ? XKEY('', o.x === 1 ? '' : o.x) : ''}</div>`; };
/* what is only said, not opened: plain lines. They have no sign and no arrow, so nobody takes them for a row that can be tapped */
const FACTL = (l, c) => `<dl class="${c || 'said'}">${l.map(([w, s]) => `<div><dt>${w}</dt><dd>${s || ''}</dd></div>`).join('')}</dl>`;
function DRAWER(o) {
  const w = o.work || {}, keys = w.keys && w.keys.length ? KEYS(w.keys) : '', rows = w.rows && w.rows.length ? `<div class="rows wrk${o.move ? ' tall' : ''}">${w.rows.map(ROW1).join('')}</div>` : '';
  const facts = w.facts && w.facts.length ? FACTL(w.facts) : '';
  /* a result is a coloured card inside the white drawer, and the next step stands on it (owner, 20 December). What comes later stands under it, in grey */
  if (w.ask && w.ask.res) return HEADL(o.head) + TAGS(o.open) + `<div class="resc ${w.ask.res}">${ASKL(w.ask)}${w.last ? '' : keys}</div>` + rows + (w.last ? keys : '') + (o.move || '');
  return HEADL(o.head) + TAGS(o.open) + (w.ask ? ASKL(w.ask) : '') + (w.last ? [rows, facts, keys] : [keys, rows, facts]).join('') + (o.move || '');
}
