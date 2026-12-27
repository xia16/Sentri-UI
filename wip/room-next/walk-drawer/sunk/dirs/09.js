/* "Sideways": every thing at this pig is a plane of its own with the same three rows: title, when, key. They stand side by side and the thumb pushes them; the drawer has one height for every pig.
     raised plane with a key       something to do here, always one width, so the key has one place. The one to press next is white (amber when late)
     low plane, as wide as its words   nothing to press: where the key would be stands how long still, or the sign from the map
   Order: her task of production, then a warning, late, the jobs of the piglets, the rest. What follows stands one step lower and looks out at the right edge; the word on its key moves into the part that is seen, so also a cut key can be read. The marks count the planes, amber for a late one; their room stays free when there is only one plane, so the main key has the same place at every pig. */
window.DIR = { name: 'Sideways', idea: 'One thing on one plane, always the same three rows; the thumb pushes the next one in and the drawer never grows.' };
window.DRAW = (X) => {
  const B = SUNK(X), light = (a) => `color-mix(in srgb, var(--txt) ${a}%, transparent)`, mid = 'color-mix(in srgb, var(--p0) 55%, var(--p1))';
  const css = `
:host { --in: 10px; --pad: 18px; --cw: calc(100% - 94px); color: var(--txt); }
b { font-weight: 600; display: block; white-space: nowrap; } em { font-weight: 600; color: var(--late); } .sub { display: block; white-space: nowrap; }
.st { display: flex; align-items: flex-end; gap: 7px; overflow: auto hidden; scroll-snap-type: x mandatory; scroll-padding: 0 var(--in); padding: 6px var(--in) 20px; margin-bottom: -20px; }
/* only to know: low, as wide as its words */
.c { flex: 1 0 auto; scroll-snap-align: start; display: flex; flex-direction: column; border-radius: 22px; background-color: color-mix(in srgb, var(--g) 45%, var(--p0)); padding: 0 6px 6px; transition: background-color .16s; }
.c .w { display: block; width: 100%; flex: 1; text-align: left; padding: 12px 12px 0; } .c b { font-size: 20px; line-height: 26px; letter-spacing: -.3px; } .c .sub { font-size: 16px; line-height: 23px; color: var(--soft); min-height: 23px; }
.c .k, .c .in { height: 54px; margin-top: 12px; border-radius: 16px; display: flex; align-items: center; padding: 0 12px; font-weight: 600; white-space: nowrap; }
.c .in { font-size: 21px; letter-spacing: -.4px; } .c .in i { width: 34px; height: 34px; border-radius: 10px; display: grid; place-items: center; background: ${mid}; } .c .in .warn { background: var(--txt); color: var(--keyt); }
/* the word stands in the middle of its key; at the right edge of the screen it moves to the left with what is seen of the key */
.c .k { justify-content: center; font-size: 17.5px; background: var(--p2); box-shadow: inset 0 1px 0 ${light(14)}; } .c .k span { position: sticky; left: 12px; right: 12px; }
/* to do: raised, always one width; the one in front stands highest */
.c.do { flex: 0 0 var(--cw); background-color: ${mid}; box-shadow: inset 0 1px 0 ${light(12)}; } .c.do.at, .c.do.up { background-color: var(--p1); box-shadow: inset 0 1px 0 ${light(20)}, 0 12px 20px -9px #000a, 0 2px 5px #0003; }
.c .k.next { background: var(--key); color: var(--keyt); box-shadow: 0 3px 8px -2px #0006; } .c .k.next.late { background: var(--late); color: var(--latet); }
/* her task of production: always first, one step higher than what follows */
.c.m { background-color: var(--p0); } .c.m .w { padding-top: 15px; } .c.m b { font-size: 28px; line-height: 35px; letter-spacing: -.9px; } .c.m .sub { font-size: 17px; line-height: 23px; } .c.m .in { font-size: 24px; letter-spacing: -.6px; } .c.m .long { letter-spacing: -1.3px; margin-right: -6px; } .c.solo { flex: 1 0 100%; } .c.none.solo { padding-bottom: 18px; }
em.tag { color: var(--latet); background: var(--late); border-radius: 6px; padding: 1px 7px 2px; margin-left: -1px; } em.tag + i { margin-left: 8px; }
.mk { position: relative; display: flex; align-items: center; gap: 7px; width: max-content; height: 10px; margin: 10px auto; } .mk i { width: 7px; height: 7px; border-radius: 5px; background: var(--p2); } .mk .late { width: 10px; height: 10px; background: var(--late); } .mk .at, .mk .late.at { width: 22px; height: 8px; background: var(--txt); } .mk .late.at { background: var(--late); }
/* a late one that does not show yet is also named */
.mk span { position: absolute; left: calc(100% + 9px); top: -5px; font-size: 15px; line-height: 20px; font-weight: 600; color: var(--late); white-space: nowrap; } .mk .seen { visibility: hidden; }
.go { display: grid; grid-template-columns: 104px 1fr 138px; height: 56px; margin: 0 var(--in) 12px; } .go button { height: 56px; display: flex; align-items: center; justify-content: center; gap: 7px; white-space: nowrap; border-radius: 18px; } .go .a, .go .o { font-size: 20px; font-weight: 600; } .go .c1 { display: flex; align-items: center; justify-content: center; font-size: 17px; font-weight: 500; color: var(--soft); gap: 6px; } .go .on { background: var(--key); color: var(--keyt); }
.go button.a, .go .o:not(.on) { background: var(--p0); }
.x { position: absolute; top: 50%; margin-top: -22px; width: 44px; height: 44px; display: grid; place-items: center; color: var(--x); } .left { left: calc(100% + 2px); } .right { right: calc(100% + 2px); }
@media (max-width: 379px) { :host { --cw: calc(100% - 92px); } .c.m b { font-size: 26px; line-height: 33px; } .go { grid-template-columns: 96px 1fr 128px; } }`;
  /* what is late stands first, so that its amber tag still shows when the plane only looks out at the edge */
  const words = (l, h) => { const o = [l.who, l.when.replace(l.late, '').replace(/,\s*$/, '')].filter(Boolean).join(' · '); return l.late ? `<em class="tag">${l.late}</em>${o ? `<i>${o}</i>` : ''}` : h.sub(l); };
  return { mapCss: B.mapCss, css, draw(s, h) {
    const p = h.plan(s), base = B.draw(s, h), all = [...p.prod.slice(0, 1), ...p.rest.filter((l) => l.icon === 'warn'), ...p.rest.filter((l) => l.icon !== 'warn' && l.state === 'late'), ...p.prod.slice(1), ...p.rest.filter((l) => l.icon !== 'warn' && l.state !== 'late')], next = all.find((l) => l.btn), a = p.prod[0], n = all.length + (a ? 0 : 1), solo = n === 1 ? ' solo' : '', far = all.findIndex((l, i) => i && l.state === 'late') + (a ? 0 : 1);
    const card = (l) => { const m = l === a ? ' m' : '', nx = l === next, later = !l.btn && !l.wait && /, tomorrow$/.test(l.when);
      if (l.btn) return `<div class="c do${m}${nx ? ' up' : ''}${solo}" data-line="${p.at(l)}"><button class="w"><b ${m ? 'data-title' : ''}>${l.title}</b><span class="sub">${m ? h.sub(l) : words(l, h)}</span></button><button class="k ${l.state}${nx ? ' next' : ''}" data-key="act" ${nx ? 'data-next' : ''}><span>${l.btn}</span></button></div>`;
      const t = l.wait ? l.wait.long : later ? 'Tomorrow' : '', sub = l.wait ? l.wait.verb + ' ' + l.wait.at : later ? h.sub({ ...l, when: l.when.replace(/, tomorrow$/, '') }) : h.sub(l);
      return `<div class="c${m}${solo}" data-line="${p.at(l)}"><button class="w"><b ${m ? 'data-title' : ''} ${l.title.length > 19 ? 'class="long"' : ''}>${l.title}</b><span class="sub">${sub}</span></button><div class="in">${t || `<i class="${l.icon}">${h.ic(l.icon, 20, 1.9)}</i>`}</div></div>`; };
    const none = a ? '' : `<div class="c m none${solo}"><div class="w"><b data-title>${s.empty ? 'Empty pen' : s.map}</b><span class="sub">Nothing planned</span></div>${solo ? '' : '<div class="in"></div>'}</div>`;
    /* the mark of the plane in front */
    const on = `const c=[...this.children],e=this.scrollLeft+this.clientWidth>=this.scrollWidth-2&&this.scrollLeft>2,i=e?c.length-1:c.reduce((a,k,j)=>Math.abs(k.offsetLeft-10-this.scrollLeft)<Math.abs(c[a].offsetLeft-10-this.scrollLeft)?j:a,0),m=this.nextElementSibling,t=m.querySelector('span');[c,[...m.querySelectorAll('i')]].forEach(q=>q.forEach((k,j)=>k.classList.toggle('at',j===i)));t&&t.classList.toggle('seen',i>=+t.dataset.i-1)`;
    return { room: 104, onmap: base.onmap, top: base.top,
      panel: `<div class="st" data-scroll="x" ${n > 1 ? `onscroll="${on}"` : ''}>${none}${all.map(card).join('')}</div><div class="mk">${n > 1 ? (a ? [] : [{}]).concat(all).map((l, i) => `<i class="${l.state === 'late' ? 'late' : ''}${i ? '' : ' at'}"></i>`).join('') : ''}${far > 1 ? `<span data-i="${far}">${all.filter((l) => l.state === 'late').length} late</span>` : ''}</div><div class="go">${h.way(s, -1, 'a', 17)}${s.empty ? `<span class="c1">${s.pen}</span>` : `<button class="c1" data-key="record">${h.who(s)}${h.ic('right', 15, 2.1)}</button>`}${p.any ? h.way(s, 1, 'o', 17) : h.way(s, 1, 'o on', 17).replace('<button', '<button data-next')}</div>` }; } };
};
