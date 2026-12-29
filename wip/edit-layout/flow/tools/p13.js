module.exports=[
["  flEnsure() {\n","  // for the scenario scripts: where a pen is on the screen\n  flPenScreen(code) { const r = this.flRoom(), rm = this.flRm(); if (!r || !rm) return null; const p = (this.Dv().room[r.id].pens || []).find((q) => q.code === code); if (!p) return null; const s = this.flScr(rm, p.u, p.v, 0.4), b = this.flEl.getBoundingClientRect(); return { x: s.x + b.left, y: s.y + b.top }; },\n  flEnsure() {\n    window.__flow = this;\n"],
];
