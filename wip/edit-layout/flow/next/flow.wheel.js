// flow.wheel.js: what the wheel means on the map (round 34). A mouse wheel zooms, turned slowly or fast; two fingers on a trackpad slide the map; a pinch zooms.
// A browser sends the same event for all of them and does not say which it is. So it is read from the first event of a movement and kept until the wheel has
// rested for a quarter of a second: a slow turn no longer slides, a quick swipe no longer changes into a zoom half way.

// what one event says for certain: 'mouse', 'pad' or ''. q: { mode, dx, dy, wd } are deltaMode, deltaX, deltaY and wheelDeltaY, ctrl: a pinch or the Ctrl key. Pure.
function wheelSure(q) {
  const v = Math.abs(q.dy || q.dx), w = Math.abs(q.wd || 0), n = Math.round(v / 4), off = v - 4 * n, tick = w && w % 120 === 0 ? v / (w / 120) : 0;
  // whole lines or pages: only a wheel with notches
  if (q.mode) return 'mouse';
  if (q.dx && q.dy) return 'pad';
  // a Mac tells a notch as a tenth of a line in 1/65536ths: 4.000244140625 pixels, or a multiple of it when it is turned faster. Fingers give whole pixels
  if (n && off > 1e-4 && off < 3e-4 * n + 1e-4) return 'mouse';
  if (q.ctrl) return '';
  // whole notches of 120, each worth 25 pixels or more (100 on Windows, 53 or 120 on Linux). At 40 a notch it can also be fingers on a Mac, that moved 40 pixels
  if (tick >= 25 && tick !== 40) return 'mouse';
  // three to one is how a Mac counts what comes in pixels: a trackpad
  return w && w === 3 * v && !tick ? 'pad' : '';
}
// one event: { zoom: how much nearer or further the camera goes } or { dx, dy: how far the map slides }. W keeps what is known between events; q as above, with t: the
// time of the event in ms. Pure but for W.
function wheelStep(W, q) {
  const v = Math.abs(q.dy || q.dx), gap = W.t == null ? 1e9 : q.t - W.t, sure = wheelSure(q) || (W.lines && !q.mode ? 'pad' : '');
  if (gap > 250 || (W.pinch && !q.ctrl)) {
    // nothing certain: a single step that comes again just as large is a notch (a page that is enlarged in the browser changes the numbers); then what it was
    // the last time; then its size
    if (!sure && !W.was && !q.dx && !q.ctrl && W.n === 1 && v >= 2 && v === W.v) W.was = 'mouse';
    W.kind = q.ctrl ? 'pad' : sure || W.was || (v >= 50 || (q.wd && q.wd % 120 === 0 && v === Math.abs(q.wd) / 3) ? 'mouse' : 'pad');
    W.n = 0;
  }
  W.n++; W.v = v; W.t = q.t; W.pinch = !!q.ctrl; if (q.mode) W.lines = true;
  // (in the middle of a swipe one event can look like a notch by chance: a mouse is only believed at the first)
  if (sure === 'pad' || (sure && W.n === 1)) W.was = sure;
  const px = q.mode === 1 ? v * 33 : q.mode ? v * 300 : v, way = (q.dy || q.dx) < 0 ? -1 : 1;
  if (q.ctrl) return { zoom: Math.exp(way * Math.min(0.2, px * 0.01)) };
  if (W.kind === 'pad') return { dx: -q.dx, dy: -q.dy };
  // turned with Shift held, or a wheel that tilts: sideways
  if (!q.dy) return { dx: -way * Math.max(px, 40 * Math.min(1, gap / 40)), dy: 0 };
  // a notch zooms by 8% at least, however few pixels it counts for; of notches that come close together each does less, so that a quick turn does not run away
  return { zoom: Math.exp(way * Math.min(0.35, Math.max(px * 0.0012, 0.08 * Math.min(1, gap / 40)))) };
}
