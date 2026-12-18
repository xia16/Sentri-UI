const P=require('./pp.cjs');const R=String.raw;
P('flow.ed.js',[
[R`    const c = bx.getCenter(new this.T.Vector3()), top = this.flS(new this.T.Vector3(c.x, bx.max.y, c.z)), bot = this.flS(new this.T.Vector3(c.x, bx.min.y, c.z));
    return { x: top.x, y: top.y, yb: bot.y };
  },`,
R`    const c = bx.getCenter(new this.T.Vector3()), top = this.flS(new this.T.Vector3(c.x, bx.max.y, c.z)), bot = this.flS(new this.T.Vector3(c.x, bx.min.y, c.z));
    return { x: top.x, y: top.y, yb: bot.y, box: this.flEdScrBox(bx) };
  },
  // the screen rectangle of a 3D box
  flEdScrBox(bx) {
    const T = this.T; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    [bx.min.x, bx.max.x].forEach((X) => [bx.min.y, bx.max.y].forEach((Y) => [bx.min.z, bx.max.z].forEach((Z) => { const s = this.flS(new T.Vector3(X, Y, Z)); x0 = Math.min(x0, s.x); x1 = Math.max(x1, s.x); y0 = Math.min(y0, s.y); y1 = Math.max(y1, s.y); })));
    return { x0: x0, x1: x1, y0: y0, y1: y1 };
  },
  // the bar of a picked part: beside it, on the side where it covers the least
  flEdBarAt(bp, w, h, skip) {
    const E = this.flE, ed = this.FL.ed, T = this.T, fr = { x0: 262, x1: this.W - 376 - 8, y0: 84, y1: this.H - 16 }, others = [];
    E.group.updateMatrixWorld(true);
    ed.parts.forEach((p, i) => { if (i === skip) return; const o = this.flEdObj(i); if (!o) return; const b = new T.Box3().setFromObject(o); if (!b.isEmpty()) others.push(this.flEdScrBox(b)); });
    const bb = bp.box, cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2;
    const cands = [{ x: bb.x1 + 10, y: cy - h / 2 }, { x: bb.x0 - 10 - w, y: cy - h / 2 }, { x: cx - w / 2, y: bb.y1 + 10 }, { x: cx - w / 2, y: bb.y0 - 10 - h }];
    const ov = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
    let best = null;
    cands.forEach((c, i) => {
      const x = Math.max(fr.x0, Math.min(fr.x1 - w, c.x)), y = Math.max(fr.y0, Math.min(fr.y1 - h, c.y)), r = { x0: x, x1: x + w, y0: y, y1: y + h };
      let s = ov(r, bb) * 3 + i * 40 + Math.abs(x - c.x) * 60 + Math.abs(y - c.y) * 60;
      others.forEach((o) => { s += ov(r, o); });
      if (!best || s < best.s) best = { x: x, y: y, s: s };
    });
    return best;
  },`],
[R`      const wBar = p0.kind === 'stalls' ? 330 : 236, lx = Math.max(262, Math.min(this.W - 376 - wBar - 8, bp.x - wBar / 2)), ty = bp.y - 62 < 84 ? Math.min(bp.yb + 12, this.H - 80) : bp.y - 62;
      out.push(card('left:' + Math.round(lx) + 'px; top:' + Math.round(ty) + 'px; height:52px;`,
R`      const wBar = p0.kind === 'stalls' ? 330 : heat ? 290 : 236, at = this.flEdBarAt(bp, wBar, 52, ed.sel), lx = at.x, ty = at.y;
      out.push(card('left:' + Math.round(lx) + 'px; top:' + Math.round(ty) + 'px; height:52px;`],
]);
