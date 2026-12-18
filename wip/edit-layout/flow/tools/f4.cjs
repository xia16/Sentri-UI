const fs=require('fs');let f=process.argv[2]+'/ActLayout3JS.dc.html';let s=fs.readFileSync(f,'utf8');
function rep(a,b){ const i=s.indexOf(a); if(i<0) throw new Error('missing: '+a.slice(0,70)); if(s.indexOf(a,i+1)>=0) throw new Error('twice: '+a.slice(0,70)); s=s.slice(0,i)+b+s.slice(i+a.length); }
rep(`inner.add(t); bowlT = { t: t, side: a.side, front: a.front };`,`inner.add(t); bowlT = { t: t, side: a.side, front: a.front }; fits.creepBowl = t;`);
// shift both ways: the nearest free place along the wall, clear of the creep
rep(`let z = bowlT.t.position.z; for (let k = 0; k < 40 && hit(z); k++) z += dir * 8; if (!hit(z) && Math.abs(z) < L / 2 - 30) bowlT.t.position.z = z; }`,
`const z0 = bowlT.t.position.z, a0 = creepAnchor(sp), edge = (a0.front ? 1 : -1) * (L / 2 - 3 - a0.cl - 16); let best = null; for (let k = 0; k <= 60; k++) for (const sg of [1, -1]) { const z = z0 + sg * dir * k * 6; if (Math.abs(z) > L / 2 - 30 || (a0.front ? z > edge : z < edge) || hit(z)) continue; if (best == null) best = z; } if (best != null) bowlT.t.position.z = best; }`);
fs.writeFileSync(f,s);
f=process.argv[2]+'/flow.ed.js';s=fs.readFileSync(f,'utf8');
rep(`ed.parts.forEach((p, i) => { if (i === skip) return; const o = this.flEdObj(i); if (!o || seen.has(o)) return; seen.add(o); const b = new T.Box3().setFromObject(o); if (b.isEmpty()) return; out.push({ x0: (b.min.x - g.x) * 100, x1: (b.max.x - g.x) * 100, z0: (b.min.z - g.z) * 100, z1: (b.max.z - g.z) * 100, kind: p.kind }); });`,
`ed.parts.forEach((p, i) => { if (i === skip) return; const o = this.flEdObj(i); if (!o || seen.has(o)) return; seen.add(o); const b = new T.Box3().setFromObject(o); if (b.isEmpty()) return; out.push({ x0: (b.min.x - g.x) * 100, x1: (b.max.x - g.x) * 100, z0: (b.min.z - g.z) * 100, z1: (b.max.z - g.z) * 100, kind: p.kind }); });
    // the piglet bowl by the creep spot is its own small thing on the wall (it steps aside for a feeder, so a feeder may sit over where it was)
    const bw = E.b.fits.creepBowl; if (bw && !(skip != null && skip >= 0 && ed.parts[skip] && /^(lamp|mat|box)$/.test(ed.parts[skip].kind))) { const b = new T.Box3().setFromObject(bw); if (!b.isEmpty()) out.push({ x0: (b.min.x - g.x) * 100, x1: (b.max.x - g.x) * 100, z0: (b.min.z - g.z) * 100, z1: (b.max.z - g.z) * 100, kind: 'bowl', soft: true }); }`);
fs.writeFileSync(f,s);
