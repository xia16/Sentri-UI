/* The live phone: a test room whose pens hold the twelve cases. A version (t1, t2, t3) only draws; what is shown, in which order, how it folds, where the map stands and what a tap does is the same for all three. */
{
  const D = window.DRAWER, $ = (s, e = document) => e.querySelector(s), clone = (x) => JSON.parse(JSON.stringify(x)), px = (n) => Math.round(n * 10) / 10 + 'px';
  document.head.insertAdjacentHTML('beforeend', '<style>' + (D.mapCss || '') + '</style>');
  document.body.innerHTML = `<div class="phone" data-view="room">${BAR}<div class="head">${HEAD}</div>${STAGE}<div class="panel"></div><div class="tip"><span>Tap a pen</span></div><div class="say" role="status"></div></div>`;
  const P = $('.phone'), st = $('.stage'), map = $('.map'), pn = $('.panel'), say = $('.say'), pens = [...st.querySelectorAll('.pl')].filter((p) => p.dataset.a), base = P.className, HEADH = 104, calm = matchMedia('(prefers-reduced-motion: reduce)');
  /* she walks up lane A, across, down lane B, on to the next aisle: every pen once, also the empty ones, and never in a circle */
  const lane = (l) => pens.filter((p) => p.dataset.a[0] === l).map((p) => p.dataset.a).sort((a, b) => a.slice(1) - b.slice(1)), order = [...lane('A'), ...lane('B').reverse(), ...lane('C'), ...lane('D').reverse()];
  const host = map.appendChild(Object.assign(document.createElement('div'), { className: 'host' }));
  const sg = (d, z = 14, w = 2.2) => `<svg width="${z}" height="${z}" viewBox="0 0 24 24" stroke-width="${w}" aria-hidden="true"><path d="${d}"/></svg>`;
  st.removeAttribute('style');
  pens.forEach((p) => { p.classList.remove('here'); const el = $('.el', p); if (!el) return delete CASE[p.dataset.a]; const c = FACTS.find((f) => f.id === CASE[p.dataset.a]); $('.rs', p).innerHTML = c.signs ? `<span class="mks n${c.signs.length}">` + c.signs.map((k) => `<i class="mk ${k === 'warn' || k === 'watch' ? 'know' : 'act'} k-${k}">${sg(IC[MAP[k]])}</i>`).join('') + '</span>' : ''; if (c.id === 12) { $('b', p).textContent = p.dataset.a; $('.rs', p).nextElementSibling?.remove(); } if (p.dataset.a === 'A08') $('b', p).textContent = '1388'; el.innerHTML = c.flame ? `<span style="display:inline-flex;align-items:center;gap:4px">${sg(IC.Heat, 15, 2)}${c.map}</span>` : c.map; });
  /* the lanes fill every width of phone */
  const lanes = () => { const W = P.clientWidth, page = W - 16, l = (page - 68) / 2; map.style.width = px(page * 2 + 16); st.querySelectorAll('.page, .door').forEach((e) => e.style.width = px(page)); st.querySelectorAll('.lane').forEach((e) => e.style.width = px(l)); };
  const h = { ic: (n, z = 20, w = 1.9) => `<svg width="${z}" height="${z}" viewBox="0 0 24 24" stroke-width="${w}" aria-hidden="true"><path d="${IC[MAP[n] || n]}"/></svg>`,
    /* a key of the way: number of the pen and the arrow the way goes on the map. Across the aisle there is no arrow, there the map shows the pen. At the first and the last pen of the room the key is not there, its place stays */
    way: (s, d, cls, z, wrap) => { const to = order[order.indexOf(s.pen) + d], n = d < 0 ? 'back' : 'on'; if (!to) return `<span class="${cls} none"></span>`; const same = to[0] === s.pen[0], up = +to.slice(1) > +s.pen.slice(1), a = same ? h.ic(up ? 'up' : 'down', z, 2.1) : ''; return `<button class="${cls}" data-key="${n}">${wrap ? (d < 0 || !same || !up ? to + a : a + to) : d < 0 ? a + to : to + a}</button>`; },
    /* the middle key opens her record: her number, for a pen of pigs without numbers how many they are */
    who: (s) => s.no || (/^(\d+)/.test(s.map || '') ? RegExp.$1 + ' pigs' : s.pen),
    /* a time that is still to come, in two pieces: how long (52 days) and when (15 Feb) */
    wait: (l) => { const m = /^(\S+) in (\S+ \S+), (.+)$/.exec(l.when); return l.btn || !m ? null : { verb: m[1], lead: m[1] + ' in ' + m[2], long: m[2], date: m[3] }; },
    /* who · when; the late words in <em> */
    sub: (l) => [l.who, l.when].filter(Boolean).join(' · ').replace(new RegExp(l.late || '$^', 'i'), '<em>$&</em>'),
    names: (ls) => ls.map((l, i) => i ? l.title[0].toLowerCase() + l.title.slice(1) : l.title).join(', '),
    /* what stands where: production, then the rest. In the rest a warning comes first (she needs it before she goes in), then what is late, then the others.
       The rest gets two rows. Does it need more, the first job stays and one row names all the others */
    plan: (s, more) => { const at = (l) => s.lines.indexOf(l), late = (l) => l.state === 'late' ? 0 : 1, warn = (l) => l.icon === 'warn' ? 0 : 1, prod = s.lines.filter((l) => l.part === 'prod'), r = s.lines.filter((l) => l.part === 'rest'), jobs = r.filter((l) => l.btn).sort((a, b) => late(a) - late(b)), know = r.filter((l) => !l.btn).sort((a, b) => warn(a) - warn(b)), first = know[0] && !warn(know[0]), rows = jobs.map((l) => ({ job: l })), pairs = [];
      for (let i = 0; i < know.length; i += 2) pairs.push({ know: know.slice(i, i + 2) });
      const all = first ? [...pairs, ...rows] : [...rows, ...pairs], folds = all.length > 2, f = { fold: [...know, ...jobs.slice(1)] }; if (folds && more && pairs[0]) pairs[0].less = true;
      return { prod, rest: folds && !more ? (first ? [f, rows[0]] : [rows[0], f]) : all, main: prod.find((l) => l.btn), any: s.lines.some((l) => l.btn), at }; } };
  const root = (e) => e.shadowRoot || e.attachShadow({ mode: 'open' }), css = '<style>' + BASE + (D.css || '') + '</style>'; let open = null, cur = null, t0 = 0, born = 0, tapped = -1e4, dark = 1e4, slides = [];
  const pen = (n) => pens.find((q) => q.dataset.a === n), facts = (n) => { const f = FACTS.find((c) => c.id === CASE[n]), s = f ? clone(f) : { empty: true, lines: [] }; s.pen = n; if (s.no) s.no = $('b', pen(n)).textContent; return s; };
  /* the map stands at its new place at once and its pens slide there from the old one, so that what hangs at her pen and the keys never jump */
  const move = (from, top, left, still) => { st.scrollTo({ top, left, behavior: 'instant' }); const d = [st.scrollLeft - from[1], st.scrollTop - from[0]]; if (still || calm.matches || !(d[0] || d[1])) return; slides = [...map.children].filter((e) => e !== host).map((e) => e.animate([{ transform: `translate(${d[0]}px, ${d[1]}px)` }, { transform: 'none' }], { duration: 170, easing: 'cubic-bezier(.2, .7, .3, 1)' })); };
  const draw = (o = {}) => { slides.forEach((a) => a.cancel()); const from = [st.scrollTop, st.scrollLeft]; P.style.setProperty('--h', P.clientHeight + 'px'); lanes(); const i0 = order.indexOf(open), nx = order[i0 + 1]; pens.forEach((q) => { const a = q.dataset.a; q.classList.toggle('here', a === open); q.classList.remove('came', 'goal'); if (open && nx && a === nx && nx[0] !== open[0]) q.classList.add('goal'); if (!open && a === o.came) q.classList.add('came'); }); $('.tip').hidden = !!open;
    if (!open) { P.className = base; root(pn).innerHTML = root(host).innerHTML = ''; st.style.paddingBottom = '96px'; move(from, from[0], from[1], o.still); return; }
    const p = pen(open), s = facts(open), y0 = o.y ?? p.getBoundingClientRect().top - P.getBoundingClientRect().top; Object.assign(s, { side: 'AC'.includes(open[0]) ? 'left' : 'right', w: P.clientWidth, h: P.clientHeight }); cur = s; st.style.paddingBottom = '900px';
    const r = D.draw(s, h, o) || {}; P.className = base + ' is-open ' + (o.rise ? 'rise ' : '') + (r.cls || ''); root(pn).innerHTML = css + (r.panel || ''); root(host).innerHTML = css + (r.onmap || '');
    /* the pen in the measures of the map, so that what hangs at it moves with it */
    const M = map.getBoundingClientRect(), b = p.getBoundingClientRect(), g = [...p.closest('.page').querySelectorAll('.pl')].map((e) => e.getBoundingClientRect()), L = Math.min(...g.map((e) => e.left)), R = Math.max(...g.map((e) => e.right)), pl = p.closest('.page').getBoundingClientRect().left; P.style.setProperty('--L', px(L - pl)); P.style.setProperty('--R', px(P.clientWidth - R + pl)); [['left', b.left - M.left], ['top', b.top - M.top], ['width', b.width], ['height', b.height]].forEach(([k, v]) => host.style[k] = px(v)); [['--gl', b.left - L], ['--gr', R - b.right]].forEach(([k, v]) => host.style.setProperty(k, px(v)));
    /* a list that does not fit scrolls, its first row (a warning) in sight */
    const list = root(pn).querySelector('[data-scroll]'), H = P.clientHeight, gone = pn.offsetHeight + HEADH + b.height + 20 - H; if (list && gone > 0) { list.style.maxHeight = px(list.offsetHeight - gone); list.classList.add('cut'); }
    root(pn).querySelector('.cut')?.addEventListener('scroll', (e) => e.target.classList.toggle('cut', e.target.scrollTop + e.target.clientHeight < e.target.scrollHeight - 3));
    const ph = pn.offsetHeight, hang = root(host).querySelector('[data-hang]'), space = H - ph - HEADH - b.height; P.style.setProperty('--ph', ph + 'px');
    /* what hangs at the pen gets the space between the pen and the panel; a panel gets room above it to run out into the map */
    let need = 0; if (hang) { host.style.setProperty('--max', px(space - 26)); need = hang.offsetHeight + 24; if (hang.firstElementChild.scrollHeight > hang.offsetHeight + 1) hang.classList.add('cut'); }
    const wish = r.room ?? 24, room = Math.max(16, Math.min(o.more !== undefined ? H - ph - b.height - y0 : wish, wish, space - 4)), edge = H - ph - b.height - (r.home ? need : room); P.style.setProperty('--room', px(room));
    /* opened from the map: the map stays, unless her pen would be covered. Walking on: her pen stands right above her words. A version with a home brings her pen to one place on the screen, so its main key has one place too */
    const y = Math.max(HEADH + 2, r.home ? Math.min(edge, H - ph - b.height - r.home) : o.walk ? edge : Math.min(y0, edge)), pg = st.querySelectorAll('.page'), i = [...pg].indexOf(p.closest('.page'));
    /* the room ends above what lies on it, no further */
    const top = Math.max(0, st.scrollTop + b.top - P.getBoundingClientRect().top - y), pad = ph + (r.home ? Math.max(r.home, need) : room); st.style.paddingBottom = px(pad); move(from, top, i ? map.offsetWidth - st.clientWidth : 0, o.still);
    /* less than a whole pen between the shape and the way on: no pen looks out there */
    const at = p.getBoundingClientRect(), gap = H - ph - (at.bottom - P.getBoundingClientRect().top) - (hang ? hang.offsetHeight : 0); if (hang) host.style.setProperty('--fall', px(hang.offsetHeight + (gap < 96 ? gap : 0))); dark = H - ph - (r.room ? room * .42 : 0); born = performance.now(); };
  const toast = (w) => { say.textContent = w; say.classList.add('on'); clearTimeout(t0); t0 = setTimeout(() => say.classList.remove('on'), 1500); };
  const top = () => pen(open).getBoundingClientRect().top - P.getBoundingClientRect().top;
  const close = () => { const came = open; open = null; draw({ came }); };
  const press = (e) => { const k = e.target.closest('[data-key]'), l = e.target.closest('[data-line]'), L = l && cur.lines[+l.dataset.line]; e.stopPropagation(); if (!k && !L) return;
    if (!k) return toast('Opens ' + L.title); const n = k.dataset.key, y = top();
    if (n === 'back' || n === 'on') { open = order[order.indexOf(open) + (n === 'on' ? 1 : -1)] || open; draw({ y, walk: true }); } else if (n === 'close') close(); else if (n === 'more') draw({ more: k.getAttribute('aria-expanded') !== 'true', y });
    /* a job key takes no tap in the first quarter of a second: the thumb was still walking */
    else if (n === 'act') { if (performance.now() - born > 250) toast(L.title + ': ' + L.btn); } else toast({ record: 'Opens her record', find: 'Opens the search', scan: 'Opens the scanner', add: 'Record something new' }[n]); };
  [pn, host].forEach((x) => root(x).addEventListener('click', press));
  /* the second tap of a hasty thumb meets what has just appeared: only the way on takes it */
  P.addEventListener('click', (e) => { if (performance.now() - tapped < 350 && !e.composedPath().some((x) => x.dataset && /^(on|back)$/.test(x.dataset.key))) { e.stopPropagation(); e.preventDefault(); } }, true);
  st.addEventListener('click', (e) => { if (e.target === host || (open && e.clientY - P.getBoundingClientRect().top > dark)) return; const p = e.target.closest('.pl'); if (p && !p.dataset.a) return; if (!p || p.dataset.a === open) { if (open) close(); return; } const rise = !open; open = p.dataset.a; tapped = performance.now(); draw({ rise }); });
  /* on its own (a phone opens a version full screen) the back arrow of the head leads to the page with the three versions */
  if (window.name !== 'live') { const b = $('.head button, .head a'); if (b) b.addEventListener('click', (e) => { e.preventDefault(); location.href = 'index.html'; }); }
  addEventListener('resize', () => draw({ still: 1 })); draw();
  const want = decodeURIComponent(location.hash.slice(1)); st.scrollTop = 1e6; if (order.includes(want)) { open = want; draw({ still: 1, walk: true }); }
  /* the page around the phones can open a pen in all of them */
  addEventListener('message', (e) => { const n = e.data && e.data.pen; if (order.includes(n)) { open = n; draw({ still: 1, walk: true }); } });
  window.__open = (n, y, o) => { open = n; draw({ still: 1, y, ...o }); }; window.__more = () => draw({ still: 1, more: true, y: top() }); window.__pens = order; window.__case = CASE;
}
