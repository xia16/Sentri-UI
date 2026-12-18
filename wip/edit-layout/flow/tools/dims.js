(() => { const f = __flow, T = f.T, out = [];
  __PK.PRESETS.forEach((pr) => { try { const sp = __PK.specForType(pr); const b = f.kit2.buildPen(sp); const bb = new T.Box3().setFromObject(b.root); const s = bb.getSize(new T.Vector3());
    // the tallest gate/rail: max y of meshes whose fid is not a hood/light/ceiling
    out.push(pr.id + ' ' + pr.w + 'x' + pr.l + ' kind=' + sp.kind + ' bbox(cm) w' + Math.round(s.x) + ' h' + Math.round(s.y) + ' l' + Math.round(s.z) + ' ymin' + Math.round(bb.min.y) + ' raise=' + (sp.raise||'') + ' gateH=' + (sp.h || sp.gateH || sp.height || ''));
  } catch (e) { out.push(pr.id + ' ERR ' + e.message); } });
  return out.join('\n'); })()
