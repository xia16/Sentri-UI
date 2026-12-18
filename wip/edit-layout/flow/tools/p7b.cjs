const fs = require('fs'); const f = process.argv[2]; let s = fs.readFileSync(f, 'utf8');
const r = (a, b) => { if (s.indexOf(a) < 0) throw new Error('miss ' + a.slice(0, 70)); s = s.replace(a, b); };
r(`sizeTxt = fm(szz.W) + ' × ' + fm(szz.L) + ' m';`, `open = this.E.roomOpen(r), sizeTxt = (open ? 'About ' : '') + fm(szz.W) + ' × ' + fm(szz.L) + ' m';`);
r(`out.push(card('left:150px; top:78px; width:290px; padding:6px 8px; z-index:7', row('Across', 'w', szz.W)`,
  `const sq = r.outline && r.outline.length === 4;
      // open: it grows as lanes are added; a size set here is the room's own, and lanes then stay inside it
      const head = '<div style="display:flex; align-items:center; justify-content:space-between; gap:8px; min-height:44px; padding:0 4px 0 12px; font-size:13px; color:' + mut + '">' + (open ? '<span>Grows as you add lanes</span>' : '<span>Stays this size</span>' + (sq ? btn('rsz:grow', 'Let it grow', { bg: tint, pad: '0 12px', keep: 1 }) : '')) + '</div><div style="border-top:1px solid ' + line + '"></div>';
      out.push(card('left:150px; top:78px; width:290px; padding:6px 8px; z-index:7', head + row('Across', 'w', szz.W)`);
fs.writeFileSync(f, s); console.log('ok');
