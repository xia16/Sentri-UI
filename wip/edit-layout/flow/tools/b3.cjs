const P=require('./pp.cjs');const R=String.raw;
P('flow.ui.js',[
// spots: lanes are taken space
[R`      const acc = [], dots = [];
      let maxEnd = 0;`, R`      const acc = [], dots = [];
      let maxEnd = 0;
      g.lanes.forEach((ln, i) => { const L = lanesAll[i], lim = this.flLimit(g, i); acc.push([L.u0, L.u1, L.s, ln.empty ? lim : (L.cont ? Math.max(L.cont.v0 + 300, Math.min(lim, L.cont.v0 + 300)) : L.end)]); });`],
[R`        const L = lanesAll[i]; maxEnd = Math.max(maxEnd, L.cont ? L.cont.v0 : L.end);
        if (ln.inline) return;`, R`        const L = lanesAll[i]; maxEnd = Math.max(maxEnd, L.cont ? L.cont.v0 + 300 : (ln.empty ? this.flLimit(g, i) : L.end));
        if (ln.inline) return;`],
[R`      if (acc.length > 1 && !F.choice) out.push(card('left:' + Math.round((WB - 190) / 2) + 'px; bottom:24px; padding:10px 16px; font-size:14px; font-weight:500; pointer-events:none', 'Pick a spot'));`,
 R`      if (acc.length > g.lanes.length + 1 && !F.choice) out.push(card('left:' + Math.round((WB - 190) / 2) + 'px; bottom:24px; padding:10px 16px; font-size:14px; font-weight:500; pointer-events:none', 'Pick a spot'));
      if (acc.length === g.lanes.length && !F.choice) out.push('<div style="position:absolute; left:12px; right:376px; bottom:24px; display:flex; justify-content:center; pointer-events:none"><div style="pointer-events:auto; background:#fff; border-radius:16px; box-shadow:0 1px 2px rgba(17,21,17,.06), 0 10px 26px rgba(17,21,17,.14); padding:6px 6px 6px 16px; display:flex; align-items:center; gap:12px; white-space:nowrap"><span style="font-size:14px; font-weight:600">No room for another lane</span>' + btn('wider', 'Make the room wider', { bg: ink, color: '#fff', fw: 600, pad: '0 16px' }) + '</div></div>');`],
// pills
[R`    const pill = (i, k, cont, cm, live, p) => '<div data-gap="1"`, R`    const sc0 = this.flScale(rm, 300, g.v0 + 300), horiz = Math.abs(sc0.vx) > Math.abs(sc0.vy);
    const pill = (i, k, cont, cm, live, p) => !inView(p.x, p.y, 92, 44) || (F.gapEdit && F.gapEdit.lane === i && (cont ? F.gapEdit.cont : (!F.gapEdit.cont && F.gapEdit.run === k))) ? '' : '<div data-gap="1"`],
[R`font-size:13px; font-weight:600; cursor:ns-resize; pointer-events:auto; touch-action:none; ' + (live ? 'outline:2px solid #2E7D57;' : '') + '"><span style="color:' + mut + '; display:flex">' + ico(IC.grip, 15) + '</span>' + cm + ' cm</div>';`,
 R`font-size:13px; font-weight:600; cursor:' + (horiz ? 'ew-resize' : 'ns-resize') + '; pointer-events:auto; touch-action:none; ' + (live ? 'outline:2px solid #2E7D57;' : '') + '"><span style="color:' + mut + '; display:flex">' + ico(horiz ? IC.gripH : IC.grip, 15) + '</span>' + cm + ' cm</div>';`],
[R`grip: 'M8 9l4-4 4 4 M8 15l4 4 4-4' };`, R`grip: 'M8 9l4-4 4 4 M8 15l4 4 4-4', gripH: 'M9 8l-4 4 4 4 M15 8l4 4-4 4' };`],
[R`this.flScr(rm, L.u1 + 40, ru.v0 - (ru.gap || 0) / 2)));`, R`this.flScr(rm, L.u1 + 90, ru.v0 - (ru.gap || 0) / 2)));`],
[R`this.flScr(rm, L.u1 + 40, L.end + L.cont.gap / 2)));`, R`this.flScr(rm, L.u1 + 90, L.end + L.cont.gap / 2)));`],
// run toolbar: the pen you clicked
[R`            const pat = ru.pattern || ln.pattern || 'same';`, R`            const pat = ru.pattern || ln.pattern || 'same', pc = F.sel.jr != null && ru.n > 1 ? this.flCodeAt(r, ln, F.sel.lane, F.sel.run, F.sel.jr) : '';`],
[R`(ru.n > 1 ? '<span style="display:block; font-size:12px; color:' + mut + '">' + esc(first) + '–' + esc(last) + '</span>' : '')`, R`'<span style="display:block; font-size:12px; color:' + mut + '">' + (ru.n > 1 ? (pc ? esc(pc) + ' · in ' : '') + esc(first) + '–' + esc(last) : esc(first)) + '</span>'`],
[R`const seg = side ? '<span`, R`const seg = side && ru.n > 1 ? '<span`],
// outline of the clicked pen, under the toolbar
[R`    // the room is too short: only a hand-sized room says so`, R`    if (F.sel && F.sel.run != null && F.sel.jr != null && !F.count && !F.drag && !F.ed) { const L = lanesAll[F.sel.lane], ru = L && L.runs[F.sel.run]; if (ru && ru.n > 1) { const j = Math.min(ru.n - 1, F.sel.jr), v0 = ru.v0 + j * ru.w; sv.push('<polygon points="' + pts(this.flPoly(rm, L.u0, L.u1, v0, v0 + ru.w)) + '" fill="none" stroke="#1F5D3E" stroke-width="3" stroke-linejoin="round"/>'); } }
    // the room is too short: only a hand-sized room says so`],
// room-too-short text: say what to do
// setup: held label
[R`if (at === 'move') F.mv = { lane: 1, left: 120, leftName: 'A', right: 120, rightName: 'C' };`, R`if (at === 'move') F.mv = { lane: 1, left: 120, leftName: 'A', right: 120, rightName: 'C', held: true };`],
[R`    this.base = this.snapshot(); this.histReset();
    d.vm = 'edit'; d.view = 'room'; d.roomId = 'g2';`, R`    this.flEnsureBase('g2');
    this.base = this.snapshot(); this.histReset();
    d.vm = 'edit'; d.view = 'room'; d.roomId = 'g2';`],
// deleted: the lane is really gone
[R`    if (at === 'deleted') { F.msg = 'Lane B removed · 8 pens'; F.msgUndo = true; }`, R`    if (at === 'deleted') { this.flEnsureBase('g2'); this.say('Delete lane B', 'h'); this.flRaw({ op: 'remove_lane', room: 'g2', lane: 1 }); this.sync(['g2']); F.msg = 'Lane B removed · 8 pens'; F.msgUndo = true; }`],
[R`    if (at === 'inline' || at === 'choice') F.choice = { lane: 3, name: 'D' };`, R`    if (at === 'choice') F.choice = { lane: 3, name: 'D' };
    if (at === 'inline') { this.flEnsureBase('g2'); this.say('Add a lane in line after lane D', 'h'); const res = this.flRaw({ op: 'place_lane', room: 'g2', inline: 'D' }); this.sync(['g2']); F.noteLane = res.info && res.info.lane; }`],
]);
