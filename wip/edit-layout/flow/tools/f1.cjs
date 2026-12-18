const fs=require('fs');const f=process.argv[2]+'/flow.ui.js';let s=fs.readFileSync(f,'utf8');
function rep(a,b){ if(!s.includes(a)) throw new Error('missing: '+a.slice(0,60)); s=s.replace(a,()=>b); }
rep(`const fit = joinAt ? 1 : Math.max(1, Math.floor(this.flFit(g, tg.lane, at0) / pw));
    const n0 = joinAt ? 1 : Math.min(fit, this.FL.lastN || (pw >= 300 ? 1 : 10));`,
`const raw = Math.floor(this.flFit(g, tg.lane, joinAt ? L.end : at0) / pw), fit = Math.max(1, raw);
    const n0 = joinAt ? 1 : Math.min(fit, this.FL.lastN || (pw >= 300 ? 1 : 10));`);
rep(`this.FL.count = { lane: info.lane, run: info.run, n: info.n, fit: fit,`,
`this.FL.count = { lane: info.lane, run: info.run, n: n0, base: Math.max(0, (info.n || n0) - n0), fit: fit, raw: raw,`);
rep(`const cap = 100;
    n = Math.max(1, Math.min(cap, Math.round(n) || 1));`,`const cap = 100 - (c.base || 0);
    n = Math.max(1, Math.min(cap, Math.round(n) || 1));`);
rep(`run: c.run, n: n }); this.sync([r.id]);`,`run: c.run, n: (c.base || 0) + n }); this.sync([r.id]);`);
rep(`if (n >= 1) { if (n > 100) { F.count.txt = '100'; t.value = '100'; this.flMsg('A run is up to 100 pens'); } this.flSetN(n, true); }`,
`if (n >= 1) { const cap = 100 - (F.count.base || 0); if (n > cap) { F.count.txt = String(cap); t.value = String(cap); } this.flSetN(n, true); }`);
rep(`How many?' + (c.fit > 1 ? '<span style="font-size:12px; font-weight:400; color:' + mut + '">up to ' + c.fit + ' fit</span>' : '')`,
`How many' + (c.base ? ' more' : '') + '?' + (c.raw === 0 ? '<span style="font-size:12px; font-weight:400; color:' + mut + '">None fit</span>' : c.fit > 1 ? '<span style="font-size:12px; font-weight:400; color:' + mut + '">up to ' + c.fit + (c.base ? ' more' : '') + ' fit</span>' : '')`);
fs.writeFileSync(f,s);
