const fs = require('fs'); const N = process.argv[2];
let s = fs.readFileSync(N + '/ActLayout3JS.dc.html', 'utf8');
const r = (a, b) => { if (s.indexOf(a) < 0) throw new Error('miss ' + a.slice(0, 90)); s = s.replace(a, b); };
r(`      if (type === 'spaces') return spacesUnit(f.sp || 6);`, `      if (type === 'spaces') return spacesUnit(Math.max(1, Math.min(f.sp || 6, Math.floor(w / 46))));`);
r(`                const yL = sp.wallH + 24, z0 = -L / 2 + 5, us = [];
                for (let i = 0; i < n; i++) us.push(((i + 1) / (n + 1) - 0.5) * W * 0.7);
                const ua = Math.min.apply(null, us) - 18, ub = Math.max.apply(null, us) + 18;
                tube(fg, [ua, yL, z0], [ub, yL, z0], 1.8, M.pipe); rodsAlong(fg, [ua, yL, z0], [ub, yL, z0], yL + 50);
                us.forEach((u) => { tube(fg, [u, yL, z0], [u, yL, z0 + 30], 1.5, M.pipe); const un = drinkerUnit('swing', hs, yL); un.position.set(u, 0, z0 + 30); fg.add(un); });`,
  `                // hung from a pipe over the wall it is on, at its place along that wall (spread along the wall when it has none)
                const yL = sp.wallH + 24, us = [], lim = fr.len / 2 - 24;
                for (let i = 0; i < n; i++) us.push(d.pos != null ? Math.max(-lim, Math.min(lim, uOf(slot, d.pos, fr.len) + (i - (n - 1) / 2) * 40)) : ((i + 1) / (n + 1) - 0.5) * fr.len * 0.7);
                const ua = Math.min.apply(null, us) - 18, ub = Math.max.apply(null, us) + 18, A = at(fr, ua, 3), B = at(fr, ub, 3);
                tube(fg, [A[0], yL, A[1]], [B[0], yL, B[1]], 1.8, M.pipe); rodsAlong(fg, [A[0], yL, A[1]], [B[0], yL, B[1]], yL + 50);
                us.forEach((u) => { const p0 = at(fr, u, 3), p1 = at(fr, u, 33); tube(fg, [p0[0], yL, p0[1]], [p1[0], yL, p1[1]], 1.5, M.pipe); const un = drinkerUnit('swing', hs, yL); un.position.set(p1[0], 0, p1[1]); fg.add(un); });`);
r(`            if (d.pos != null) { const c = uOf(slot, d.pos, fr.len); for (let k = 0; k < n; k++) picked.push(Math.max(-fr.len / 2 + 10, Math.min(fr.len / 2 - 10, c + (k - (n - 1) / 2) * 40))); }`,
  `            if (d.pos != null) {
              const c = uOf(slot, d.pos, fr.len), lim = fr.len / 2 - 10; for (let k = 0; k < n; k++) picked.push(Math.max(-lim, Math.min(lim, c + (k - (n - 1) / 2) * 40)));
              // a drinker put by hand steps clear of a feeder that has grown over it (to the nearer free side, when there is one)
              picked = picked.map((u) => { const e = used[slot].find((q) => q[2] && Math.abs(u - q[0]) < q[1] + 14); if (!e) return u; const ok = [e[0] - e[1] - 14, e[0] + e[1] + 14].filter((v) => v >= -lim && v <= lim); return ok.length ? ok.sort((a, b) => Math.abs(a - u) - Math.abs(b - u))[0] : u; });
            }`);
fs.writeFileSync(N + '/ActLayout3JS.dc.html', s); console.log('ok');
