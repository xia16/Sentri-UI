const fs=require('fs');let f=process.argv[2]+'/flow.ui.js';let s=fs.readFileSync(f,'utf8');
function rep(a,b){ const i=s.indexOf(a); if(i<0) throw new Error('missing: '+a.slice(0,70)); if(s.indexOf(a,i+1)>=0) throw new Error('twice: '+a.slice(0,70)); s=s.slice(0,i)+b+s.slice(i+a.length); }
rep(`    if (!L) return;
    e.stopPropagation();`,`    if (!L) return;
    // the wide hit area round a letter never takes a click that is on a pen (or its number): that picks the pen's run
    if (bd > 20) { const rm0 = this.flRm(), r0 = this.flRoom(), dv0 = r0 && this.Dv().room[r0.id], bb = this.flEl.getBoundingClientRect(); if (rm0 && dv0 && (dv0.pens || []).some((p) => { if (p.lane == null || p.shape != null) return false; const q = this.flScr(rm0, p.u, p.v, 0.4); return Math.hypot(q.x + bb.left - px, q.y + bb.top - py) < 17; })) return; }
    e.stopPropagation();`);
fs.writeFileSync(f,s);
