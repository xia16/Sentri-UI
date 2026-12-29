const P=require('./pp.cjs');const R=String.raw;
P('ActLayout3JS.dc.html',[
[R`            skipF = feeds[0]; skipD = drinks[0];
                        const c = sp.crate, cg = crateGroup(c, feeds[0] ? { type: feeds[0].type, id: feeds[0].id } : null, drinks[0] ? { type: drinks[0].type, id: drinks[0].id } : null);`,
 R`            // a feeder or drinker kept at the crate's head is part of the crate; one moved to a wall is drawn on that wall
            const cf = feeds[0] && feeds[0].slot === 'front' ? feeds[0] : null, cd = drinks[0] && drinks[0].slot === 'front' ? drinks[0] : null;
            skipF = cf; skipD = cd;
            const c = sp.crate, cg = crateGroup(c, cf ? { type: cf.type, id: cf.id } : null, cd ? { type: cd.type, id: cd.id } : null);`],
[R`            if (feeds[0]) { cg.updateMatrix(); const v = new T.Vector3(0, 0, feeds[0].type === 'liquid' ? 93 : 86).applyMatrix4(cg.matrix); fpts.push({ x: v.x, z: v.z, top: 30, kind: feeds[0].type === 'liquid' ? 'liquid' : 'trough' }); }`,
 R`            if (cf) { cg.updateMatrix(); const v = new T.Vector3(0, 0, cf.type === 'liquid' ? 93 : 86).applyMatrix4(cg.matrix); fpts.push({ x: v.x, z: v.z, top: 30, kind: cf.type === 'liquid' ? 'liquid' : 'trough' }); }`],
[R`      if (type === 'trough') return Math.max(34, Math.min(len / U * 0.72, 240));`, R`      if (f.cap && (type === 'trough' || type === 'liquid')) return Math.max(34, Math.min(f.cap, len / U * 0.72));
      if (type === 'trough') return Math.max(34, Math.min(len / U * 0.72, 240));`],
[R`t.position.set(a.side * (W / 2 - 3.7), 0, (a.front ? 1 : -1) * (L / 2 - 3 - clE - 40)); t.rotation.y = a.side < 0 ? PI / 2 : -PI / 2; inner.add(t);`, R`t.position.set(a.side * (W / 2 - 3.7), 0, (a.front ? 1 : -1) * (L / 2 - 3 - clE - 40)); t.rotation.y = a.side < 0 ? PI / 2 : -PI / 2; t.userData.fid = 'creep'; inner.add(t);`],
[R`if (p.kind === 'feeder') sp.feeders.push({ id: 'p' + i, type: o.type || 'trough', slot: p.at, n: o.n || 1, pos: p.pos == null ? 50 : p.pos, shared: !!o.shared });`,
 R`if (p.kind === 'feeder') { const fo = { id: 'p' + i, type: o.type || 'trough', slot: p.at, n: o.n || 1, pos: p.pos == null ? 50 : p.pos, shared: !!o.shared }; if (p.at !== 'front' && p.at !== 'middle' && (fo.type === 'trough' || fo.type === 'liquid')) fo.cap = 110; sp.feeders.push(fo); }`],
]);
