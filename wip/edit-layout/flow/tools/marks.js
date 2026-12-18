(async () => { const f = __flow, rm = f.flRm();
  for (let i = 0; i < 12; i++) { f.cam.dist *= 0.8; f.dirty = true; await new Promise((r) => setTimeout(r, 120)); }
  await new Promise((r) => setTimeout(r, 900));
  const d = f.flDt; const parts = []; d.group.children.forEach((im) => { const c = im.material.color ? '#' + im.material.color.getHexString() : ''; parts.push(c + ' n' + im.count + ' ' + (im.geometry.type || '')); });
  return JSON.stringify({ ppm: f.ppm().toFixed(0), k: f.flDtK, hid: d.hid ? d.hid.length : null, marks: (rm.marks || []).map((m) => m.count + '/' + (m.userData.codes || []).length + ' vis' + m.visible + ' #' + (m.material.color ? m.material.color.getHexString() : '')), parts: parts }); })()
