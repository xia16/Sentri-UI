// flow.edge.js: the map goes along (round 32). A room, a zone or the outline of a new one is held near the edge of the view: the map moves on that way
// for as long as it is held there, and what is held stays under the hand. So a building can go where the ground is not on the screen yet.

// how fast the map moves, in pixels a frame: [x, y], or null in the middle of the view. x, y: the pointer in the view; W, H: its size; I: how far the bars reach
// into it { t, b, l, r }; past: which edges count (a side the thing was picked up at counts only once the pointer has been away from it). Pure.
function edgeRun(x, y, W, H, I, past) {
  const Z = 46, one = (v) => Math.max(0, Math.min(1, v)), f = (v) => (v <= 0 ? 0 : 1.5 + 5.5 * one(v / Z)), l = past.l ? f(I.l + Z - x) : 0, r = past.r ? f(x - (W - I.r - Z)) : 0, t = past.t ? f(I.t + Z - y) : 0, b = past.b ? f(y - (H - I.b - Z)) : 0;
  return l || r || t || b ? [l - r, t - b] : null;
}
Object.assign(Component.prototype, {
  edgeGo(e, d, now, move) {
    const c = this.renderer.domElement.getBoundingClientRect(), I = { t: 72, b: 0, l: 0, r: 0 }, x = e.clientX - c.left, y = e.clientY - c.top, P = d.edge = d.edge || { past: {} }, Z = 46;
    if (x > I.l + Z) P.past.l = true; if (x < c.width - I.r - Z) P.past.r = true; if (y > I.t + Z) P.past.t = true; if (y < c.height - I.b - Z) P.past.b = true;
    P.e = { clientX: e.clientX, clientY: e.clientY, target: e.target, button: e.button, buttons: e.buttons, shiftKey: e.shiftKey, altKey: e.altKey, preventDefault() {}, stopPropagation() {} };
    if (P.on || !edgeRun(x, y, c.width, c.height, I, P.past)) return; P.on = true; let t0 = performance.now();
    // (Undo goes back to the view from before the map went along)
    if (!P.ran) { P.ran = true; this.egCam = this.histCam ? this.histCam() : null; }
    const step = () => {
      const q = now() === d && this.alive && P.e, v = q && edgeRun(q.clientX - c.left, q.clientY - c.top, c.width, c.height, I, P.past); if (!v) { P.on = false; return; }
      const t = performance.now(), k = Math.min(2, (t - t0) / 16.7); t0 = t; this.panBy(v[0] * k, v[1] * k); this.applyCam(); this.camera.updateMatrixWorld(); move(q); P.on = true; requestAnimationFrame(step);
    }; requestAnimationFrame(step);
  }
});
