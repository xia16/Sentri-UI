const fs=require('fs');let f=process.argv[2]+'/ActLayout3JS.dc.html';let s=fs.readFileSync(f,'utf8');
function rep(a,b){ const i=s.indexOf(a); if(i<0) throw new Error('missing: '+a.slice(0,70)); if(s.indexOf(a,i+1)>=0) throw new Error('twice: '+a.slice(0,70)); s=s.slice(0,i)+b+s.slice(i+a.length); }
rep(`const cx = X0 + (ln.x0 + ln.x1) / 2;
      const lv = ln.voff ? gm.V0 + ln.voff - 0.7 : gm.V0 - gm.FRONT * 0.5;`,`// a lane that carries on in line has its letter beside its first pen (the gap before it is a walkway, kept clear)
      const cx = ln.voff && ln.inline ? X0 + ln.x0 - 0.5 : X0 + (ln.x0 + ln.x1) / 2;
      const lv = ln.voff ? (ln.inline ? gm.V0 + ln.voff + 0.3 : gm.V0 + ln.voff - 0.7) : gm.V0 - gm.FRONT * 0.5;`);
rep(`cands.forEach((L) => { if (L.vis && L.kind === 'pen' && onCtrl(rectOf(L))) L.vis = false; });`,
`cands.forEach((L) => {
      if (!(L.vis && L.kind === 'pen' && onCtrl(rectOf(L)))) return;
      // the first and last pen of a run always keep their number: it steps aside from a letter or a + instead
      if (this.flowOn(u) && L.pen && L.pen.shape == null) {
        const st = stride[L.roomId + ':' + L.pen.lane + ':' + L.pen.run];
        if (L.pen.jr === 0 || (st && L.pen.jr === st.n - 1)) {
          const ox = L.sx, oy = L.sy;
          for (const d of [[0, -24], [0, 24], [-40, 0], [40, 0], [-40, -24], [40, -24], [-40, 24], [40, 24], [0, -44], [0, 44]]) { L.sx = ox + d[0]; L.sy = oy + d[1]; const q = rectOf(L); if (!onCtrl(q) && !under(q)) return; }
          L.sx = ox; L.sy = oy;
        }
      }
      L.vis = false;
    });`);
fs.writeFileSync(f,s);
f=process.argv[2]+'/flow.ui.js';s=fs.readFileSync(f,'utf8');
rep(`ends.push({ at: null, v: L.end + 120 });`,`ends.push({ at: null, v: L.end + 190 });`);
fs.writeFileSync(f,s);
