// a right click in the middle of a drag puts the thing back where it was, as Esc does: a path, a point of it, a room, a zone, a lane, pens, a door, a device. Four ways a hand does it: the right
// button pressed and let go while the left one holds on; in one quick press; the left one let go first; and with a hand that goes on moving
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('q7', async (U) => {
  const T = require('../keys_hand.cjs')(U), K = require('../hold_hand.cjs')(U), H = require('../../tools/farmat.cjs')(U), P = U.page; await U.farm(); await U.edit();
  const WAYS = { 'held on': async (x, y) => { await P.mouse.down({ button: 'right' }); await P.waitForTimeout(90); await P.mouse.up({ button: 'right' }); await P.waitForTimeout(200); await P.mouse.move(x + 14, y + 8, { steps: 3 }); await P.mouse.up(); },
    quick: async () => { await P.mouse.down({ button: 'right' }); await P.mouse.up({ button: 'right' }); await P.mouse.up(); }, 'left first': async () => { await P.mouse.down({ button: 'right' }); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(60); await P.mouse.up({ button: 'right' }); },
    moving: async (x, y) => { await P.mouse.down({ button: 'right' }); await P.mouse.move(x + 24, y + 14, { steps: 5 }); await P.mouse.up({ button: 'right' }); await P.mouse.move(x + 40, y + 20, { steps: 4 }); await P.mouse.up(); },
    'just begun': async (x, y) => { await P.mouse.move(x + 3, y + 2); await P.mouse.down({ button: 'right' }); await P.mouse.up({ button: 'right' }); await P.mouse.move(x + 30, y + 20, { steps: 5 }); await P.mouse.up(); } };
  const both = async (name, at, d, ways) => {
    for (const w of ways || Object.keys(WAYS)) {
      const a = await at(); if (!a) { U.ok(false, name + ': not on the map'); return; } const was = await K.doc(), n0 = await K.past(); await P.mouse.move(a.x, a.y); await U.wait(150); await P.mouse.down(); await P.waitForTimeout(w === 'just begun' ? 60 : 330);
      for (let i = 1; i <= 12; i++) { await P.mouse.move(a.x + d.x * i / 12, a.y + d.y * i / 12); await P.waitForTimeout(20); } await U.wait(200); if (w === 'held on') await U.shot(name.replace(/\W+/g, '_')); const mid = await K.doc();
      await WAYS[w](a.x + d.x, a.y + d.y); await U.wait(900); const now = await K.doc(), n = await K.past(), still = await U.peek(() => { const f = window.__flow, u = f.ui(); return [f.pathDrag && 'path', f.flHeld && 'room', f.pdrag && 'zone', f.FL && f.FL.pull].filter(Boolean).join(); });
      U.ok(now === was && n === n0 && !still, name + ', ' + w + ': it is back where it was' + (now !== was ? ' (moved)' : '') + (n !== n0 ? ' (steps ' + n0 + ' > ' + n + ')' : '') + (still ? ' (still in the hand: ' + still + ')' : '')); void mid;
      if (now !== was || n !== n0) for (let i = 0; i < 4 && (await K.doc()) !== was; i++) await U.key('ControlOrMeta+z', 700);
    }
  };
  const tag = (t, k) => async () => (await U.tags(k)).find((x) => x.text === t); const part = process.env.PART;
  if (part === '3') { // in Plan, and pens that go to another place in their lane
    await U.press('Plan', 1200); await H.draw([[20, 12], [60, 12], [60, 20]]); await U.key('Escape', 400); await both('a path in Plan', () => H.scr(35, 12), { x: 30, y: 60 }, ['held on', 'quick']); /* (past the lower edge of the window) */ await both('a path in Plan, upward', () => H.scr(35, 12), { x: 30, y: -40 }, ['held on', 'quick']); await both('a room in Plan', tag('Quarantine 1', 'room'), { x: -150, y: 40 }, ['held on', 'quick']);
    await U.tag('Gestation 3', 'room', 2400); const g = () => U.peek(() => { const f = window.__flow, L = f.flLane(f.flGeom(), 0); return [(L.u0 + L.u1) / 2, (L.runs[0].v0 + L.runs[0].v1) / 2]; }); const p = await g(); await U.at((await U.pt(p[0], p[1])).x, (await U.pt(p[0], p[1])).y, 900); await both('pens', async () => { const q = await g(); return U.pt(q[0], q[1]); }, { x: 10, y: -160 });
  } else if (part !== '2') {
    await H.draw([[20, 12], [60, 12], [60, 20]]); await U.key('Escape', 400);
    await both('a path', () => H.scr(35, 12), { x: 30, y: 60 }); await H.click(await H.scr(35, 12), 700); await both('a point of a path', async () => (await K.all('[data-ph]', 'data-ph'))[2], { x: 50, y: 30 }); await U.key('Escape', 500);
    await both('a room', tag('Quarantine 1', 'room'), { x: -150, y: 40 }); await both('a zone', tag('Isolation Zone', 'zone'), { x: -120, y: 60 });
  } else {
    await U.tag('Nursery 1', 'room', 2200); await both('a lane', tag('B', 'lane'), { x: 70, y: 0 }); await both('a door', async () => (await U.tags('door'))[0], { x: 40, y: 10 }); await T.rest(); await both('a device', () => K.dev('temp'), { x: 25, y: 60 }); await T.rest();
    await U.tag('B', 'lane', 800); await both('the length of the pens', async () => (await K.dots()).find((q) => /^(pens|deep|wide)$/.test(q.k)), { x: 40, y: -40 });
  }
});
