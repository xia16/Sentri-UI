// zone_hand.cjs: what the walks about zones share (t*.cjs of round 38). It reads the page and turns places on the farm (metres) into places on the screen; it changes nothing.
module.exports = (U) => {
  const H = {};
  // the zones, sections and rooms as they stand, with the zones and the rooms that lie over each other
  H.st = () => U.peek(() => {
    const f = window.__flow, M = f.M(), q = (b) => b && [b.x0, b.z0, b.x1, b.z1].map((v) => Math.round(v * 10) / 10), hit = (a, b) => a && b && a[0] < b[2] - 0.05 && a[2] > b[0] + 0.05 && a[1] < b[3] - 0.05 && a[3] > b[1] + 0.05, u = f.ui();
    const Z = M.zones.map((z) => ({ n: z.name, b: q(f.rectOf('zone', z.id)), rooms: M.rooms.filter((r) => f.zoneOfRoom(r) === z.id).map((r) => r.name) })), S = M.sections.map((s) => ({ n: s.name, zone: (f.zoneById(s.zone) || {}).name || '', b: q(f.rectOf('sec', s.id)), rooms: M.rooms.filter((r) => r.section === s.id).map((r) => r.name) })), R = M.rooms.filter((r) => r.at).map((r) => ({ n: r.name, zone: (f.zoneById(f.zoneOfRoom(r)) || {}).name || '', sec: (f.secById(r.section) || {}).name || '', b: q(f.fp(r)) }));
    const over = (L, no) => { const o = []; L.forEach((a, i) => L.slice(i + 1).forEach((b) => { if (hit(a.b, b.b) && !(no && no(a, b))) o.push(a.n + ' / ' + b.n); })); return o; };
    return { zones: Z, secs: S, rooms: R, zover: over(Z), rover: over(R), at: [u.view, (f.zoneById(u.zoneId) || {}).name || '', (f.secById(u.secId) || {}).name || '', u.view === 'room' ? (f.roomById(u.roomId) || {}).name : ''], tool: u.tool, sel: (u.selIds || []).length, toast: (u.toast || {}).text || '', msg: (f.FL && f.FL.msg) || '', past: f.hist.past.length, line: [...document.querySelectorAll('[data-guide]')].map((e) => e.innerText.trim()).join() };
  });
  // a place on the farm, in metres, as a place on the screen
  H.pt = async (x, z) => { const b = await (await U.A.frameElement()).boundingBox(), p = await U.peek((a) => { const q = window.__flow.pathScr(a[0], a[1]); return { x: q.x, y: q.y, w: innerWidth }; }, [x, z]), k = b.width / p.w; return { x: b.x + p.x * k, y: b.y + p.y * k }; };
  H.click = async (p, ms) => { U.clicks++; await U.page.mouse.move(p.x, p.y); await U.wait(120); await U.page.mouse.down(); await U.wait(150); await U.page.mouse.up(); await U.wait(ms || 900); };
  // 'Add the first room': where it lies, and what it lies over (names, dots, rooms)
  H.first = () => U.peek(() => {
    const f = window.__flow, e = [...document.querySelectorAll('[data-pa="first"]')][0]; if (!e) return null; const b = e.getBoundingClientRect(); if (!b.width || getComputedStyle(e).visibility === 'hidden') return null;
    const hit = (r) => r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top, on = [];
    f.labels.forEach((L) => { if (L.el && L.el.isConnected && L.el.offsetParent) { const r = L.el.getBoundingClientRect(); if (r.width > 1 && hit(r)) on.push('name ' + L.el.textContent.trim()); } });
    document.querySelectorAll('[data-py]').forEach((d) => { if (d.style.display === 'none') return; const r = d.getBoundingClientRect(), c = { left: r.left + 12, right: r.right - 12, top: r.top + 12, bottom: r.bottom - 12 }; if (hit(c)) on.push('dot ' + d.getAttribute('data-py')); });
    f.M().rooms.forEach((r) => { if (!r.at) return; const q = f.fp(r), P = [[q.x0, q.z0], [q.x1, q.z0], [q.x1, q.z1], [q.x0, q.z1]].map((p) => f.pathScr(p[0], p[1])), B = [[b.left, b.top], [b.right, b.top], [b.right, b.bottom], [b.left, b.bottom]].map((p) => ({ x: p[0], y: p[1] })); const sep = (A, C) => A.some((a, i) => { const n = A[(i + 1) % 4], nx = n.y - a.y, ny = a.x - n.x, d = (p) => (p.x - a.x) * nx + (p.y - a.y) * ny, s = Math.sign(A.reduce((m, p) => m + d(p), 0)) || 1; return C.every((p) => d(p) * s <= 0); }); if (!sep(P, B) && !sep(B, P)) on.push('room ' + r.name); });
    return { l: Math.round(b.left), t: Math.round(b.top), r: Math.round(b.right), b: Math.round(b.bottom), on: on };
  });
  // no zone lies over another one, no room stands on another one, and no room stands on the ground of a zone it is not in (by its middle)
  H.clear = async (w) => { const s = await H.st(); U.say(w, s.zones.map((z) => z.n + ' ' + z.b + ' (' + z.rooms.length + ')').join(' | '), 'said: ' + (s.toast || s.msg)); U.ok(!s.zover.length, w + ': no zone lies over another ' + s.zover); U.ok(!s.rover.length, w + ': no room stands on another ' + s.rover);
    const lost = s.rooms.filter((r) => { const x = (r.b[0] + r.b[2]) / 2, z = (r.b[1] + r.b[3]) / 2; return s.zones.some((q) => q.b && q.n !== r.zone && x > q.b[0] && x < q.b[2] && z > q.b[1] && z < q.b[3]); }).map((r) => r.n); U.ok(!lost.length, w + ': every room is in the zone it stands on ' + lost); return s; };
  H.all = (s) => JSON.stringify([s.zones, s.secs, s.rooms]);
  // up to the farm, all of it in view
  H.farm = async () => { for (let i = 0; i < 4 && (await H.st()).at.slice(0, 3).join() !== 'farm,,'; i++) await U.tap('[data-fl="back"]', 1700).catch(() => U.key('Escape', 1000)); await U.press('Fit to the screen', 1500); };
  // one Undo, and Redo
  H.undo = async (s0, s1) => { await U.press('Undo', 1500); const a = await H.st(); U.ok(H.all(a) === H.all(s0), 'one Undo: as it was'); await U.press('Redo', 1500); const b = await H.st(); U.ok(H.all(b) === H.all(s1), 'Redo: as after'); };
  // the room (or zone, or section) of this name
  H.by = (s, n, k) => (s[k || 'rooms'].find((x) => x.n === n) || { b: [0, 0, 0, 0] });
  return H;
};
