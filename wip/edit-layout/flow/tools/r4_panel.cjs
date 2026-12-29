const fs = require('fs'), f = process.argv[2] + '/flow.ui.js';
let s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => { if (s.indexOf(a) < 0) throw new Error('missing: ' + a.slice(0, 90)); s = s.replace(a, b); };
// the panel: room level (the lanes), lane level (its groups in order), Add pens (the pen types); the old tray stays only for New pen type
rep(`    const selP = (F.sel && !F.count && !F.drag) ? this.flSelPanel(r, g, lanesAll, { btn: btn, ico: ico, IC: IC, esc: esc, ink: ink, mut: mut, line: line, tint: tint }) : '';`,
`    const selP = pickM ? '' : this.flPanel(r, g, lanesAll, { btn: btn, ico: ico, IC: IC, esc: esc, ink: ink, mut: mut, line: line, tint: tint });`);
rep(`'<div style="font-size:15px; font-weight:600">An empty room</div><div style="font-size:13px; color:' + mut + '; margin-top:4px">Add a lane, then drag a pen type onto it</div>'`,
`'<div style="font-size:15px; font-weight:600">An empty room</div><div style="font-size:13px; color:' + mut + '; margin-top:4px">Add a lane, then add pens to it</div>'`);
// the open group: a dark outline on the floor; the lane being moved says so
rep(`    if (F.sel && F.sel.run != null && F.sel.jr != null && !F.count && !F.drag && !F.ed) { const L = lanesAll[F.sel.lane], ru = L && L.runs[F.sel.run]; if (ru && ru.n > 1) { const j = Math.min(ru.n - 1, F.sel.jr), v0 = ru.v0 + j * ru.w; sv.push('<polygon points="' + pts(this.flPoly(rm, L.u0, L.u1, v0, v0 + ru.w)) + '" fill="none" stroke="#1F5D3E" stroke-width="3" stroke-linejoin="round"/>'); } }`,
`    if (F.sel && F.sel.run != null && !F.drag && !F.ed) { const L = lanesAll[F.sel.lane], ru = L && L.runs[F.sel.run]; if (ru) sv.push('<polygon points="' + pts(this.flPoly(rm, L.u0 - 12, L.u1 + 12, ru.v0 - 12, ru.v1 + 12)) + '" fill="none" stroke="#1F5D3E" stroke-width="3" stroke-linejoin="round"/>'); }
    if (F.moveOn && F.sel && !F.drag) { const L = lanesAll[F.sel.lane]; if (L) { const v1 = Math.max(L.end, L.s + 300); sv.push('<polygon points="' + pts(this.flPoly(rm, L.u0 - 18, L.u1 + 18, L.s - 18, v1 + 18)) + '" fill="rgba(46,125,87,.08)" stroke="#2E7D57" stroke-width="2.5" stroke-dasharray="8 6" stroke-linejoin="round"/>'); out.push(card('left:' + Math.round((WB - 300) / 2) + 'px; bottom:24px; padding:10px 16px; font-size:14px; font-weight:500; pointer-events:none; white-space:nowrap', 'Drag the letter ' + esc(L.ln.name) + ' to move the lane')); } }`);
