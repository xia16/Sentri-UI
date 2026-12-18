const fs=require('fs');const f=process.argv[2]+'/ActLayout3JS.dc.html';let s=fs.readFileSync(f,'utf8');
function rep(a,b){ const i=s.indexOf(a); if(i<0) throw new Error('missing: '+a.slice(0,70)); if(s.indexOf(a,i+1)>=0) throw new Error('twice: '+a.slice(0,70)); s=s.slice(0,i)+b+s.slice(i+a.length); }
rep(`const at = (f, u, zl) => [f.x + Math.cos(f.ry) * u + Math.sin(f.ry) * zl, f.z - Math.sin(f.ry) * u + Math.cos(f.ry) * zl];
      const place =`,`const at = (f, u, zl) => [f.x + Math.cos(f.ry) * u + Math.sin(f.ry) * zl, f.z - Math.sin(f.ry) * u + Math.cos(f.ry) * zl];
      const sideZ = []; let bowlT = null; // where feeders and drinkers stand on the side walls (z, half length): the piglet bowl keeps clear of them
      const place =`);
rep(`if (ti === 0) used[slot].push([u, f.type === 'drop' ? 14 : wd / 2, f.type !== 'drop']);`,`if (ti === 0) used[slot].push([u, f.type === 'drop' ? 14 : wd / 2, f.type !== 'drop']);
              if (ti === 0 && (slot === 'left' || slot === 'right')) sideZ.push([slot, at(fr, u, 0)[1], f.type === 'drop' ? 14 : wd / 2]);`);
rep(`picked.forEach((u) => { const un = drinkerUnit(d.type, hh, d.type === 'nipple' ? hh + 34 : null, cutTopW), pos = at(fr, u, 1.9); un.position.set(pos[0], 0, pos[1]); un.rotation.y = fr.ry; fg.add(un); });`,`picked.forEach((u) => { const un = drinkerUnit(d.type, hh, d.type === 'nipple' ? hh + 34 : null, cutTopW), pos = at(fr, u, 1.9); un.position.set(pos[0], 0, pos[1]); un.rotation.y = fr.ry; fg.add(un); });
            if (ti === 0 && (slot === 'left' || slot === 'right')) picked.forEach((u) => sideZ.push([slot, at(fr, u, 0)[1], 14]));`);
rep(`t.userData.fid = 'creep'; inner.add(t);
            }`,`t.userData.fid = 'creep'; inner.add(t); bowlT = { t: t, side: a.side, front: a.front };
            }`);
rep(`place(inner, fs, ds, own);
      return { root, T0, inner };`,`place(inner, fs, ds, own);
      if (bowlT) { const wl = bowlT.side < 0 ? 'left' : 'right', dir = bowlT.front ? -1 : 1, hit = (z) => sideZ.some((e) => e[0] === wl && Math.abs(z - e[1]) < e[2] + 18); let z = bowlT.t.position.z; for (let k = 0; k < 40 && hit(z); k++) z += dir * 8; if (!hit(z) && Math.abs(z) < L / 2 - 30) bowlT.t.position.z = z; }
      return { root, T0, inner };`);
fs.writeFileSync(f,s);
