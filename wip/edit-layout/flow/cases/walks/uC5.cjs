// C5 with L20 and C6: a room put down behind the farm stands where it was put, in the zone it stands on or that is open; the other zone makes way or the room goes a few metres aside, and that is said.
// PART: back (behind Gestation 2), edge (over the back edge of the zone, C6), sec (Add room in the section Gestation), first (Add section there, Add the first room), grass (Production Zone 1 open, on the grass behind it, L20)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const P = { back: [565, 250], edge: [540, 210], sec: null, first: null, grass: [700, 210] };
const PART = process.env.PART || 'back';
walk('uC5_' + PART, async (U) => { const H = require(process.env.FLOW + '/cases/zone_hand.cjs')(U); await U.farm(); await U.edit(); let own = '', sec = '';
  if (PART === 'sec') { await U.tag('Gestation', 'sec', 1800); own = 'Production Zone 1'; sec = 'Gestation'; } if (PART === 'grass' || PART === 'first') { await U.tag('Production Zone 1', 'zone', 1800); own = 'Production Zone 1'; }
  const s0 = await H.st(); let at = P[PART] && { x: P[PART][0], y: P[PART][1] };
  if (PART === 'first') { await U.press('Add section', 1000); at = await H.pt(33.6, -49); await U.hover(at, 800); await U.shot('0section'); await H.click(at, 2200); await U.key('Enter', 1200); sec = (await H.st()).at[2]; U.say('section', sec); await U.shot('1empty'); await U.press('Add the first room', 3000); }
  else { await U.press('Add room', 1100); if (PART === 'sec') at = await H.pt(33.6, -50); await U.hover({ x: at.x + 9, y: at.y + 6 }, 200); await U.hover(at, 900); const g = await U.peek(() => { const f = window.__flow, t = [...f.labels.values()].find((l) => l.kind === 'ghost' && l.el && l.el.isConnected); return f.ghostAt && { x: f.ghostAt.x, z: f.ghostAt.z, t: t && t.el.textContent }; }); U.say('outline', g); await U.shot('1outline'); await H.click(at, 3000); at = g; }
  await U.shot('2made'); U.say('said', (await H.st()).toast); await H.farm(); await U.shot('3farm'); const s1 = await H.clear(PART), r = s1.rooms.find((x) => !s0.rooms.some((y) => y.n === x.n)); U.say('new', r); U.ok(!!r, 'the room is there'); if (at.t) U.ok(Math.hypot(r.b[0] - at.x, r.b[1] - at.z) <= 5.1, 'it stands where it was put, or up to 5 m beside it: ' + r.b + ' for ' + at.x + ' ' + at.z);
  U.ok(r.zone === (own || 'Production Zone 1'), 'its zone: ' + r.zone); if (sec) U.ok(r.sec === sec, 'its section: ' + r.sec); await U.press('Plan', 1500); await U.shot('4plan');
  if (PART !== 'first') await H.undo(s0, s1);
});
