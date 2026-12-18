const fs = require('fs'); const N = process.argv[2];
const edit = (file, pairs) => { let s = fs.readFileSync(N + '/' + file, 'utf8'); pairs.forEach(([a, b]) => { if (s.indexOf(a) < 0) throw new Error(file + ' miss ' + a.slice(0, 80)); s = s.replace(a, b); }); fs.writeFileSync(N + '/' + file, s); };
// ---- the kit: a stall's drinker on either side bar, or in either corner of the front ----
edit('ActLayout3JS.dc.html', [
  [`        const dd = drinkerUnit(drink.type === 'swing' ? 'nipple' : drink.type, 46, H - 3), t = new T.Group(); t.add(dd); t.position.set(sw / 2 - 12, 0, sl / 2 - 1); t.rotation.y = PI; g.add(t);`,
   `        const dd = drinkerUnit(drink.type === 'swing' ? 'nipple' : drink.type, 46, H - 3), t = new T.Group(); t.add(dd);
        // on a side bar it faces into the stall, at its place along the bar (near the front unless moved); at the front, in the corner it was put in
        const side = drink.slot === 'left' ? -1 : drink.slot === 'right' ? 1 : 0;
        if (side) { t.position.set(side * (sw / 2 - 1), 0, Math.max(-sl / 2 + 30, Math.min(sl / 2 - 22, ((drink.pos == null ? 75 : drink.pos) / 100 - 0.5) * sl))); t.rotation.y = side < 0 ? PI / 2 : -PI / 2; }
        else { t.position.set((drink.pos != null && drink.pos < 50 ? -1 : 1) * (sw / 2 - 12), 0, sl / 2 - 1); t.rotation.y = PI; }
        g.add(t);`],
  [`(opts.noTrough || !drinks[0]) ? null : { type: drinks[0].type, id: drinks[0].id }, false));`,
   `(opts.noTrough || !drinks[0]) ? null : { type: drinks[0].type, id: drinks[0].id, slot: drinks[0].slot, pos: drinks[0].pos }, false));`],
  // ---- three common pens the list was missing ----
  [`  { id: 'custom', group: 'Custom',`,
   `  { id: 'wtf', group: 'Growing pigs', name: 'Wean-to-finish pen', w: 300, l: 550, inside: 'Weaning to market · two-sided wet-dry feeder', who: ['Weaners', 'Growers'], per: 25, row: Object.assign({}, ROWD, { pattern: 'mirror-pairs', n: 6 }),
    spec: grp({ floor: 'part', walls: 'bars', wallH: 90, feeders: [{ type: 'wetdry', slot: 'right', n: 1, pos: 40, shared: true }], drinkers: [{ type: 'bowl', slot: 'right', n: 1, pos: 75, shared: true }, { type: 'nipple', slot: 'back', n: 2, pos: null }] }) },
  { id: 'flatdeck', group: 'Growing pigs', name: 'Flat-deck nursery', w: 240, l: 240, inside: 'Raised · plastic slats · dry hopper', who: ['Weaners'], per: 25, row: Object.assign({}, ROWD, { pattern: 'mirror-pairs', n: 6 }),
    spec: grp({ floor: 'plastic', raise: 45, walls: 'solid', wallH: 60, feeders: [{ type: 'dry', slot: 'front', n: 1, pos: 50 }], drinkers: [{ type: 'nipple', slot: 'back', n: 2, pos: null }] }) },
  { id: 'straw', group: 'Group gestation', name: 'Straw yard', w: 600, l: 800, inside: 'Deep straw · trough · bowls', who: ['Sows'], per: 20, row: Object.assign({}, ROWD, { n: 3 }),
    spec: grp({ floor: 'solid', walls: 'solid', wallH: 110, feeders: [{ type: 'trough', slot: 'front', n: 1, pos: 50 }], drinkers: [{ type: 'bowl', slot: 'left', n: 2, pos: null }] }) },
  { id: 'custom', group: 'Custom',`]
]);
// ---- the Add pens list and what a new pen is used for ----
edit('flow.ui.js', [
  [`by(['gest', 'free', 'fstalls', 'gstalls', 'floorfed', 'esf'])`, `by(['gest', 'free', 'fstalls', 'gstalls', 'floorfed', 'esf', 'straw'])`],
  [`{ name: 'Nursery', items: by(['nursery']) }, { name: 'Finishing', items: by(['grow']) }`, `{ name: 'Nursery', items: by(['nursery', 'flatdeck']) }, { name: 'Finishing', items: by(['grow', 'wtf']) }`],
  [`'Growing pigs': pre.id === 'nursery' ? 'Nursery' : 'Finishing', 'Gilts, boars`, `'Growing pigs': pre.id === 'nursery' || pre.id === 'flatdeck' ? 'Nursery' : 'Finishing', 'Gilts, boars`]
]);
// ---- the editor ----
edit('flow.ed.js', [
  [`'Growing pigs': pre.id === 'nursery' ? 'Nursery' : 'Finishing',`, `'Growing pigs': pre.id === 'nursery' || pre.id === 'flatdeck' ? 'Nursery' : 'Finishing',`],
  [`const FL_SL = 210, FL_SW = 65;`, `const FL_SL = 210, FL_SW = 65;
// the kinds a feeder or a drinker comes in (what the 3D kit draws); a stall or a crate's head takes the trough kinds only
const FL_FEEDS = [['trough', 'Trough'], ['spaces', 'Trough with dividers'], ['dry', 'Dry hopper'], ['wetdry', 'Wet-dry feeder'], ['liquid', 'Liquid trough'], ['drop', 'Drop feeder']];
const FL_DRINKS = [['nipple', 'Nipple'], ['bowl', 'Bowl'], ['swing', 'Swinging nipple'], ['infeed', 'Water in the trough']];`],
  // a stall's drinker goes on the front or either side bar; its feeder stays the trough at the front
  [`    let wall = single ? 'front' : Object.keys(d).sort((a, b) => d[a] - d[b])[0];`,
   `    let wall = single ? (kind === 'drinker' ? ['front', 'left', 'right'].sort((a, b) => d[a] - d[b])[0] : 'front') : Object.keys(d).sort((a, b) => d[a] - d[b])[0];
    if (single && kind === 'drinker' && wall === 'front') return { at: 'front', pos: x < 0 ? 25 : 75 };`],
  [`      const walls = single ? ['front'] : ['left', 'right', 'back', 'front'], t = 0.16;`, `      const walls = single ? (kind === 'drinker' ? ['front', 'left', 'right'] : ['front']) : ['left', 'right', 'back', 'front'], t = 0.16;`],
  // the kinds, and two-sided, for the picked feeder or drinker
  [`    let side = '';`, `    let side = '';
    { const pk = ed.sel != null ? ed.parts[ed.sel] : null;
      if (pk && (pk.kind === 'feeder' || pk.kind === 'drinker') && !(ed.drag && ed.drag.on)) {
        const ks = this.flEdKinds(ed, pk), cur = (pk.opt && pk.opt.type) || this.flEdDefaults(ed, pk.kind).opt.type;
        const kc = ks.map((q) => { const on = q[0] === cur; return '<button type="button" data-fl="ed:kind:' + q[0] + '" aria-pressed="' + on + '" style="pointer-events:auto; height:44px; padding:0 14px; border-radius:22px; border:1.5px solid ' + (on ? green : line) + '; background:' + (on ? '#E4F0E8' : '#fff') + '; color:' + (on ? '#1F5D3E' : ink) + '; font:inherit; font-size:14px; font-weight:' + (on ? 600 : 500) + '; cursor:pointer">' + q[1] + '</button>'; }).join('');
        side += lab(pk.kind === 'feeder' ? 'Feeder' : 'Drinker') + '<div style="background:#fff; border-radius:14px; overflow:hidden"><div style="padding:10px; display:flex; flex-wrap:wrap; gap:8px">' + kc + '</div>';
        if (this.flEdCanShare(ed, pk)) { const on = !!(pk.opt && pk.opt.shared); side += '<div style="border-top:1px solid ' + line + '"></div>' + row('<span style="display:block">Two-sided</span><span style="display:block; font-size:12px; color:' + mut + '">Through the wall, for the next pen too</span>', btn('ed:share', on ? 'On' : 'Off', { bg: on ? '#E4F0E8' : tint, color: on ? '#1F5D3E' : ink, fw: 600, pad: '0 16px', aria: 'Two-sided' })); }
        side += '</div>';
      }
    }`],
  [`    if (v === 'use') { this.flEdUse(w); return; }`, `    if (v === 'use') { this.flEdUse(w); return; }
    if (v === 'kind' || v === 'share') {
      const i = ed.sel, p = ed.parts[i]; if (!p) return;
      const parts = ed.parts.map((q) => Object.assign({}, q)), q = parts[i], o = Object.assign({}, this.flEdDefaults(ed, p.kind).opt, p.opt || {});
      if (v === 'kind') { if (o.type === w) return; o.type = w; if (!this.flEdCanShare(ed, Object.assign({}, q, { opt: o }))) delete o.shared; } else o.shared = !o.shared;
      q.opt = o; this.flEdCommit(parts, ed.w, ed.l, i); return;
    }`],
  [`  flEdName(k) {`, `  // the kinds this pen can take for a feeder or drinker where it stands
  flEdKinds(ed, p) {
    const kind = this.flEdKind(ed), head = kind === 'stall' || (p.at === 'front' && ed.parts.some((q) => q.kind === 'crate' && !(q.opt && q.opt.twin)));
    if (p.kind === 'feeder') return head ? FL_FEEDS.filter((q) => q[0] === 'trough' || q[0] === 'liquid') : kind === 'farrow' ? FL_FEEDS.filter((q) => ['trough', 'dry', 'liquid'].indexOf(q[0]) >= 0) : FL_FEEDS;
    return head ? FL_DRINKS.filter((q) => q[0] !== 'swing') : FL_DRINKS.filter((q) => q[0] !== 'infeed');
  },
  // two-sided: a feeder or drinker in a side wall, which the pen beside it shares (not a stall, not one hung from above)
  flEdCanShare(ed, p) { const t = (p.opt && p.opt.type) || ''; return this.flEdKind(ed) !== 'stall' && (p.at === 'left' || p.at === 'right') && t !== 'swing' && t !== 'drop' && t !== 'infeed'; },
  flEdName(k) {`]
]);
console.log('ok');
