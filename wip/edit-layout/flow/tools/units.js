(() => { const f = __flow, M = f.M(); const s = M.sections[0], z = M.zones[0], r = M.rooms[0], rm = f.rooms.find((x) => x.id === r.id);
  const d = rm.DR && rm.DR[0]; const w = d ? f.wpos(rm, d.px, 0, d.pz) : null;
  return JSON.stringify({ sec: f.rectOf('sec', s.id), zone: f.rectOf('zone', z.id), fp: f.fp(r), at: r.at, off: f.off, DR0: d ? { px: d.px, pz: d.pz, nx: d.nx, nz: d.nz, main: d.main, keys: Object.keys(d) } : null, doorWorld: w ? [w.x, w.z] : null, TW: rm.gm.TW, secs: M.sections.length, rooms: M.rooms.length }); })()