const a = s.indexOf('  // the panel for a picked run or lane'), b = s.indexOf('  flNextName(r) {');
if (a < 0 || b < 0) throw new Error('panel markers');
s = s.slice(0, a) + `  // the panel, one level at a time: the room (its lanes), a lane (its pens, group by group, in order), Add pens (the pen types)
  flPanel(r, g, lanesAll, h) {
    const F = this.FL, btn = h.btn, ico = h.ico, IC = h.IC, esc = h.esc, ink = h.ink, mut = h.mut, line = h.line, tint = h.tint;
    const dv = this.Dv().room[r.id], pens = ((dv && dv.pens) || []).filter((q) => q.lane != null);
    const of = (lane, run) => pens.filter((q) => q.lane === lane && (run == null || q.run === run));
    const span = (ps) => !ps.length ? '' : ps.length === 1 ? esc(ps[0].code) : esc(ps[0].code) + '–' + esc(ps[ps.length - 1].code);
    const head = (title, sub, back, right) => '<div style="padding:14px 14px 6px; display:flex; align-items:center; gap:12px">' + (back ? btn(back, ico(IC.back), { aria: 'Back', bg: '#fff' }) : '') + '<span style="min-width:0; flex:1"><span style="display:block; font-size:17px; font-weight:600; letter-spacing:-.01em; line-height:22px">' + title + '</span>' + (sub ? '<span style="display:block; font-size:13px; color:' + mut + '; line-height:18px">' + sub + '</span>' : '') + '</span>' + (right || '') + '</div>';
    const lab = (t) => '<div style="margin:14px 0 6px 4px; font-size:12px; color:' + mut + '">' + t + '</div>';
    const grp = (rows, st) => '<div style="background:#fff; border-radius:14px; overflow:hidden;' + (st || '') + '">' + rows.join('<div style="border-top:1px solid ' + line + '; margin-left:14px"></div>') + '</div>';
    const row = (left, right) => '<div style="display:flex; align-items:center; justify-content:space-between; min-height:56px; padding:0 6px 0 14px; gap:8px"><span style="font-size:14px">' + left + '</span>' + right + '</div>';
    const act = (a, icon, text, o) => btn(a, '<span style="display:flex; color:' + ((o && o.color) || mut) + '">' + ico(icon, 18) + '</span><span style="flex:1; text-align:left">' + text + '</span>' + (o && o.chev ? '<span style="display:flex; color:' + mut + '">' + ico('M9 5l7 7-7 7', 16) + '</span>' : ''), { w: (o && o.w) || 328, h: 56, pad: '0 14px', just: 'flex-start', color: (o && o.color) || ink });
    const body = (inner) => '<div data-scroll="1" style="flex:1; overflow:auto; padding:0 12px 12px">' + inner + '</div>';
    const foot = (inner) => '<div style="padding:10px 12px 12px; border-top:1px solid ' + line + '">' + inner + '</div>';
    const field = (k, aria, val, w) => '<input data-fl-in="' + k + '" inputmode="' + (k === 'name' ? 'text' : 'numeric') + '" aria-label="' + aria + '"' + (k === 'name' ? ' maxlength="3"' : '') + ' value="' + esc(val) + '" style="width:' + w + 'px; height:44px; box-sizing:border-box; border:1.5px solid ' + line + '; border-radius:12px; text-align:center; font:inherit; font-size:16px; font-weight:600; pointer-events:auto; background:#fff; color:' + ink + (k === 'name' ? '; text-transform:uppercase' : '') + '">';
    const thumbOf = (tid) => { const t = this.M().types.find((x) => x.id === tid), th = this.flTh || {}; if (t && t.parts) return this.flTypeThumb(t); return th[tid] || (t && t.base ? th[t.base] : null) || null; };
    const pic = (u, w, hh) => '<span style="width:' + w + 'px; height:' + hh + 'px; border-radius:8px; background:#EEF0E6 center/cover no-repeat' + (u ? ' url(' + u + ')' : '') + '; flex-shrink:0"></span>';
    // ----- Add pens: the pen types; tap one (or drag it onto the lane) -----
    if (F.pick && F.sel) {
      const ln = g.lanes[F.pick.lane]; if (!ln) { F.pick = null; return ''; }
      const at = F.pick.at; let where = 'At the end of lane ' + esc(ln.name);
      if (!of(F.pick.lane).length) where = 'Lane ' + esc(ln.name);
      else if (at != null) { const x = of(F.pick.lane, at - 1), y = of(F.pick.lane, at); if (x.length && y.length) where = 'Between ' + esc(x[x.length - 1].code) + ' and ' + esc(y[0].code); }
      const tile = (p) => { const nw = F.newType && p.id === F.newType; return '<div role="button" data-fl="pickt:' + p.id + '" data-pre="' + p.id + '" style="pointer-events:auto;' + (nw ? ' background:#E4F0E8;' : '') + ' display:flex; align-items:center; gap:12px; padding:8px 10px; min-height:64px; box-sizing:border-box; cursor:pointer; touch-action:none; user-select:none">' + pic(this.flThumbUrl(p), 56, 44) + '<span style="min-width:0"><span style="display:block; font-size:14px; font-weight:500; line-height:18px">' + esc(p.name) + '</span><span style="display:block; font-size:12px; color:' + (nw ? '#1F5D3E' : mut) + '; line-height:16px">' + (nw ? 'Just made' : (p.w / 100).toFixed(2).replace(/\\.?0+$/, '') + ' × ' + (p.l / 100).toFixed(2).replace(/\\.?0+$/, '') + ' m') + '</span></span></div>'; };
      const list = this.flGroups().map((gp) => lab(esc(gp.name)) + grp(gp.items.map(tile))).join('');
      return head('Add pens', where, 'pick:close') + body(list) + foot(btn('np:open', ico(IC.plus, 17) + 'New pen type', { bg: '#fff', pad: '0 14px', h: 44 }));
    }
    // ----- a lane: its groups in order, each with how many; add pens between them or at the end -----
    if (F.sel) {
      const i = F.sel.lane, L = lanesAll[i], ln = L && L.ln; if (!ln) return '';
      const all = of(i), n = all.length;
      const cards = L.runs.map((ru, k) => {
        const ps = of(i, k), open = F.sel.run === k, side = this.flHasSide(ru.type), pat = ru.pattern || ln.pattern || 'same';
        const fresh = F.fresh && F.fresh.lane === i && F.fresh.run === k && F.fresh.max > ru.n;
        const top = '<button type="button" data-fl="grp:' + k + '" aria-expanded="' + open + '" style="pointer-events:auto; display:flex; align-items:center; gap:12px; width:100%; min-height:60px; padding:8px 10px 8px 10px; border:0; background:transparent; font:inherit; color:' + ink + '; text-align:left; cursor:pointer">' + pic(thumbOf(ru.type), 48, 36) + '<span style="flex:1; min-width:0"><span style="display:block; font-size:14px; font-weight:500; line-height:18px">' + esc(this.flTypeName(ru.type)) + '</span><span style="display:block; font-size:12px; color:' + mut + '; line-height:16px">' + span(ps) + '</span></span><span style="display:flex; color:' + mut + '; transform:rotate(' + (open ? 90 : 0) + 'deg)">' + ico('M9 5l7 7-7 7', 16) + '</span></button>';
        const step = '<span style="display:inline-flex; align-items:center; gap:4px">' + btn('nminus:' + k, ico(IC.minus), { aria: 'One fewer', bg: tint, keep: 1 }) + field('rn:' + k, 'How many pens', F.rnTxt != null && F.rnRun === k ? F.rnTxt : ru.n, 60) + btn('nplus:' + k, ico(IC.plus), { aria: 'One more', bg: tint, keep: 1 }) + '</span>';
        const rows = [top, row('How many' + (fresh ? '<span style="display:block; font-size:12px; color:' + mut + '">Up to ' + F.fresh.max + ' fit</span>' : ''), step)];
        if (open) {
          if (side && ru.n > 1) rows.push('<div style="padding:8px 8px"><div style="display:flex; gap:2px; padding:3px; border-radius:14px; background:#E6E9DF">' + [['same', 'Same each time'], ['mirror-pairs', 'Mirrored pairs']].map((x) => '<button type="button" data-fl="pat:' + x[0] + ':' + k + '" style="pointer-events:auto; flex:1; height:44px; padding:0 8px; border:0; border-radius:11px; background:' + (pat === x[0] ? '#fff' : 'transparent') + '; box-shadow:' + (pat === x[0] ? '0 1px 2px rgba(17,21,17,.14)' : 'none') + '; font:inherit; font-size:14px; font-weight:' + (pat === x[0] ? 600 : 500) + '; color:' + ink + '; cursor:pointer; white-space:nowrap">' + x[1] + '</button>').join('') + '</div></div>');
          rows.push(act('ed:edit:' + k, IC.pen, ru.n === 1 ? 'Change this pen' : 'Change these ' + ru.n + ' pens', { chev: 1 }));
          rows.push(act('delrun:' + k, IC.trash, ru.n === 1 ? 'Delete this pen' : 'Delete these ' + ru.n + ' pens', { color: '#B3382C' }));
        }
        return grp(rows, open ? ' box-shadow:0 0 0 2px #1F5D3E;' : '');
      });
      const ins = (k) => '<button type="button" data-fl="pick:open:' + k + '" aria-label="Add pens between these" style="pointer-events:auto; display:flex; align-items:center; justify-content:center; gap:6px; width:100%; height:44px; border:0; background:transparent; font:inherit; font-size:13px; font-weight:500; color:#2E7D57; cursor:pointer"><span style="flex:1; height:0; border-top:1.5px dashed #BFCDB8; margin:0 8px"></span>' + ico(IC.plus, 16) + 'Add pens here<span style="flex:1; height:0; border-top:1.5px dashed #BFCDB8; margin:0 8px"></span></button>';
      const listH = cards.map((c, k) => (k ? ins(k) : '') + c).join('');
      const turn = L.runs.length && this.flHasHead(L.runs[0].type) ? act('turn', IC.turn, 'Turn the lane around') : '';
      const many = g.lanes.filter((x) => !x.inline).length > 1 && !ln.inline;
      const move = many ? act('move', IC.gripH, F.moveOn ? 'Done moving' : 'Move the lane', { color: F.moveOn ? '#2E7D57' : null }) : '';
      return head('Lane ' + esc(ln.name), n ? n + (n === 1 ? ' pen' : ' pens') + ' · ' + span(all) : 'No pens yet', 'selback') +
        body((L.runs.length ? lab('Pens, in order') + listH + '<div style="height:10px"></div>' : '<div style="height:6px"></div>') + btn('pick:open', ico(IC.plus, 17) + (L.runs.length ? 'Add pens at the end' : 'Add pens'), { w: 328, h: 52, bg: L.runs.length ? '#fff' : ink, color: L.runs.length ? ink : '#fff', fw: 600 }) +
          lab('Lane') + grp([row('Letter', field('name', 'Lane letter', F.ren && F.nameV != null ? F.nameV : ln.name, 76)), move, turn, act('dellane', IC.trash, 'Delete lane ' + esc(ln.name), { color: '#B3382C' })].filter(Boolean)));
    }
    // ----- the room: its lanes -----
    const rows = g.lanes.map((ln, i) => {
      const L = lanesAll[i], ps = of(i);
      const kinds = L.runs.map((ru) => esc(this.flTypeName(ru.type)) + ' × ' + ru.n);
      const title = kinds.length ? (kinds.length > 2 ? kinds.slice(0, 2).join(', ') + ' and ' + (kinds.length - 2) + ' more' : kinds.join(', ')) : 'No pens yet';
      return '<button type="button" data-fl="lane:' + i + '" style="pointer-events:auto; display:flex; align-items:center; gap:12px; width:100%; min-height:60px; padding:8px 8px 8px 12px; border:0; background:transparent; font:inherit; color:' + ink + '; text-align:left; cursor:pointer"><span style="flex-shrink:0; width:32px; height:32px; box-sizing:border-box; border-radius:16px; border:1.5px solid ' + ink + '; display:flex; align-items:center; justify-content:center; font-size:14px; font-weight:600">' + esc(ln.name) + '</span><span style="flex:1; min-width:0"><span style="display:block; font-size:14px; font-weight:500; line-height:18px">' + title + '</span>' + (ps.length ? '<span style="display:block; font-size:12px; color:' + mut + '; line-height:16px">' + span(ps) + '</span>' : '') + '</span><span style="display:flex; color:' + mut + '">' + ico('M9 5l7 7-7 7', 16) + '</span></button>';
    });
    const nl = g.lanes.length;
    return head('Lanes', nl ? nl + (nl === 1 ? ' lane · ' : ' lanes · ') + pens.length + (pens.length === 1 ? ' pen' : ' pens') : '', null, btn('addlane', ico(IC.plus, 17) + 'Add lane', { bg: F.add ? '#E4EBDD' : '#fff', pad: '0 14px', fw: 600 })) +
      body((F.add ? '<div style="padding:2px 4px 8px; font-size:13px; color:' + mut + '">Pick a spot in the room</div>' : '<div style="height:6px"></div>') + (rows.length ? grp(rows) : '<div style="padding:8px 4px; font-size:13px; color:' + mut + '">No lanes yet</div>'));
  },
` + s.slice(b);
fs.writeFileSync(f, s);
console.log('ok');
