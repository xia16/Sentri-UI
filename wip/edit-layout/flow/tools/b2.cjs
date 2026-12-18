const P=require('./pp.cjs');const R=String.raw;
P('flow.ui.js',[
// flAct: clear held label, room size, wider
[R`    const [k, v, w] = a.split(':');
    if (k === 'back') { this.flBack(); return; }`, R`    const [k, v, w] = a.split(':');
    if (F.mv && F.mv.held) F.mv = null;
    if (F.msgUndo && k !== 'undo') { F.msg = ''; F.msgUndo = false; }
    if (k !== 'rsz' && F.rsz) { F.rsz = false; this.flBump(); }
    if (k === 'rsz') { if (v === 'open') { F.rsz = !F.rsz; this.flBump(); } else this.flRoomSize(v, +w); return; }
    if (k === 'wider') { const s = this.flSize(); this.flEnsureBase(); this.flop({ op: 'set_room_size', room: r.id, w: s.W + 400, l: s.L, clear: true }, 'Make the room wider'); this.flBump(); return; }
    if (k === 'back') { this.flBack(); return; }`],
[R`    if (k === 'fitroom') { this.flop({ op: 'fit_room', room: r.id }, 'Make the room longer'); return; }`, R`    if (k === 'fitroom') { const res = this.flop({ op: 'fit_room', room: r.id }, 'Make the room longer'); if (!res.problems.length) { F.sel = null; F.zoom = false; this.flBump(); this.reframe(500); } return; }`],
[R`  flowClick(e, d, hit, g) {
    const F = this.FL, now = performance.now();`, R`  flowClick(e, d, hit, g) {
    const F = this.FL, now = performance.now();
    if (F.mv && F.mv.held) F.mv = null;
    if (F.rsz) { F.rsz = false; this.flBump(); return true; }`],
// the home button, the size chip
[R`btn('back', ico(IC.back), { aria: 'Back', bg: tint }) + btn('home', ico(IC.farm), { aria: 'Farm', bg: tint }) + '<span style="margin-left:8px; font-size:17px; font-weight:600; letter-spacing:-.01em">' + esc(r.name) + '</span><span style="margin-left:8px; font-size:13px; color:' + mut + '">Edit layout</span><span style="flex:1"></span>' +`,
 R`btn('back', ico(IC.back), { aria: 'Back', bg: tint }) + btn('home', ico(IC.farm, 17) + 'Farm', { aria: 'Farm', bg: tint, pad: '0 12px' }) + '<span style="margin-left:8px; font-size:17px; font-weight:600; letter-spacing:-.01em">' + esc(r.name) + '</span>' + btn('rsz:open', ico(IC.size, 16) + sizeTxt, { aria: 'Room size', bg: F.rsz ? '#E4EBDD' : 'transparent', pad: '0 10px', color: mut }) + '<span style="flex:1"></span>' +`],
[R`farm: 'M6.5 5v14 M12 5v14 M17.5 5v14',`, R`farm: 'M3 11l9-7 9 7 M5 10v10h14V10 M10 20v-6h4v6', size: 'M4 9V4h5 M20 9V4h-5 M4 15v5h5 M20 15v5h-5',`],
[R`    const out = [], sv = [];
    const obst =`, R`    const out = [], sv = [];
    const szz = this.flSize(r, g), fm = (v) => String(+(v / 100).toFixed(1)), sizeTxt = fm(szz.W) + ' × ' + fm(szz.L) + ' m';
    const dockOn = !!(F.sel && !F.count && !F.drag);
    const inView = (x, y, w, h) => x - w / 2 >= 16 && x + w / 2 <= WB - 8 && y - h / 2 >= 84 && y + h / 2 <= this.H - 16 && !(x - w / 2 < 304 && y + h / 2 > 752) && !(dockOn && y + h / 2 > this.H - 172);
    const obst =`],
// size popover after the top bar card
[R`    // the tray
    const th = this.flTh || {};`, R`    if (F.rsz) { const row = (lab, ax, v) => '<div style="display:flex; align-items:center; min-height:52px; padding:0 4px 0 12px"><span style="width:70px; font-size:14px">' + lab + '</span>' + btn('rsz:' + ax + ':-1', ico(IC.minus), { aria: 'One metre less', bg: tint, keep: 1 }) + '<span style="min-width:62px; text-align:center; font-size:15px; font-weight:600">' + fm(v) + ' m</span>' + btn('rsz:' + ax + ':1', ico(IC.plus), { aria: 'One metre more', bg: tint, keep: 1 }) + '</div>'; out.push(card('left:150px; top:78px; width:290px; padding:6px 8px; z-index:7', row('Across', 'w', szz.W) + '<div style="border-top:1px solid ' + line + '"></div>' + row('Along', 'l', szz.L))); }
    // the tray
    const th = this.flTh || {};`],
// tray: picker mode
[R`const tile = (p) => { const tu = this.flThumbUrl(p); const nw = F.newType && p.id === F.newType; return '<div data-pre="' + p.id + '" style="pointer-events:auto;' + (nw ? ' background:#E4F0E8;' : '') + ' display:flex; align-items:center; gap:12px; padding:8px 10px; min-height:64px; box-sizing:border-box; cursor:grab; touch-action:none; user-select:none; border-top:1px solid ' + line + '">`,
 R`const pickM = !!F.np;
    const tile = (p) => { const tu = this.flThumbUrl(p); const nw = F.newType && p.id === F.newType; return '<div ' + (pickM ? 'role="button" data-fl="np:pick:' + p.id + '"' : 'data-pre="' + p.id + '"') + ' style="pointer-events:auto;' + (nw ? ' background:#E4F0E8;' : '') + ' display:flex; align-items:center; gap:12px; padding:8px 10px; min-height:64px; box-sizing:border-box; cursor:' + (pickM ? 'pointer' : 'grab') + '; touch-action:none; user-select:none; border-top:1px solid ' + line + '">`],
[R`const groups = this.flGroups().map(`, R`const groups = this.flGroups().filter((gp) => !pickM || gp.name !== 'Your pen types').map(`],
[R`      '<div style="padding:14px 14px 6px; display:flex; align-items:center; justify-content:space-between"><span style="font-size:17px; font-weight:600; letter-spacing:-.01em">Pen types</span>' + btn('addlane', ico(IC.plus, 17) + 'Add lane', { bg: F.add ? '#E4EBDD' : '#fff', pad: '0 14px', fw: 600 }) + '</div>' +
      (g.lanes.length && !hintLane ? '<div style="padding:0 14px 4px; font-size:13px; color:' + mut + '">Drag a pen type onto a lane</div>' : '') +`,
 R`      '<div style="padding:14px 14px 6px; display:flex; align-items:center; justify-content:space-between"><span style="font-size:17px; font-weight:600; letter-spacing:-.01em">' + (pickM ? 'New pen type' : 'Pen types') + '</span>' + (pickM ? btn('np:close', ico(IC.close, 18), { aria: 'Close' }) : btn('addlane', ico(IC.plus, 17) + 'Add lane', { bg: F.add ? '#E4EBDD' : '#fff', pad: '0 14px', fw: 600 })) + '</div>' +
      (pickM ? '<div style="padding:0 14px 4px; font-size:13px; color:' + mut + '">Start from the closest one</div>' : (g.lanes.length ? '<div style="padding:0 14px 4px; font-size:13px; color:' + mut + '">Drag a pen type onto a lane</div>' : '')) +`],
[R`      '<div style="padding:10px 12px 12px; border-top:1px solid ' + line + '">' + btn('np:open', ico(IC.plus, 17) + 'New pen type', { bg: '#fff', pad: '0 14px', h: 44 }) + '</div></div>');`,
 R`      (pickM ? '' : '<div style="padding:10px 12px 12px; border-top:1px solid ' + line + '">' + btn('np:open', ico(IC.plus, 17) + 'New pen type', { bg: '#fff', pad: '0 14px', h: 44 }) + '</div>') + '</div>');`],
[R`    if (F.np) { this.flEdBind(); out.push(this.flNpHtml(this.flEdHelp())); }
`, ``],
// close icon in IC
[R`check: 'M5 12.5l4.5 4.5L19 7.5',`, R`check: 'M5 12.5l4.5 4.5L19 7.5', close: 'M6 6l12 12 M18 6L6 18',`],
// the toast: its own size, centred
[R`    if (F.msg) out.push(card('left:' + Math.round((WB - 300) / 2) + 'px; bottom:' + (dock ? 158 : 24) + 'px; width:300px; padding:' + (F.msgUndo ? '6px 6px 6px 16px' : '10px 18px') + '; font-size:14px; font-weight:500; display:flex; align-items:center; justify-content:space-between; gap:10px; z-index:7' + (F.msgUndo ? '' : '; pointer-events:none'), '<span>' + esc(F.msg) + '</span>' + (F.msgUndo ? btn('undo', 'Undo', { pad: '0 14px', bg: tint, fw: 600 }) : '')));`,
 R`    if (F.msg) out.push('<div style="position:absolute; left:12px; right:376px; bottom:' + (dock ? 158 : 24) + 'px; display:flex; justify-content:center; pointer-events:none; z-index:7"><div style="pointer-events:' + (F.msgUndo ? 'auto' : 'none') + '; box-sizing:border-box; background:#fff; border-radius:16px; box-shadow:0 1px 2px rgba(17,21,17,.06), 0 10px 26px rgba(17,21,17,.14); padding:' + (F.msgUndo ? '6px 6px 6px 16px' : '10px 18px') + '; font-size:14px; font-weight:500; display:flex; align-items:center; gap:10px; white-space:nowrap"><span>' + esc(F.msg) + '</span>' + (F.msgUndo ? btn('undo', 'Undo', { pad: '0 14px', bg: tint, fw: 600 }) : '') + '</div></div>');`],
]);
