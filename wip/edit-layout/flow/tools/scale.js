(() => { const f = __flow, T = f.T, rm = f.flRm(); const s = new T.Vector3(), q = new T.Quaternion(), p = new T.Vector3(); rm.g.updateMatrixWorld(true); rm.g.matrixWorld.decompose(p, q, s);
  const chain = []; for (let o = rm.g; o; o = o.parent) chain.push((o.name || o.type) + ' s' + o.scale.toArray().map((v) => +v.toFixed(3)).join(','));
  const pen = rm.pens[0]; const im = rm.im, mt = new T.Matrix4(); im.getMatrixAt(0, mt); const ps = new T.Vector3(), pq = new T.Quaternion(), pss = new T.Vector3(); mt.decompose(ps, pq, pss);
  const wall = rm.walls; const wb = new T.Box3().setFromObject(wall).getSize(new T.Vector3());
  return JSON.stringify({ worldScale: s.toArray(), chain: chain, fov: f.camera.fov, pitch: f.cam.pitch, dist: f.cam.dist, YF: f.Y.YF, WH: f.Y.WH, tile: pss.toArray().map((v) => +v.toFixed(3)), pen: [pen.sx, pen.sz], wallsBox: wb.toArray().map((v) => +v.toFixed(2)) }); })()
