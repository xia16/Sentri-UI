const fs = require('fs'), f = process.argv[2] + '/flow.ed.js';
let s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => { if (s.indexOf(a) < 0) throw new Error('missing: ' + a.slice(0, 90)); s = s.replace(a, b); };
// the editor changes a whole group: no "only this pen" question
rep(`parts: parts, lane: o.lane, run: o.run, jr: o.jr || 0, code: o.code || '' };`, `parts: parts, lane: o.lane, run: o.run, jr: o.jr || 0, code: o.code || '', span: o.span || '' };`);
rep(`'Pen ' + esc(ed.code);`, `(ed.span ? 'Pens ' + esc(ed.span) : 'Pen ' + esc(ed.code));`);
rep(`    if (ru && ru.n > 1) { const oc = ru.n === 2 ? this.flCodeAt(this.flRoom(), L.ln, ed.lane, ed.run, 1 - ed.jr) : ''; ed.ask = { n: ru.n, code: ed.code, other: ru.n - 1, otherCode: oc }; ed.err = ''; ed.sel = null; this.flEdHlUpdate(); this.flEdBump(); return; }
    this.flEdApplyTo('all');`, `    this.flEdApplyTo('all');`);
rep(`      F.sel = { lane: lane, run: info.run != null ? info.run : ed.run, jr: scope === 'one' ? 0 : ed.jr }; F.zoom = true; F.selN++;`, `      F.sel = { lane: lane, run: info.run != null ? info.run : ed.run }; F.zoom = true; F.selN++;`);
rep(`    if (ed && ed.mode === 'edit' && F.selBack) { F.sel = F.selBack; F.zoom = true; }`, `    if (ed && ed.mode === 'edit' && F.selBack) { F.sel = { lane: F.selBack.lane, run: F.selBack.run }; F.zoom = true; }
    if (ed && ed.mode === 'new') this.flNpBack();`);
rep(`this.flEdVeil(() => { this.flEdLeave(); F.ed = null; F.newType = id; F.sel = null; F.zoom = false; this.flBump(); this.reframe(0);`, `this.flEdVeil(() => { this.flEdLeave(); F.ed = null; F.newType = id; F.sel = null; F.zoom = false; this.flNpBack(); this.flBump(); this.reframe(0);`);
rep(`  flNpOpen() { const F = this.FL; F.np = { }; F.sel = null;`, `  flNpOpen() { const F = this.FL; F.npBack = F.sel ? { sel: F.sel, pick: F.pick } : null; F.np = { }; F.sel = null;`);
rep(`    const jr = sel.jr != null ? sel.jr : 0, code = this.flCodeAt(this.flRoom(), L.ln, sel.lane, sel.run, jr);
    F.selBack = Object.assign({}, sel);
    this.flEdOpen({ mode: 'edit', typeId: ru.type, lane: sel.lane, run: sel.run, jr: jr, code: code, instant: instant === true });`,
`    const r = this.flRoom(), jr = 0, code = this.flCodeAt(r, L.ln, sel.lane, sel.run, jr), last = ru.n > 1 ? this.flCodeAt(r, L.ln, sel.lane, sel.run, ru.n - 1) : '';
    F.selBack = Object.assign({}, sel);
    this.flEdOpen({ mode: 'edit', typeId: ru.type, lane: sel.lane, run: sel.run, jr: jr, code: code, span: last ? code + '–' + last : '', instant: instant === true });`);
fs.writeFileSync(f, s);
console.log('ok');
