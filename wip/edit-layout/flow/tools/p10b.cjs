const fs = require('fs'); const N = process.argv[2];
const edit = (file, pairs) => { let s = fs.readFileSync(N + '/' + file, 'utf8'); pairs.forEach(([a, b]) => { if (s.indexOf(a) < 0) throw new Error(file + ' miss ' + a.slice(0, 80)); s = s.replace(a, b); }); fs.writeFileSync(N + '/' + file, s); };
edit('flow.drag3d.js', [
  [`// nearest wall. Over a drop spot it glides down onto the spot and becomes the part (what it moves aside shows as before).`,
   `// nearest wall. Over a drop spot it glides to where the part will stand, held a little above it until you let go (what it
// moves aside shows as before); let go and it is the part.`],
  [`      if (fit) { E.group.updateMatrixWorld(true); const c = E.group.worldToLocal(new T.Box3().setFromObject(fit).getCenter(new T.Vector3())); d.gh3 = { x: c.x, z: c.z, y: 0, r: turn ? this.flEdWallRy(d.snap.at) - r0 : 0, snap: true, i: i }; return; }`,
   `      if (fit) { E.group.updateMatrixWorld(true); const c = E.group.worldToLocal(new T.Box3().setFromObject(fit).getCenter(new T.Vector3())); fit.visible = false; this.dirty = true; d.gh3 = { x: c.x, z: c.z, y: 0.06, r: turn ? this.flEdWallRy(d.snap.at) - r0 : 0, snap: true, i: i }; return; }`],
  [`  // each frame while a part is held: the model glides to where it should be; on a spot, once there, the part itself shows`,
   `  // each frame while a part is held: the model glides to where it should be (the part's own model in the pen stays hidden)`],
  [`    const left = Math.abs(goal.x - a.x) + Math.abs(goal.z - a.z) + Math.abs(goal.y - a.y), there = goal.snap && left < 0.012 && Math.abs(dr) < 0.04;
    if (left + Math.abs(dr) > 0.002) this.dirty = true;
    if (goal.snap && E.b) { const fit = this.flEdFitOf(E.b, d.parts, goal.i); if (fit && fit.visible !== there) { fit.visible = there; this.dirty = true; } }
    if (G.g.visible !== !there) { G.g.visible = !there; this.dirty = true; }`,
   `    if (Math.abs(goal.x - a.x) + Math.abs(goal.z - a.z) + Math.abs(goal.y - a.y) + Math.abs(dr) > 0.002) this.dirty = true;
    if (goal.snap && E.b) { const fit = this.flEdFitOf(E.b, d.parts, goal.i); if (fit && fit.visible) { fit.visible = false; this.dirty = true; } }
    if (!G.g.visible) { G.g.visible = true; this.dirty = true; }`]
]);
console.log('ok');
