// round 2 patches to ActLayout3JS (idempotent: each [from,to] is skipped when 'to' is already there)
const fs=require('fs'),path=require('path');const pf=path.join(process.argv[2],'ActLayout3JS.dc.html');let s=fs.readFileSync(pf,'utf8');
const P=[
['"layinline","tasks"','"layinline","laycont","laygapedit","laymove","laydeleted","laywide","tasks"'],
["if (top && key && top.key === key && now - top.t < 2500) { top.t = now; top.label = label; }","if (top && key && top.key === key && (now - top.t < 2500 || key.indexOf('fl:') === 0)) { top.t = now; if (key.indexOf('fl:add:') !== 0) top.label = label; }"],
["      const r = this.roomById(u.roomId);\n      if (r) this.goScope(this.zoneOfRoom(r), r.section || '', { ms: 560 }); else this.goScope('', '');","      if (this.FLOWMODE) { this.goScope('', '', { ms: 560 }); return; }\n      const r = this.roomById(u.roomId);\n      if (r) this.goScope(this.zoneOfRoom(r), r.section || '', { ms: 560 }); else this.goScope('', '');"],
["else if (k === 'pen' && roomView && this.flowOn(u) && L.roomId === u.roomId) { want = L.pen.shape == null && (L.pen.j + 1) % 5 === 0; }","else if (k === 'pen' && roomView && this.flowOn(u) && L.roomId === u.roomId) { const st = stride[L.roomId + ':' + L.pen.lane + ':' + L.pen.run], n = st ? st.n : 0, jr = L.pen.jr; want = L.pen.shape == null && (jr === 0 || jr === n - 1 || ((L.pen.j + 1) % 5 === 0 && jr >= 2 && jr <= n - 3)); if (!L.big) { L.big = true; L.w = 0; } }"],
["      if (this.flowOn(u) && rm.id !== u.roomId) c.set('#E9E9E4');","      if (this.FLOWMODE && u.vm === 'edit' && !this.flowOn(u)) c.set(p.out || p.bad ? '#E3A79C' : '#D6DCCA');\n      if (this.flowOn(u) && rm.id !== u.roomId) c.set('#E9E9E4');"],
["if (start === 'layfarm') { d.vm = 'edit'; this.FL = this.flNew(); }","if (start === 'layfarm') { d.vm = 'edit'; this.FL = this.flNew(); this.IP = null; this.IPfull = null; }"],
["h: p.h * K, out: p.bad, front: p.front","h: this.FLOWMODE ? 0.14 : p.h * K, out: p.bad, front: p.front"],
["        tm.userData.marks = true; dm.userData.marks = true;","        tm.userData.marks = true; dm.userData.marks = true; tm.userData.codes = dm.userData.codes = fr.map((p) => p.code);"],
["    if (kind === 'pen' && this.IP) return base","    if (kind === 'pen' && this.FLOWMODE && !this.IP) return base + \"font-family: 'Geist Mono', ui-monospace, monospace; font-size:12px; line-height:15px; height:18px; padding:0 6px; font-weight:600; color:#1E2A22; background:rgba(255,255,255,0.95); border:1px solid #D5DAD2; border-radius:6px; box-shadow:0 1px 2px rgba(18,24,21,0.12); pointer-events:none;\";\n    if (kind === 'pen' && this.IP) return base"],
["return { l: 28, t: 96, b: 64, r: 384 }; }","return { l: 28, t: 96, b: 120, r: 384 }; }"],
["const on = !intro && u.view === 'room' && rm.id === u.roomId && (!this.IP || !!u.lens);","const on = !intro && !this.FLOWMODE && u.view === 'room' && rm.id === u.roomId && (!this.IP || !!u.lens);"],
];
let bad=0;P.forEach(([a,b],i)=>{if(s.includes(b)&&!b.includes(a)){return;} if(s.includes(b)){return;} if(!s.includes(a)){console.log('MISSING',i,a.slice(0,60));bad++;return;} s=s.replace(a,b);});
fs.writeFileSync(pf,s);console.log('patched',bad?'with misses':'ok');
