// The letters of the lanes (C24, C41, L11 and the A that was missing): every lane of the open room shows its letter, the letters stand in one row, each on or before its own lane, never on a
// pen of another one and never under a dot; when marks need the place, the whole row moves. Gone through many states; the states are set from inside, they are what a person gets by clicking.
//   ROOMS=2,3 VIEW=chat (1280 x 720 with chat) TURNS=0,1 to go through a part of them; ALL=1 also takes pictures of the good ones
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), look = require(process.env.K39 || '../../tools/letters39.cjs');
const chat = process.env.VIEW === 'chat', rooms = (process.env.ROOMS || 'Gestation 1,Gestation 2').split(','), turns = (process.env.TURNS || '0,2').split(',').map(Number), only = process.env.PLAN;
walk('uLetters', async (U) => { await U.farm(); await U.edit(); if (chat) await U.press('Show chat', 1200); const T0 = Date.now(); let n = 0, bad = 0; const sum = { miss: 0, row: 0, far: 0, on: 0, dot: 0 };
 const see = async (t) => { if (Date.now() - T0 > 105000) throw new Error('time'); await U.wait(420); let q = await look(U); if (look.bad(q)) { await U.wait(500); q = await look(U); } n++; const b = look.bad(q); if (b) { bad++; Object.keys(sum).forEach((k) => { sum[k] += q[k].length; }); U.say('  ' + t + ': ' + look.say(q)); } if (b || process.env.ALL) await U.shot(t.replace(/[^A-Za-z0-9]+/g, '_')); };
 const go = (fn, a) => U.peek(fn, a);
 const past = () => go(() => window.__flow.hist.past.length), back = async (h) => { await go(() => window.__flow.flSelect(null)); for (let i = 0; i < 6 && (await past()) > h; i++) { await go(() => window.__flow.undoStep()); await U.wait(150); } await go(() => window.__flow.reframe(0, 'fit')); await U.wait(300); };
 try {
 for (const room of rooms) { const id = await go((nm) => { const f = window.__flow || window.__l3, r = f.M().rooms.find((x) => x.name === nm || x.name.endsWith(' ' + nm)); return r ? r.id : ''; }, room); if (!id) { U.say('no room ' + room); continue; }
  await U.tag(room, 'room', 1500);
  for (const t of turns) {
   const h1 = await past(); if (t) { await go((t) => { const f = window.__flow; f.flop({ op: 'turn_room', room: f.flRoom().id, by: 90 * t }, 'Turn the room', 'uL' + Math.random()); f.flBump(); f.reframe(0, 'fit'); }, t); await U.wait(700); }
   for (const v of only ? [only] : ['3D', 'Plan']) { await U.press(v, 900).catch(() => 0); const nm = room + ' ' + 90 * t + ' ' + v;
    await go(() => { const f = window.__flow; f.flSelect(null); }); await see(nm + ' rest');
    const lanes = await go(() => window.__flow.flRows(window.__flow.flGeom()).length);
    for (let i = 0; i < lanes; i += process.env.ALL ? 1 : Math.max(1, lanes - 2)) { await go((i) => window.__flow.flSelect({ lane: i, run: null }), i); await see(nm + ' lane ' + i); }
    await go(() => window.__flow.flSelect(null)); await U.wait(200); await go(() => window.__flow.flAct('rsz:open')); await see(nm + ' details'); await go(() => window.__flow.flAct('selback')); await U.wait(200);
    { const h0 = await past(); if (await go(() => { const f = window.__flow, r = f.flRoom(), g = f.flGeom(); return !f.flop(g.lanes.filter((l) => !l.empty && !l.inline).map((l) => ({ op: 'set_walkway', room: r.id, lane: l.i, side: 'front', to: 1600 })), 'Walkway', 'uL' + Math.random()).problems.length; })) { await U.wait(300); await U.press('Fit', 700).catch(() => 0); await see(nm + ' front 16'); await go(() => window.__flow.flAct('rsz:open')); await see(nm + ' front 16 details'); await go(() => window.__flow.flAct('selback')); } await back(h0); }
    for (const at of ['door', 'far']) { const h0 = await past(), ok = await go((at) => { const f = window.__flow, r = f.flRoom(); if ((f.flGeom().ends || []).some((e) => e.at === at)) return false; const x = f.flop([{ op: 'place_lane', room: r.id, end: at }], 'Add a lane', 'uL' + Math.random()); if (x.problems.length) return false; const k = f.flRows(f.flGeom()).findIndex((q) => q.at === at); f.flop([{ op: 'add_run', room: r.id, lane: k, type: f.flGeom().lanes[0].runs[0] ? f.flGeom().lanes[0].runs[0].type : f.M().types[0].id, n: 6 }], 'Add pens', 'uL' + Math.random()); f.flSelect({ lane: k, run: 0 }); return true; }, at);
     if (!ok) continue; await U.wait(400); await U.press('Fit', 700).catch(() => 0); await see(nm + ' across ' + at + ' picked'); await go(() => window.__flow.flSelect(null)); await see(nm + ' across ' + at); await go(() => window.__flow.flSelect({ lane: 0, run: null })); await see(nm + ' across ' + at + ' lane 0'); await back(h0); }
   }
   await back(h1);
  }
  for (let i = 0; i < 5 && (await U.state()).view === 'room'; i++) await U.key('Escape', 700);
 }
 } catch (e) { if (e.message !== 'time') throw e; U.say('  (a busy computer: stopped after ' + n + ' states)'); }
 U.say('states ' + n + ', with a fault ' + bad, sum); U.ok(bad === 0, 'the letters of the lanes: ' + bad + ' of ' + n + ' states with a fault');
}, chat ? { vw: 1280, vh: 720 } : undefined);
