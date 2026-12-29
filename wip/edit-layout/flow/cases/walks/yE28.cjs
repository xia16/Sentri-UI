// E28, E29: "by the door" is by the door. What stands far from the door stays there, in a room that grows and in one with a set size, for a space and for a lane
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const st = () => { const f = window.__flow, r = f.flRoom(), g = f.flGeom(), D = f.Dv().room[r.id]; return { sp: (D.spaces || []).map((s) => [s.name, Math.round(s.u), Math.round(s.v), Math.round(s.sv)]), L: Math.round(f.flSize().L), ends: g.ends.map((e) => [e.at, Math.round(e.v0), Math.round(e.depth), e.n]), lanes: g.lanes.length ? Math.round(g.v0) : null, doors: r.outline ? 'set' : 'grows', spots: (f.FL.spots || []).map((s) => [s.fl, s.q.map(Math.round)]), pens: D.pens.length, out: D.outside || 0 }; };
walk('yE28', async (U) => {
  const click = async (p, ms) => { await U.hover(p, 400); await U.page.mouse.down(); await U.wait(180); await U.page.mouse.up(); await U.wait(ms || 1500); };
  const set = async (sel, v) => { await U.tap(sel, 300); await U.key('Meta+a', 100); await U.type(v, 100); await U.key('Enter', 900); };
  await U.farm(); await U.edit();
  for (const sized of [false, true]) {
    const w = sized ? 'set size: ' : 'grows: '; await U.press('Add room', 1200); if (sized) await U.press('Plan', 1500); await U.at(sized ? 700 : 1000, 760, 2500);
    if (sized) { await U.tap('[data-exact="0"] > button', 700); await set('[data-fl-in="rmw"]', '10'); await set('[data-fl-in="rml"]', '20'); await U.key('Escape', 900); }
    await U.press('Add space', 1200); await U.type('Feed', 60); await U.key('Enter', 900);
    let a = await U.peek(st); const s = a.sp[0]; await U.drag(await U.pt(s[1], s[2]), await U.pt(s[1], sized ? 1800 : 2100), { ms: 1300 }); await U.key('Escape', 1000);
    a = await U.peek(st); U.say(w, a.sp, 'L', a.L); await U.press('Add space', 1200); const o = await U.peek(st), door = o.spots.find((q) => q[0] === 'endrow:door');
    U.ok(door, w + 'a place by the door is offered'); U.ok(o.spots.every((q) => q[1][3] <= a.L + 1 || !sized), w + 'no place runs through the far wall ' + JSON.stringify(o.spots.map((q) => q[1])));
    await U.shot(sized ? '5offer_set' : '1offer'); const c = await U.pt(300, 300); await U.hover(c, 700); await U.shot(sized ? '6lit_set' : '2lit'); await click(c);
    const b = await U.peek(st), n = b.sp.find((q) => q[0] === 'Space'), f = b.sp.find((q) => q[0] === 'Feed'); await U.shot(sized ? '7placed_set' : '3placed');
    U.ok(n && n[2] - n[3] / 2 < 260, w + 'the space stands by the door (' + (n && n[2] - n[3] / 2) + ' cm)'); U.ok(f && Math.abs(f[2] - a.sp[0][2]) < 2, w + 'Feed has not moved (' + a.sp[0][2] + ' > ' + (f && f[2]) + ')'); U.ok(b.L === a.L, w + 'the room is as long as before');
    if (door && n) U.ok(n[2] > door[1][2] && n[2] < door[1][3], w + 'it stands where it was lit ' + JSON.stringify(door[1]));
    await U.key('Escape', 700); await U.key('Escape', 700);
    // deleted again: Feed stays, and Undo brings it back
    const m = await U.pt(n[1], n[2]); await U.hover(m, 200); await click({ x: m.x + 14, y: m.y + 8 }, 900); await U.key('Delete', 1300); let e = await U.peek(st); U.ok(e.sp.length === 1 && Math.abs(e.sp[0][2] - a.sp[0][2]) < 2, w + 'deleted, Feed is still where it was ' + JSON.stringify(e.sp));
    await U.tap('[data-fl="undo"]', 900); await U.tap('[data-fl="undo"]', 900); if ((await U.peek(st)).sp.length > 1) await U.tap('[data-fl="undo"]', 900); e = await U.peek(st); U.ok(e.sp.length === 1 && Math.abs(e.sp[0][2] - a.sp[0][2]) < 2 && e.L === a.L, w + 'Undo: as before'); if (await U.peek(() => !!(window.__flow.FL.sel || window.__flow.FL.pk))) await U.key('Escape', 700);
    // a lane there
    await U.press('Add lane', 1200); await U.shot(sized ? '8lane_set' : '4lane'); await U.tap('[data-fl="endrow:door"]', 1500); await U.press('Gestation stall', 1500); await U.shot(sized ? '9stalls_set' : '4stalls'); e = await U.peek(st);
    U.ok(e.ends[0] && e.ends[0][1] < 260 && Math.abs(e.sp[0][2] - a.sp[0][2]) < 2 && e.L <= a.L, w + 'stalls by the door, Feed as before, the room no longer ' + JSON.stringify([e.ends, e.sp, e.L])); U.ok(!e.out, w + 'nothing outside');
    for (let k = 0; k < 6 && (await U.peek(() => window.__flow.ui().view)) === 'room'; k++) await U.key('Escape', 900);
  }
});
