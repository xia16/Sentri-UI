const H = require('./h.cjs');
const fs = require('fs');
(async () => {
  const ws = fs.readdirSync('../next').filter((f) => /^W_lay_.*\.dc\.html$/.test(f)).map((f) => f.replace('.dc.html', ''));
  for (const w of ws) {
    try { const { page, shot, st, close } = await H.open(w, 'held'); await shot(w.replace('W_', '')); const s = await st(); console.log(w, JSON.stringify(s.lanes), s.sel ? JSON.stringify(s.sel) : '', s.count || ''); await close(); }
    catch (e) { console.log(w, 'ERR', String(e).slice(0, 100)); }
  }
})();
