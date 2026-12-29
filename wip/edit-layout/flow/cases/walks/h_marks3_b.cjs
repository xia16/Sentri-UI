// a room is dragged while a message with Undo still stands at the bottom: only the line about the room is there. A door that was just placed: the line is about the door until the pointer
// moves on to something else, and its name stands outside the wall beside it, not on the pens
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('h_marks3_b', async (U) => { const pg = U.page, zz = (ms) => pg.waitForTimeout(ms);
  await U.farm(); await U.edit();
  // what stands at the bottom of the map: the lines and the messages that can be seen
  const low = () => U.peek(() => { const out = [], u = window.__flow.ui(); if (u.toast) out.push(u.toast.text); const g = document.querySelector('[data-guide]'), s = document.querySelector('[data-seatline]'); if (g && +g.style.opacity && g.innerText.trim()) out.push(g.innerText.trim()); if (s && s.innerText.trim()) out.push(s.innerText.trim()); return out; });
  const pull = async (a, d, shot) => { await pg.mouse.move(a.x, a.y, { steps: 3 }); await zz(100); await pg.mouse.down(); await zz(120); for (let i = 1; i <= 12; i++) { await pg.mouse.move(a.x + d[0] * i / 12, a.y + d[1] * i / 12); await zz(20); } await zz(300); const l = await low(); await U.shot(shot); return l; };
  const toast = () => U.peek(() => (window.__flow.ui().toast || {}).text || ''), room = async (n) => (await U.tags('room')).find((q) => q.text === n);
  // two rooms change places: a message comes. At once the next one is taken
  { const a = await room('Room 1'), c = await room('Room 3'); await pull(a, [c.x - a.x, c.y - a.y], 'first'); await pg.mouse.up(); await zz(1100); const t = await toast(); U.ok(/changed places/.test(t), 'there is a message with Undo: "' + t + '"');
    const b = await room('Gestation 3'), l = await pull(b, [-8, 40], 'held'); U.ok(l.length === 1 && /^Let go| is in the way$/.test(l[0]), 'a room is in the hand, one line stands there: ' + JSON.stringify(l)); await pg.mouse.up(); await U.wait(900); }
  for (let i = 0; i < 4 && (await U.peek(() => window.__flow.hist.past.length)); i++) await U.key('ControlOrMeta+z', 700); await U.key('Escape', 500);
  await U.tag('Room 1', 'room', 2600); await U.press('Add door', 800);
  const w = await U.peek(() => { const f = window.__flow, s = f.flSize(), a = f.flScr(f.flRm(), s.W * 0.72, s.L + 10), b = f.flEl.getBoundingClientRect(); return { x: a.x + b.left, y: a.y + b.top }; });
  await U.hover(w, 500); await U.at(w.x, w.y, 1300); await U.shot('door'); const l = await low(); U.ok(l.length === 1 && /door/i.test(l[0]), 'a door was placed, the line is about it: ' + JSON.stringify(l));
  const q = await U.peek(() => { const f = window.__flow, L = [...f.labels.values()].find((x) => x.kind === 'door' && x.door === f.FL.pk.i), s = f.flSize(), rm = f.flRm(), P = [[0, 0], [s.W, 0], [s.W, s.L], [0, s.L]].map((c) => f.flScr(rm, c[0], c[1])), d = f.flGeom().doors[L.door]; let c = false; for (let i = 0, j = 3; i < 4; j = i++) if ((P[i].y > L.sy) !== (P[j].y > L.sy) && L.sx < (P[j].x - P[i].x) * (L.sy - P[i].y) / (P[j].y - P[i].y) + P[i].x) c = !c; return { in: c, vis: L.vis, at: [Math.round(L.sx), Math.round(L.sy)] }; });
  U.ok(q.vis && !q.in && Math.hypot(q.at[0] + 0 - w.x, 0) < 400, 'its name stands outside the room: ' + JSON.stringify(q) + ' door ' + JSON.stringify([Math.round(w.x), Math.round(w.y)]));
  // on to something else: the line follows
  // (the marks of the devices are away while the door's card is open: on to a wall)
  const dv = await U.peek(() => { const f = window.__flow, s = f.flSize(), a = f.flScr(f.flRm(), s.W + 8, s.L * 0.4), b = f.flEl.getBoundingClientRect(); return { x: a.x + b.left, y: a.y + b.top }; }); await pg.mouse.move(dv.x, dv.y, { steps: 6 }); await U.wait(700); const l2 = await low(); await U.shot('wall'); U.ok(/wall to make the room/.test(l2.join()), 'the pointer moves on to a wall, the line is about that: ' + JSON.stringify(l2));
});
