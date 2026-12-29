const fs = require('fs'), dir = process.argv[2];
let s = fs.readFileSync(dir + '/flow.ui.js', 'utf8');
// 1) fade other rooms: their own look, see-through, no shadows
const anchor = '  flDetailClear() {';
const FADE = `  // ----- the other rooms recede: their own colours, see-through, casting no shadow (never a flat grey) -----
  flFade(on) {
    const rid = on ? this.ui().roomId : null, sig = rid ? rid + '|' + (this.rooms || []).map((r) => r.g ? r.g.id : 0).join(',') : '';
    const f = this.flFd; if (f && f.sig === sig) return;
    if (f) { f.sw.forEach((q) => { q[0].material = q[1]; q[0].castShadow = q[2]; }); this.flFd = null; this.dirty = true; }
    if (!sig) return;
    const C = this.flFdMats || (this.flFdMats = new Map()), sw = [];
    const fade = (m) => { let c = C.get(m.uuid); if (!c) { c = m.clone(); c.transparent = true; c.opacity = (m.opacity != null ? m.opacity : 1) * 0.32; c.depthWrite = false; C.set(m.uuid, c); } return c; };
    (this.rooms || []).forEach((rm) => {
      if (rm.id === rid || !rm.g) return;
      rm.g.traverse((o) => {
        if (!o.material || !(o.isMesh || o.isLine || o.isLineSegments)) return;
        const m0 = Array.isArray(o.material) ? null : o.material; if (!m0 || m0.visible === false || m0.colorWrite === false) return;
        sw.push([o, o.material, o.castShadow]); o.material = fade(m0); o.castShadow = false;
      });
    });
    this.flFd = { sig: sig, sw: sw }; this.dirty = true;
  },
`;
if (s.indexOf('  flFade(on) {') < 0) s = s.replace(anchor, FADE + anchor);
s = s.replace("    if (!this.flE) this.flDetail();\n", "    if (!this.flE) this.flDetail();\n    this.flFade(true);\n");
s = s.replace("  flowHide() { if (this.flEl) { this.flEl.style.display = 'none'; this.flSig = ''; } if (this.flDt) this.flDetailClear(); },", "  flowHide() { if (this.flEl) { this.flEl.style.display = 'none'; this.flSig = ''; } if (this.flDt) this.flDetailClear(); if (this.flFd) this.flFade(false); },");
fs.writeFileSync(dir + '/flow.ui.js', s);
// 2) the other rooms' pens keep the edit colour (the fade does the receding)
let h = fs.readFileSync(dir + '/ActLayout3JS.dc.html', 'utf8');
const A = "if (this.flowOn(u) && rm.id !== u.roomId) c.set('#E9E9E4');";
if (h.indexOf(A) >= 0) { h = h.replace(A, "if (this.flowOn(u) && rm.id !== u.roomId) c.set('#D6DCCA');"); fs.writeFileSync(dir + '/ActLayout3JS.dc.html', h); console.log('paint patched'); }
console.log(s.indexOf('this.flFade(true)') > 0, s.indexOf('this.flFade(false)') > 0);
