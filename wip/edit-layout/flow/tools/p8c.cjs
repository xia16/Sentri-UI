const fs = require('fs'); const N = process.argv[2];
let s = fs.readFileSync(N + '/flow.ed.js', 'utf8');
const r = (a, b) => { if (s.indexOf(a) < 0) throw new Error('miss ' + a.slice(0, 80)); s = s.replace(a, b); };
r(`      if (he.length && part.at !== 'center' && he[0].at[1] === (part.at === 'left' ? 'l' : 'r')) he.forEach((p) => { p.at = p.at[0] + (part.at === 'left' ? 'r' : 'l'); });
    } else parts.push(Object.assign({}, part));`, `      if (he.length && part.at !== 'center' && he[0].at[1] === (part.at === 'left' ? 'l' : 'r')) he.forEach((p) => { p.at = p.at[0] + (part.at === 'left' ? 'r' : 'l'); });
    } else if (this.flEdKind(ed) === 'stall' && (kind === 'feeder' || kind === 'drinker')) {
      // a stall has one of each: the one put on takes the old one's place; water in the trough stays at the trough
      parts = parts.filter((p) => p.kind !== kind);
      const np = Object.assign({}, part); if (kind === 'drinker' && np.at !== 'front' && np.opt && np.opt.type === 'infeed') np.opt = Object.assign({}, np.opt, { type: 'nipple' });
      parts.push(np);
    } else parts.push(Object.assign({}, part));`);
r(`    if (kind === 'drinker') return { opt: { type: dr ? dr.type : (base.kind === 'farrow' ? 'nipple' : 'bowl'), n: 1 } };`, `    if (kind === 'drinker') return { opt: { type: dr ? dr.type : (base.kind === 'farrow' || base.kind === 'stall' ? 'nipple' : 'bowl'), n: 1 } };`);
r(`    return head ? FL_DRINKS.filter((q) => q[0] !== 'swing') : FL_DRINKS.filter((q) => q[0] !== 'infeed');`, `    return head && p.at === 'front' ? FL_DRINKS.filter((q) => q[0] !== 'swing') : FL_DRINKS.filter((q) => q[0] !== 'infeed' && (!head || q[0] !== 'swing'));`);
fs.writeFileSync(N + '/flow.ed.js', s); console.log('ok');
