const P=require('./pp.cjs');const R=String.raw;
P('flow.ed.js',[
[R`return this.fitCam(box, 0.55, 0.9,`, R`return this.fitCam(box, 0.55 + (ed.rot || 0), 0.9,`],
[R`    ed.sel = null; ed.hist = []; ed.fut = []; ed.drag = null;`, R`    { const rm0 = this.flRm(), pp = o.mode !== 'new' && rm0 && rm0.pens.find((q) => q.code === o.code); ed.rot = pp && pp.front ? Math.atan2(pp.front[0], -pp.front[1]) - Math.PI / 2 : 0; }
    ed.sel = null; ed.hist = []; ed.fut = []; ed.drag = null;`],
[R`<div style="padding:2px 6px 8px; font-size:17px; font-weight:600; letter-spacing:-.01em">Parts</div>`, R`<div style="padding:2px 6px 8px; font-size:17px; font-weight:600; letter-spacing:-.01em">Parts</div>`],
]);
