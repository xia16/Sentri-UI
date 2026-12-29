// case.cjs: builds real barns on the one screen with the mouse and the keyboard, from build plans, and checks what came out.
//   . env; CASES=<plans.json> [ONLY=id,id] [SHARD=0/4] OUT=<dir> node tools/case.cjs
// A plan says what a farmer would do, in order; nothing here reaches past the screen:
//   { id, name, room?: { w, l } (typed as a set size), lanes: [ { at: 'first' | 'right:A' | 'left:A' | 'after:A' | 'cont:A' | 'far' | 'door',
//     like?: 'A', name?, runs: [{ type, n, w?, l?, gap? }], walk?: { left, right, front, back, lanes } (metres), turn?, mirror? } ],
//     doors?: ['right' ...], want: { w?, l?, tol?, lanes: ['A: 10 x 245x580, 120, 10 x 245x580', ...] } }
// Sizes w, l of pens and rooms are metres as typed. want is in cm.
const { hands } = require('./farmer.cjs'), fs = require('fs'), path = require('path');
const all = JSON.parse(fs.readFileSync(process.env.CASES, 'utf8')), only = (process.env.ONLY || '').split(',').filter(Boolean), sh = (process.env.SHARD || '0/1').split('/').map(Number);
const list = all.filter((c) => !only.length || only.includes(c.id)).filter((c, i) => i % sh[1] === sh[0]);
async function build(U, c) {
  const set = async (k, v, ms) => { const s = '[data-fl-in="' + k + '"]'; await U.exact(s); if (!(await U.has(s))) throw new Error('no field ' + k); await U.tap(s, 200); await U.type(String(v), 60); await U.key('Enter', ms || 420); };
  const back = async (sel) => U.tap('[data-fl="' + sel + '"]', 400), lane = (j) => U.peek((j) => { const f = window.__flow; return f.flRows(f.flGeom())[j].name; }, j);
  await U.press('Add room', 700); await U.at(1010, 760, 2300); await U.type(c.name, 60); await U.key('Enter', 420);
  if (process.env.SIZE === 'first' && c.want && c.want.w && c.want.l) c.room = { w: +(c.want.w / 100).toFixed(2), l: +(c.want.l / 100).toFixed(2) };
  if (c.room) { await set('rmw', c.room.w); await set('rml', c.room.l, 700); }
  for (let j = 0; j < c.lanes.length; j++) {
    const L = c.lanes[j], a = L.at.split(':'), said = (nm) => ((c.want.lanes || []).find((x) => x.indexOf(nm + ':') === 0) || nm + ': ' + nm).slice(nm.length + 1);
    // the same lane again, beside the one whose card is open: one press
    if (L.like && a[0] === 'right' && !L.name && said(a[1]) === said(L.like) && process.env.DUP !== '0' && (await U.has('[data-fl="duplane"]')) && (await U.peek(() => { const f = window.__flow, q = f.FL.sel; return q ? f.flGeom().lanes[q.lane].name : ''; })) === a[1]) { await U.tap('[data-fl="duplane"]', 900); U.dups = (U.dups || 0) + 1; continue; }
    if (a[0] === 'first') await U.press('Add the first lane', 900);
    else {
      await U.press('Add lane', 1100);
      const R = (await U.peek(() => { const f = window.__flow, g = f.flGeom(); return f.flRows(g).map((l) => l.name); })), i = R.indexOf(a[1]);
      const sel = a[0] === 'far' ? 'endrow:far' : a[0] === 'door' ? 'endrow:door' : 'spot:' + i + ':' + (a[0] === 'right' ? 'right' : a[0] === 'left' ? 'left' : 'in');
      if (!(await U.has('[data-fl="' + sel + '"]'))) throw new Error('no spot ' + sel + ' for lane ' + L.at + ' (' + (await U.buttons()).filter((b) => /\[(spot|endrow|wider)/.test(b)).map((b) => b.replace(/.*\[/, '[')).join(' ') + ')');
      await U.tap('[data-fl="' + sel + '"]', 1000);
      if (a[0] === 'cont') await U.press('Continue lane ' + a[1], 700); else if (a[0] === 'after' && (await U.has('[data-fl="newin"]'))) await U.tap('[data-fl="newin"]', 700);
    }
    if (L.name && a[0] !== 'cont') { await set('name', L.name, 500); }
    if (L.like) { // the lane the card offers when it is the same one again, else the lane by its name
      const wantR = c.want.lanes.find((x) => x.indexOf(L.like + ':') === 0).slice(3), same = c.want.lanes.filter((x) => x.slice(3) === wantR).map((x) => x.split(':')[0]); let hit = null;
      for (const nm of same) if (!hit) { const l = U.A.getByRole('button', { name: new RegExp('^Same as lane ' + nm + '(\\b|$)') }).first(); if (await l.isVisible().catch(() => false)) hit = nm; }
      if (!hit) throw new Error('no Same as lane ' + same.join('/')); await U.press('Same as lane ' + hit, 800); }
    for (const q of (L.runs || [])) {
      // (a space is no pen: from the bar, at the end of the lane that is open)
      if (q.type === 'Space') { const at = (await U.state()).sel.lane; await U.press('Add space', 900); await U.tap('[data-fl="stat:' + at + '"]', 900); await U.type(q.name || 'Store', 60); await U.key('Enter', 450); const k = (await U.state()).sel.run; if (q.w) await set('pz:w:' + k, q.w); if (q.l) await set('pz:l:' + k, q.l); if (q.gap != null) await set('gw:' + k, q.gap); continue; }
      if (!(await U.has('[data-pre]')) && (await U.find('Add pens'))) await U.press('Add pens', 500);
      // the row in the picker with this name and size when there is one, or the stock pen with this name
      // (the list is folded by stage: the group that has this pen is opened first)
      { const h = U.A.locator('[data-has][aria-expanded="false"]'); for (let i = 0; i < await h.count(); i++) if (((await h.nth(i).getAttribute('data-has')) || '').split('|').includes(q.type)) { const gb = await U.locBox(h.nth(i)); await U.at(gb.x + gb.width / 2, gb.y + gb.height / 2, 350); break; } }
      const cand = await U.peek((nm) => Array.from(document.querySelectorAll('[data-pre]')).map((e, i) => ({ i: i, t: (e.textContent || '').trim() })).filter((x) => x.t.indexOf(nm) === 0), q.type), size = q.w + ' × ' + q.l;
      if (!cand.length) throw new Error('no pen called ' + q.type); const hit = cand.find((x) => x.t.indexOf(size) >= 0) || cand[cand.length - 1], pb = await U.locBox(U.A.locator('[data-pre]').nth(hit.i));
      U.log.push(q.type); await U.at(pb.x + pb.width / 2, pb.y + pb.height / 2, 700); await U.type(String(q.n), 60); await U.key('Enter', 450);
      const k = (await U.state()).sel.run;
      if (q.w) await set('pz:w:' + k, q.w); if (q.l) await set('pz:l:' + k, q.l); if (q.gap != null) await set('gw:' + ((await U.state()).sel.run), q.gap);
    }
    if (L.mirror) await U.press('Mirrored pairs', 450);
    if (L.walk && process.env.WALK === 'card') { for (const s of ['left', 'front', 'right', 'back', 'lanes']) if (L.walk[s] != null) await set('wk:' + s, L.walk[s]); }
    if (L.turn) await U.press('Turn the pens around', 500);
    if (L.face && process.env.WALK === 'card' && (await U.find('Turn the pens around')) && (await U.peek((i) => { const f = window.__flow, L = f.flGeom().lanes[i]; return L ? (L.face > 0 ? 'right' : 'left') : ''; }, j)) !== L.face) await U.press('Turn the pens around', 500);
  }
  // what stands inside a pen: stalls along a wall, areas of its floor (parts: { kind, at: [x, z] in m from the pen's middle, x along the lane, z toward its front, name, w, l in m, fence, n })
  for (let j = 0; j < c.lanes.length; j++) for (let k = 0; k < (c.lanes[j].runs || []).length; k++) {
    const R = c.lanes[j].runs[k]; if (!R.parts) continue;
    for (let e = 0; e < 3 && (await U.peek(() => !!window.__flow.FL.sel || !!window.__flow.FL.pk)); e++) await U.key('Escape', 700);
    const nm = await lane(j), t = (await U.tags('lane')).find((q) => q.text === nm); if (!t) throw new Error('no letter ' + nm); await U.at(t.x, t.y, 800);
    await U.tap('[data-fl="ed:edit:' + k + '"]', 1900); const pg = U.page, b = await (await U.A.frameElement()).boundingBox();
    const scr = (x, z) => U.peek((q) => { const f = window.__flow, g = f.flE.group.position, s = f.flS(new f.T.Vector3(g.x + q[0], 0.06, g.z + q[1])), v = f.flEl.getBoundingClientRect(); return [s.x + v.left, s.y + v.top, innerWidth]; }, [x, z]).then((p) => [b.x + p[0] * b.width / p[2], b.y + p[1] * b.width / p[2]]);
    const drag = async (a, z) => { await pg.mouse.move(a[0], a[1]); await pg.mouse.down(); await pg.mouse.move((a[0] + z[0]) / 2, (a[1] + z[1]) / 2, { steps: 5 }); await pg.mouse.move(z[0], z[1], { steps: 7 }); await U.wait(120); await pg.mouse.up(); await U.wait(900); U.drags = (U.drags || 0) + 1; };
    for (const q of R.parts) {
      if (!(await U.has('[data-edpart]'))) await U.tap('[data-fl="ed:addpart"]', 300);
      const h = await U.A.locator('[data-edpart="' + q.kind + '"]').boundingBox(); await drag([h.x + 60, h.y + h.height / 2], await scr(q.at[0], q.at[1]));
      if (q.name) await set('edarea', q.name); if (q.kind === 'stalls' && q.w) await set('edp-w', Math.round(q.w * 100)); if (q.kind === 'stalls') { await set('edbn', q.n); }
      if (q.kind === 'area') { const nb = q.n > 1 ? q.n : 1, bw = q.fence === 'open' || q.w >= q.l; await set('edp-w', Math.round(q.w * 100 / (bw ? nb : 1))); await set('edp-l', Math.round(q.l * 100 / (bw ? 1 : nb))); if (q.fence && q.fence !== 'all') await U.press(q.fence === 'open' ? 'One side open' : 'None', 300); if (q.n) await set('edbay', q.n);
        const now = await U.peek(() => { const e = window.__flow.FL.ed; return e.parts[e.sel].opt; }); if (Math.hypot(now.x / 100 - q.at[0], now.z / 100 - q.at[1]) > 0.35) await drag(await scr(now.x / 100, now.z / 100), await scr(q.at[0], q.at[1])); }
      await U.tap('[data-fl="ed:back"]', 400);
    }
    const got = await U.peek(() => window.__flow.FL.ed.parts.filter((p) => p.kind === 'area' || p.kind === 'stalls').map((p) => (p.kind === 'area' ? [p.opt.name, p.opt.w, p.opt.l, p.opt.x, p.opt.z] : ['stalls', p.n]))); (c.gotParts = c.gotParts || []).push(...got);
    R.parts.forEach((q, i) => { const g = got[got.length - R.parts.length + i]; if (!g || (q.kind === 'stalls' ? g[1] !== q.n : Math.abs(g[1] - q.w * 100) > 10 || Math.abs(g[2] - q.l * 100) > 10 || Math.hypot(g[3] / 100 - q.at[0], g[4] / 100 - q.at[1]) > 0.6)) (c.badParts = c.badParts || []).push((q.name || q.kind) + ' ' + JSON.stringify(g)); });
    await U.tap('[data-fl="ed:save"]', 1500); if (await U.has('[data-fl="ed:one"]')) await U.tap(R.only ? '[data-fl="ed:one"]' : '[data-fl="ed:all"]', 1500);
  }
  // then only what is not right yet: a walkway is clicked on the floor and its width typed; one that is not there (0) from the lane's card
  if (process.env.WALK !== 'card') {
    const pickLane = async (j) => {
      const nm = await lane(j), t = (await U.tags('lane')).find((q) => q.text === nm); if (t) return U.at(t.x, t.y, 700);
      const p = await U.peek((j) => { const f = window.__flow, L = f.flLane(f.flGeom(), j), u = L.runs[0], q = L.row ? f.flUV(f.flGeom(), L, L.um, u.v0 + u.w / 2) : [L.um, u.v0 + u.w / 2], s = f.flScr(f.flRm(), q[0], q[1], 0), e = f.flEl.getBoundingClientRect(); return [s.x + e.left, s.y + e.top, innerWidth]; }, j), b = await (await U.A.frameElement()).boundingBox(); return U.at(b.x + p[0] * b.width / p[2], b.y + p[1] * b.width / p[2], 700);
    };
    const up = async () => { for (let k = 0; k < 3; k++) { const s = await U.state(); if (!s.sel && !(await U.peek(() => window.__flow.FL.pk))) return; await U.key('Escape', 700); } };
    const cur = (j) => U.peek((j) => { const f = window.__flow, g = f.flGeom(), L = f.flLane(g, j); return { w: f.flWalks(g, j).map((x) => ({ side: x.side, cm: x.cm })), face: g.lanes[j] ? (f.flLaneFront ? f.flLaneFront(g, j) : 0) : 0 }; }, j);
    const spot = (j, side, k) => U.peek((a) => { const f = window.__flow, rm = f.flRm(), g = f.flGeom(), x0 = f.flWalks(g, a[0]).find((q) => q.side === a[1]), W = f.flSize(f.flRoom(), g).W, x = a[0] < g.lanes.length && (a[1] === 'front' || a[1] === 'back') && f.flWalkList(g).some((o) => o.pk.all && o.pk.side === a[1]) ? { q: [0, W, x0.q[2], x0.q[3]] } : x0, t = [0.5, 0.35, 0.65, 0.2, 0.8, 0.1][a[2] % 6], d = [0.5, 0.2, 0.8][Math.floor(a[2] / 6)], q = x.q, al = q[3] - q[2] > q[1] - q[0], s = f.flScr(rm, al ? q[0] + (q[1] - q[0]) * d : q[0] + (q[1] - q[0]) * t, al ? q[2] + (q[3] - q[2]) * t : q[2] + (q[3] - q[2]) * d, 0), e = f.flEl.getBoundingClientRect(), w = innerWidth, el = document.elementFromPoint(s.x + e.left, s.y + e.top); return { x: s.x + e.left, y: s.y + e.top, w: w, free: !!el && el.tagName === 'CANVAS' && s.x > 90 && s.y > 90 }; }, [j, side, k]);
    // the room's real size first (SIZE=first: before any lane), then the door wall's walkway in the same card
    const W = c.want || {}, sz = await U.peek(() => { const s = window.__flow.flSize(); return [s.W, s.L]; }), fr = c.lanes.map((L) => L.walk && L.walk.front).filter((x) => x != null);
    if ((W.w && Math.abs(sz[0] - W.w) > 10) || (W.l && Math.abs(sz[1] - W.l) > 10)) {
      await up(); await U.press('Room details', 600);
      if (W.w && Math.abs(sz[0] - W.w) > 10) await set('rmw', +(W.w / 100).toFixed(2)); if (W.l && Math.abs(sz[1] - W.l) > 10) await set('rml', +(W.l / 100).toFixed(2));
      if (fr.length === 1 && c.lanes[0].walk.front != null && (await U.exact('[data-fl-in="dw"]'), true) && (await U.peek(() => { const e = document.querySelector('[data-fl-in="dw"]'); return e && e.value; })) !== String(+(+c.lanes[0].walk.front).toFixed(1)) && (await U.peek(() => !!document.querySelector('[data-fl-in="dw"]')))) await set('dw', c.lanes[0].walk.front);
      await up();
    }
    for (let j = 0; j < c.lanes.length; j++) for (const side of ['left', 'front', 'lanes', 'right', 'back']) {
      const L = c.lanes[j]; if (!L.walk || L.walk[side] == null) continue;
      const want = Math.round(L.walk[side] * 100), now = (await cur(j)).w.find((x) => x.side === side); if (!now || Math.abs(now.cm - want) <= 5) continue;
      await up(); let done = false;
      // (lanes that do not start on one line: from each lane's own card)
      if (now.cm >= 30 && !(side === 'front' && c.lanes.filter((q) => q.walk && q.walk.front != null).length > 1)) for (let k = 0; k < 18 && !done; k++) {
        const p = await spot(j, side, k); if (!p.free) continue; const b = await (await U.A.frameElement()).boundingBox(); await U.at(b.x + p.x * b.width / p.w, b.y + p.y * b.width / p.w, 600);
        const pk = await U.peek((a) => { const f = window.__flow, g = f.flGeom(), w = f.FL.pk && f.flWalkOf(g, f.FL.pk), t = f.flWalks(g, a[0]).find((x) => x.side === a[1]); return w && t && (a[1] === 'left' || a[1] === 'right') && Math.abs(w.q[0] + w.q[1] - t.q[0] - t.q[1]) > 20 ? null : w; }, [j, side]); if (pk && Math.abs(pk.cm - now.cm) < 2) { await set('ww', L.walk[side]); done = true; } else await up();
      }
      if (!done) { await pickLane(j); await set('wk:' + side, L.walk[side]); }
      if (process.env.TRACE) console.log('  lane', j + 1, side, want, 'was', now.cm, done ? 'floor' : 'card', '->', JSON.stringify(await U.peek(() => { const f = window.__flow, g = f.flGeom(), r = f.flRoom(); return [g.W, g.dW, (r.outline || [[], [], [0]])[2][0], r.aisle, f.flRows(g).map((l, i) => f.flWalks(g, i).filter((x) => x.side === 'left' || x.side === 'right').map((x) => x.cm).join('/')).join(' ')]; })));
    }
    for (let j = 0; j < c.lanes.length; j++) { const L = c.lanes[j]; if (!L.face || ((await cur(j)).face > 0 ? 'right' : 'left') === L.face) continue; await up(); await pickLane(j); if (await U.find('Turn the pens around')) await U.press('Turn the pens around', 500); }
  }
  for (const d of (c.doors || [])) { await U.press('Add door', 700); const b = await U.peek((d) => { const f = window.__flow, g = f.flGeom(), s = f.flSize(), rm = f.flRm(), at = { left: [0, s.L / 2], right: [s.W, s.L / 2], back: [s.W / 2, s.L], front: [s.W / 2, 0] }[d], q = f.flScr(rm, at[0], at[1], 0), e = f.flEl.getBoundingClientRect(); return [q.x + e.left, q.y + e.top]; }, d); const p = await U.pt(0, 0); await U.at(b[0] + 0, b[1] + 0, 700); void p; }
}
const strip = (l) => l.name + ': ' + l.runs.map((u) => (u.gap >= 40 ? u.gap + ', ' : '') + u.n + ' x ' + u.w + 'x' + u.d).join(', ');
(async () => {
  const out = [];
  for (const c of list) {
    const t0 = Date.now(), U = await hands('c_' + c.id, {}), r = { id: c.id, ok: false, bad: [] };
    try {
      await U.farm(); await U.edit(); U.zero(); await build(U, c); Object.assign(r, U.cost()); await U.wait(500);
      const s = await U.peek(() => { const f = window.__flow, g = f.flGeom(), r = f.flRoom(), z = f.flSize(r, g), dv = f.Dv().room[r.id]; return { w: z.W, l: z.L, rows: f.flRows(g).map((l) => ({ name: l.name, runs: l.runs.map((u) => ({ gap: u.gap || 0, n: u.n, w: u.w, d: u.d })) })), outside: dv.pens.filter((p) => p.outside).length, overlap: dv.pens.filter((p) => p.overlap).length, msg: f.FL.msg || '', doors: g.doors.map((d) => d.side) }; });
      r.got = { w: s.w, l: s.l, lanes: s.rows.map(strip) };
      r.walks = await U.peek(() => { const f = window.__flow, g = f.flGeom(), r = f.flRoom(); return { aisle: r.aisle, base: r.base, w: f.flRows(g).map((l, i) => l.name + ' ' + f.flWalks(g, i).map((x) => x.side + ' ' + x.cm).join(', ')) }; });
      const seen = await U.peek(() => { const f = window.__flow, g = f.flGeom(); return f.flRows(g).map((l, i) => f.flWalks(g, i).map((x) => [x.side, x.cm])); });
      c.lanes.forEach((L, j) => { for (const k of Object.keys(L.walk || {})) { const now = (seen[j] || []).find((x) => x[0] === k), want = Math.round(L.walk[k] * 100); if (now && Math.abs(now[1] - want) > 15) r.bad.push('walkway ' + k + ' of lane ' + (j + 1) + ' ' + now[1] + ', real ' + want); } });
      const w = c.want || {}, tol = w.tol || 15;
      if (w.w && Math.abs(w.w - s.w) > tol) r.bad.push('width ' + s.w + ', real ' + w.w); if (w.l && Math.abs(w.l - s.l) > tol) r.bad.push('length ' + s.l + ', real ' + w.l);
      // the same words, and every number within 5 cm (a walkway is kept to 10 cm)
      const like = (a, b) => { const n = /\d+/g, A = String(a).match(n) || [], B = String(b).match(n) || []; return String(a).replace(n, '#') === String(b).replace(n, '#') && A.every((v, k) => Math.abs(v - B[k]) <= 5); };
      (w.lanes || []).forEach((x, i) => { if (!like(x, r.got.lanes[i])) r.bad.push('lane ' + (r.got.lanes[i] || 'missing') + ', real ' + x); });
      (c.badParts || []).forEach((q) => r.bad.push('part ' + q));
      if (s.outside || s.overlap) r.bad.push(s.outside + ' pens outside, ' + s.overlap + ' on another'); if (/needs|must|not |No room|way/.test(s.msg)) r.bad.push('message: ' + s.msg);
      if (U.errs.length) r.bad.push('page error ' + U.errs[0]); r.ok = !r.bad.length;
    } catch (e) { Object.assign(r, U.cost()); r.bad.push('STUCK ' + String(e.message || e).slice(0, 260) + ' | after ' + U.log.slice(-4).join(' > ')); }
    await U.page.screenshot({ path: path.join(process.env.OUT, 'c_' + c.id + '.png') }).catch(() => {});
    await U.close(); r.s = Math.round((Date.now() - t0) / 1000); out.push(r);
    console.log((r.ok ? 'ok   ' : 'FAIL ') + c.id + ' | ' + r.clicks + ' clicks ' + r.keys + ' keys | ' + r.s + ' s' + (r.bad.length ? ' | ' + r.bad.join(' ; ') : ''));
  }
  fs.writeFileSync(path.join(process.env.OUT, 'result_' + sh[0] + '.json'), JSON.stringify(out, null, 1)); process.exit(0);
})();
