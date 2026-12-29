const fs = require('fs'), path = require('path'); const ui = path.join(process.argv[2], 'flow.ui.js'); let s = fs.readFileSync(ui, 'utf8');
const anchor = "  flNextName(r) {"; if (s.indexOf(anchor) < 0) throw new Error('anchor');
const m = `  // the panel for a picked run or lane: a header with Back, then its settings in white groups
  flSelPanel(r, g, lanesAll, h) {
    const F = this.FL, btn = h.btn, ico = h.ico, IC = h.IC, esc = h.esc, ink = h.ink, mut = h.mut, line = h.line, tint = h.tint;
    const L = lanesAll[F.sel.lane], ln = L && L.ln; if (!ln) return '';
    const head = (title, sub) => '<div style="padding:14px 14px 4px; display:flex; align-items:center; gap:12px">' + btn('selback', ico(IC.back), { aria: 'Back to pen types', bg: '#fff' }) + '<span style="min-width:0"><span style="display:block; font-size:17px; font-weight:600; letter-spacing:-.01em; line-height:22px">' + title + '</span>' + (sub ? '<span style="display:block; font-size:13px; color:' + mut + '; line-height:18px">' + sub + '</span>' : '') + '</span></div>';
    const lab = (t) => '<div style="margin:14px 0 6px 4px; font-size:12px; color:' + mut + '">' + t + '</div>';
    const grp = (rows) => '<div style="background:#fff; border-radius:14px; overflow:hidden">' + rows.join('<div style="border-top:1px solid ' + line + '; margin-left:14px"></div>') + '</div>';
    const row = (left, right) => '<div style="display:flex; align-items:center; justify-content:space-between; min-height:56px; padding:0 6px 0 14px; gap:8px"><span style="font-size:14px">' + left + '</span>' + right + '</div>';
    const act = (a, icon, text, o) => btn(a, '<span style="display:flex; color:' + ((o && o.color) || mut) + '">' + ico(icon, 18) + '</span><span style="flex:1; text-align:left">' + text + '</span>' + (o && o.chev ? '<span style="display:flex; color:' + mut + '">' + ico('M9 5l7 7-7 7', 16) + '</span>' : ''), { w: 328, h: 56, pad: '0 14px', just: 'flex-start', color: (o && o.color) || ink });
    const body = (inner) => '<div data-scroll="1" style="flex:1; overflow:auto; padding:0 12px 12px">' + inner + '</div>';
    const field = (k, aria, val, w) => '<input data-fl-in="' + k + '" inputmode="' + (k === 'name' ? 'text' : 'numeric') + '" aria-label="' + aria + '"' + (k === 'name' ? ' maxlength="3"' : '') + ' value="' + esc(val) + '" style="width:' + w + 'px; height:44px; box-sizing:border-box; border:1.5px solid ' + line + '; border-radius:12px; text-align:center; font:inherit; font-size:16px; font-weight:600; pointer-events:auto; background:#fff; color:' + ink + (k === 'name' ? '; text-transform:uppercase' : '') + '">';
    if (F.sel.run != null) {
      const ru = L.runs[F.sel.run]; if (!ru) return '';
      const first = this.flCodeAt(r, ln, F.sel.lane, F.sel.run, 0), last = this.flCodeAt(r, ln, F.sel.lane, F.sel.run, ru.n - 1);
      const pc = F.sel.jr != null && ru.n > 1 ? this.flCodeAt(r, ln, F.sel.lane, F.sel.run, Math.min(ru.n - 1, F.sel.jr)) : '';
      const span = ru.n > 1 ? esc(first) + '–' + esc(last) : esc(first);
      const side = this.flHasSide(ru.type), pat = ru.pattern || ln.pattern || 'same';
      const step = '<span style="display:inline-flex; align-items:center; gap:4px">' + btn('nminus', ico(IC.minus), { aria: 'One fewer', bg: tint, keep: 1 }) + field('rn', 'How many pens', F.rnTxt != null ? F.rnTxt : ru.n, 60) + btn('nplus', ico(IC.plus), { aria: 'One more', bg: tint, keep: 1 }) + '</span>';
      const seg = side && ru.n > 1 ? lab('Arrangement') + '<div style="display:flex; gap:2px; padding:3px; border-radius:14px; background:#E6E9DF">' + [['same', 'Same each time'], ['mirror-pairs', 'Mirrored pairs']].map((x) => '<button type="button" data-fl="pat:' + x[0] + '" style="pointer-events:auto; flex:1; height:44px; padding:0 8px; border:0; border-radius:11px; background:' + (pat === x[0] ? '#fff' : 'transparent') + '; box-shadow:' + (pat === x[0] ? '0 1px 2px rgba(17,21,17,.14)' : 'none') + '; font:inherit; font-size:14px; font-weight:' + (pat === x[0] ? 600 : 500) + '; color:' + ink + '; cursor:pointer; white-space:nowrap">' + x[1] + '</button>').join('') + '</div>' : '';
      return head(esc(this.flTypeName(ru.type)), pc ? esc(pc) + ' · in ' + span : span) + body(lab('Pens') + grp([row('How many', step)]) + seg + '<div style="height:14px"></div>' + grp([act('ed:edit', IC.pen, pc ? 'Edit pen ' + esc(pc) : 'Edit pen', { chev: 1 }), act('delrun', IC.trash, ru.n === 1 ? 'Delete this pen' : 'Delete these ' + ru.n + ' pens', { color: '#B3382C' })]));
    }
    const n = L.runs.reduce((a, q) => a + q.n, 0);
    const turn = L.runs.length && this.flHasHead(L.runs[0].type) ? act('turn', IC.turn, 'Turn the lane around') : '';
    return head('Lane ' + esc(ln.name), n ? n + (n === 1 ? ' pen' : ' pens') : 'No pens yet') + body('<div style="height:10px"></div>' + grp([row('Letter', field('name', 'Lane letter', F.ren && F.nameV != null ? F.nameV : ln.name, 76))]) + '<div style="height:14px"></div>' + grp([turn, act('dellane', IC.trash, 'Delete lane ' + esc(ln.name), { color: '#B3382C' })].filter(Boolean)));
  },
`;
s = s.replace(anchor, m + anchor); fs.writeFileSync(ui, s); console.log('panel added');
