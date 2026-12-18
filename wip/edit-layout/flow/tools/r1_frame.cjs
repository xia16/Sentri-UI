// Round 1 of the owner's iteration (18 Dec): one frame - top bar full width, panel under it, settings in the panel, no cm on drags
const fs = require('fs'), path = require('path'); const dir = process.argv[2];
const rep = (file, a, b, n) => { const p = path.join(dir, file); let s = fs.readFileSync(p, 'utf8'); const c = s.split(a).length - 1; if (c !== (n || 1)) throw new Error(file + ': expected ' + (n || 1) + ' of ' + JSON.stringify(a.slice(0, 80)) + ', found ' + c); s = s.split(a).join(b); fs.writeFileSync(p, s); };
// 1. the frame
rep('flow.ui.js', "card('left:12px; right:376px; top:12px; height:60px;", "card('left:12px; right:12px; top:12px; height:60px;");
rep('flow.ed.js', "card('left:12px; right:376px; top:12px; height:60px;", "card('left:12px; right:12px; top:12px; height:60px;");
rep('flow.ed.js', "'<div style=\"position:absolute; right:12px; top:12px; bottom:12px; width:352px;", "'<div style=\"position:absolute; right:12px; top:84px; bottom:12px; width:352px;");
// camera on a run: no toolbar at the bottom any more
rep('flow.ui.js', "{ l: 28, t: 96, b: 160, r: 384 }", "{ l: 28, t: 96, b: 96, r: 384 }");
// 2. no dock at the bottom: handles may sit low again; the message sits at the bottom
rep('flow.ui.js', "const dockOn = !!(F.sel && !F.count && !F.drag);", "const dockOn = false;");
rep('flow.ui.js', "bottom:' + (dock ? 158 : 24) + 'px;", "bottom:24px;");
// 3. the panel: a selected lane or run puts its settings in the panel instead of the pen types
const ui = path.join(dir, 'flow.ui.js'); let s = fs.readFileSync(ui, 'utf8');
const trayA = "    out.push('<div data-rsv=\"1\" style=\"position:absolute; right:12px; top:12px; bottom:12px; width:352px;";
const i0 = s.indexOf(trayA); if (i0 < 0) throw new Error('tray start');
const trayEnd = "'New pen type', { bg: '#fff', pad: '0 14px', h: 44 }) + '</div>') + '</div>');\n";
const i1 = s.indexOf(trayEnd, i0); if (i1 < 0) throw new Error('tray end');
const trayOld = s.slice(i0, i1 + trayEnd.length);
const trayNew = trayOld.replace("right:12px; top:12px; bottom:12px;", "right:12px; top:84px; bottom:12px;");
const selPanel = `    // a picked lane or run: its settings take the panel (Back, Esc or the floor give the pen types back)
    const selP = (F.sel && !F.count && !F.drag) ? this.flSelPanel(r, g, lanesAll, { btn: btn, ico: ico, IC: IC, esc: esc, ink: ink, mut: mut, line: line, tint: tint }) : '';
    if (selP) out.push('<div data-rsv="1" style="position:absolute; right:12px; top:84px; bottom:12px; width:352px; pointer-events:auto; box-sizing:border-box; background:' + tint + '; border-radius:18px; box-shadow:0 1px 2px rgba(17,21,17,.06), 0 10px 26px rgba(17,21,17,.14); display:flex; flex-direction:column; overflow:hidden">' + selP + '</div>');
    else
`;
s = s.slice(0, i0) + selPanel + trayNew.replace(/^    out\.push/, '    out.push') + s.slice(i1 + trayEnd.length);
// remove the bottom toolbars (the lane's and the run's)
const dA = "    // the toolbar of the picked lane or run\n    let dock = false;\n", dB = "    if (F.sel && F.sel.run != null && F.sel.jr != null && !F.count";
const j0 = s.indexOf(dA), j1 = s.indexOf(dB); if (j0 < 0 || j1 < 0 || j1 < j0) throw new Error('dock block');
s = s.slice(0, j0) + s.slice(j1);
// 4. a gap is dragged by eye: the handle is a round grip, no number; a click does nothing
const pA = "    const pill = (i, k, cont, cm, live, p) => !inView(p.x, p.y, 92, 44)";
const p0 = s.indexOf(pA), p1 = s.indexOf('\n', p0); if (p0 < 0) throw new Error('pill');
s = s.slice(0, p0) + "    const pill = (i, k, cont, cm, live, p) => !inView(p.x, p.y, 44, 44) ? '' : '<div data-gap=\"1\" data-rsv=\"1\" data-lane=\"' + i + '\"' + (cont ? ' data-cont=\"1\"' : ' data-run=\"' + k + '\"') + ' aria-label=\"Walkway. Drag to make it wider or narrower\" style=\"position:absolute; left:' + Math.round(p.x - 22) + 'px; top:' + Math.round(p.y - 22) + 'px; width:44px; height:44px; box-sizing:border-box; display:flex; align-items:center; justify-content:center; border-radius:22px; background:#fff; box-shadow:0 2px 10px rgba(17,21,17,.22); color:' + (live ? '#2E7D57' : mut) + '; cursor:' + (horiz ? 'ew-resize' : 'ns-resize') + '; pointer-events:auto; touch-action:none; ' + (live ? 'outline:2px solid #2E7D57;' : '') + '\">' + ico(horiz ? IC.gripH : IC.grip, 18) + '</div>';" + s.slice(p1);
const gA = "    // a gap typed in: a small field with − and +\n", gB = "    // a lane being moved:";
const g0 = s.indexOf(gA), g1 = s.indexOf(gB); if (g0 < 0 || g1 < 0) throw new Error('gapedit block');
s = s.slice(0, g0) + s.slice(g1);
// 5. a lane being moved: no distances, the lanes themselves show the walkway
const mA = "    // a lane being moved:", mB = "    // a new lane, waiting for pens:";
const m0 = s.indexOf(mA), m1 = s.indexOf(mB); if (m0 < 0 || m1 < 0) throw new Error('move block');
s = s.slice(0, m0) + s.slice(m1);
// a click on the gap handle without dragging: nothing to type any more
const cA = "      if (!moved) { F.gap = null; F.gapEdit = { lane: lane, run: run, cont: cont, cm: gap0, txt: String(gap0) }; F.focusReq = 'gapcm'; this.flBump(); return; }";
if (s.indexOf(cA) < 0) throw new Error('gap click'); s = s.replace(cA, "      if (!moved) { F.gap = null; this.flBump(); return; }");
// the gapedit start is now the plain gap start
const sA = "    if (at === 'gapedit') F.gapEdit = { lane: 3, run: 1, cont: false, cm: 150, txt: '150' };\n"; if (s.indexOf(sA) < 0) throw new Error('gapedit start'); s = s.replace(sA, '');
// lane name typed in the panel: typing arms the rename so leaving the field keeps it
const nA = "if (k === 'name') { const v = String(t.value).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3); t.value = v; F.nameV = v; }"; if (s.indexOf(nA) < 0) throw new Error('name input'); s = s.replace(nA, "if (k === 'name') { const v = String(t.value).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3); t.value = v; F.nameV = v; F.ren = true; }");
// Back in the panel header
const bA = "    if (k === 'back') { this.flBack(); return; }"; if (s.indexOf(bA) < 0) throw new Error('back act'); s = s.replace(bA, bA + "\n    if (k === 'selback') { this.flSelect(null); return; }");
fs.writeFileSync(ui, s);
console.log('round 1 frame applied');
