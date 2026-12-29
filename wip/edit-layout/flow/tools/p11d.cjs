// the hover look waits after a press: the panel redraws under a resting pointer, which is not a hover; it opens again once the pointer moves on
const fs = require('fs'); const f = process.argv[2] + '/flow.drag3d.js'; let s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => { const k = s.split(a).length - 1; if (k !== 1) throw new Error('found ' + k + 'x: ' + a.slice(0, 70)); s = s.replace(a, b); };
rep(`    el.addEventListener('pointerover', (e) => { if (e.pointerType === 'touch') return; this.flHovAt(e.target.closest ? e.target.closest('[data-hov]') : null); });`,
    `    const H0 = this.flHov || (this.flHov = {}), rowAt = (t) => (t && t.closest ? t.closest('[data-hov]') : null);
    el.addEventListener('pointerover', (e) => { if (e.pointerType === 'touch' || H0.quiet) return; this.flHovAt(rowAt(e.target)); });
    el.addEventListener('pointermove', (e) => { if (!H0.quiet || e.pointerType === 'touch') return; if (Math.hypot(e.clientX - H0.qx, e.clientY - H0.qy) < 8) return; H0.quiet = false; this.flHovAt(rowAt(e.target)); });`);
rep(`    el.addEventListener('pointerdown', () => this.flHovAt(null), true);`,
    `    el.addEventListener('pointerdown', (e) => { H0.quiet = true; H0.qx = e.clientX; H0.qy = e.clientY; this.flHovAt(null); }, true);`);
rep(`if (to !== t) this.flHovAt(to); });`, `if (to !== t) this.flHovAt(H0.quiet ? null : to); });`);
fs.writeFileSync(f, s); console.log('ok');
