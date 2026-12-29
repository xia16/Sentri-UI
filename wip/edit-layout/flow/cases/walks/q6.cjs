// Edit layout in 3D, close to the ground: what is put on the ground lies under the pointer. A path on grass, on a zone and on a section; the corners of a new zone; a room that is being placed
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('q6', async (U) => {
  const H = require('../../tools/farmat.cjs')(U), P = U.page; await U.farm(); await U.edit(); await U.press('3D', 900);
  // where a thing really is on the screen: its place in the scene, through the camera
  const scr = async (list) => { const b = await (await U.A.frameElement()).boundingBox(); return U.peek(([list, bx, by, bw]) => { const f = window.__flow, c = f.renderer.domElement.getBoundingClientRect(), k = bw / innerWidth; return list.map((q) => { const v = new f.T.Vector3(q[0], q[1], q[2]).project(f.camera); return [bx + (c.left + (v.x + 1) / 2 * c.width) * k, by + (c.top + (1 - v.y) / 2 * c.height) * k]; }); }, [list, b.x, b.y, b.width]); };
  const draft = () => U.peek(() => { const f = window.__flow, o = []; f.pathRoot && f.pathRoot.children.forEach((m) => { if (!m.isInstancedMesh || m.material !== f.pathMats.draft) return; const M = new f.T.Matrix4(), l = m.geometry !== f.pathDisc; for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); const e = M.elements; (l ? [-0.5, 0.5] : [0]).forEach((s) => o.push([e[12] + e[0] * s, e[13] + 0.025 + e[1] * s, e[14] + e[2] * s])); } }); return o; });
  const ground = (x, z) => U.peek(([x, z]) => { const f = window.__flow; return f.zoneAt(x, z) ? f.secAt(x, z) ? 'section' : 'zone' : 'grass'; }, [x, z]);
  const off = async (p) => { const l = await scr(await draft()); return l.length ? Math.min(...l.map((q) => Math.hypot(q[0] - p.x, q[1] - p.y))) : 99; };
  // over a place of the farm, near: the wheel zooms to the pointer
  const near = async (x, z, d) => { await U.press('Fit to the screen', 1200); for (let k = 0; k < 16; k++) { const p = await H.scr(x, z); await P.mouse.move(p.x, p.y); await P.mouse.wheel(0, -240); await U.wait(180); if ((await H.cam()).dist < d) break; } await U.wait(400); };
  const zr = await H.rect('zone', 'Production Zone 1'), sr = await H.rect('sec', 'Gestation');
  for (const [x, z] of [[40, 25], [30, (zr.z1 + sr.z1) / 2], [28.5, sr.z1 - 1]]) {
    await near(x, z, 22); const g = await ground(x, z), got = [], m = await H.scr(x, z); await U.press('Add path', 700);
    for (const dx of [0, 130]) { const p = { x: m.x + dx, y: m.y + 3 }; await P.mouse.move(p.x - 20, p.y, { steps: 3 }); await P.mouse.move(p.x, p.y, { steps: 3 }); await U.wait(350); if (dx) got.push(await off(p)); await H.click(p, 500); got.push(await off(p)); }
    await U.shot('path_' + g); U.ok(got.every((v) => v <= 4), 'a path drawn on ' + g + ' lies under the pointer: ' + got.map((v) => Math.round(v * 10) / 10).join(', ') + ' px beside it'); for (let i = 0; i < 4; i++) await U.key('Escape', 300);
  }
  // a new zone, drawn from corner to corner on the grass
  await near(40, 40, 40); await U.press('Add zone', 800); const a = { x: 420, y: 330 }, b = { x: 1010, y: 660 }; await P.mouse.move(a.x, a.y); await U.wait(200); await P.mouse.down(); await P.mouse.move(b.x, b.y, { steps: 14 }); await U.wait(400); await U.shot('zone');
  { const g = await U.peek(() => { const o = window.__flow.ghost, p = o.position, s = o.scale; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map((q) => [p.x + q[0] * s.x / 2, 0.085, p.z + q[1] * s.z / 2]); }), S = await scr(g), dist = (p) => Math.round(Math.min(...S.map((q) => Math.hypot(q[0] - p.x, q[1] - p.y)))); U.ok(dist(a) <= 4 && dist(b) <= 45, 'the corner where a new zone was begun lies under the pointer: ' + dist(a) + ' px beside it (the other one goes in whole metres: ' + dist(b) + ')'); }
  await U.key('Escape', 500); await P.mouse.up(); await U.wait(400);
  // a room that is placed on the grass: its middle is under the pointer
  await U.press('Add room', 900); for (let k = 0; k < 9; k++) { const p = await H.scr(75, 75); await P.mouse.move(p.x, Math.min(p.y, 780)); await P.mouse.wheel(0, -240); await U.wait(150); } const c = { x: 760, y: 520 }; await P.mouse.move(c.x - 30, c.y, { steps: 3 }); await P.mouse.move(c.x, c.y, { steps: 3 }); await U.wait(500); await U.shot('room');
  { const g = await U.peek(() => { const p = window.__flow.ghost.position; return [p.x, 0.085, p.z]; }), S = (await scr([g]))[0], d = Math.round(Math.hypot(S[0] - c.x, S[1] - c.y)); U.ok(d <= 4, 'the middle of a room that is placed is under the pointer: ' + d + ' px beside it'); }
  await U.key('Escape', 500);
});
