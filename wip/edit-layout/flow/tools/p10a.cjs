const fs = require('fs'); const N = process.argv[2];
const edit = (file, pairs) => { let s = fs.readFileSync(N + '/' + file, 'utf8'); pairs.forEach(([a, b]) => { if (s.indexOf(a) < 0) throw new Error(file + ' miss ' + a.slice(0, 80)); s = s.replace(a, b); }); fs.writeFileSync(N + '/' + file, s); };
edit('flow.ui.js', [[`    if (this.flGhTick) this.flGhTick();\n`, `    if (this.flGhTick) this.flGhTick();\n    if (this.flEdGhTick) this.flEdGhTick();\n`]]);
edit('flow.ed.js', [
  // the label by the pointer: over the panels the part's 3D picture; over the pen nothing (the model is held there), unless it says what it replaces
  [`    g.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#2E7D57" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="' + (p ? p.ic : '') + '"/></svg>' + (p ? p.name : '') + (rep ? '<span style="font-size:12px; font-weight:400; color:#6B7566; margin-left:2px">replaces the ' + rep + '</span>' : '');
    g.style.display = 'flex'; g.style.transform = 'translate(' + Math.round(x - b.left + 16) + 'px,' + Math.round(y - b.top + 16) + 'px)';`,
   `    const held = !!d.gh3, tp = this.flEdGhT, icu = tp && tp.icon, card = 'padding:6px 14px 6px 8px; background:#fff; border-radius:12px; box-shadow:0 8px 22px rgba(17,21,17,.25);';
    const base = 'position:absolute; left:0; top:0; z-index:33; pointer-events:none; align-items:center; gap:8px; font:500 13px/16px Geist, system-ui, sans-serif; color:#20291F; white-space:nowrap; flex-direction:column;';
    const note = rep ? '<span style="' + card + ' font-size:12px; font-weight:400; color:#6B7566">Replaces the ' + rep + '</span>' : '';
    if (held) {
      if (!rep) { g.style.display = 'none'; return; }
      g.style.cssText = base + ' display:flex'; g.innerHTML = note;
      g.style.transform = 'translate(' + Math.round(x - b.left + 18) + 'px,' + Math.round(y - b.top + 18) + 'px)'; return;
    }
    if (icu) {
      g.style.cssText = base + ' display:flex'; g.innerHTML = '<span style="display:block; width:80px; height:64px; background:center/contain no-repeat url(' + icu + '); filter:drop-shadow(0 6px 10px rgba(17,21,17,.28))"></span>' + note;
      g.style.transform = 'translate(' + Math.round(x - b.left - 40) + 'px,' + Math.round(y - b.top - 32) + 'px)'; return;
    }
    g.style.cssText = base + card + ' flex-direction:row; display:flex';
    g.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#2E7D57" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="' + (p ? p.ic : '') + '"/></svg>' + (p ? p.name : '') + (rep ? '<span style="font-size:12px; font-weight:400; color:#6B7566; margin-left:2px">replaces the ' + rep + '</span>' : '');
    g.style.transform = 'translate(' + Math.round(x - b.left + 16) + 'px,' + Math.round(y - b.top + 16) + 'px)';`],
  [`    if (!d.on && Math.hypot(d.x - d.x0, d.y - d.y0) > 5) { d.on = true; this.flEdSpotsMake(d.kind); if (d.from === 'move') { ed.sel = null; } this.flEdBump(); }
    if (!d.on) return;
    this.flEdGhostShow(d, d.x, d.y);
    this.flEdDragAt(d.x, d.y);`,
   `    if (!d.on && Math.hypot(d.x - d.x0, d.y - d.y0) > 5) { d.on = true; this.flEdSpotsMake(d.kind); if (d.from === 'move') { ed.sel = null; } if (this.flEdGhTplMake) this.flEdGhTplMake(d); this.flEdBump(); }
    if (!d.on) return;
    this.flEdDragAt(d.x, d.y);
    if (this.flEdGhGoal) this.flEdGhGoal(d, d.x, d.y);
    this.flEdGhostShow(d, d.x, d.y);`]
]);
console.log('ok');
