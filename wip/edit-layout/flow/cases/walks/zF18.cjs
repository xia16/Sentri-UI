// F18: picking pens for the heat lamps ends when one leaves the room, whichever way, and what was picked can be had back. (round 42)
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('zF18', async (U) => {
  const V = require(process.env.FLOW + '/tools/viewhands.cjs')(U), st = () => U.peek(() => { const f = window.__l3, u = f.ui(), O = f.ovS(); return { at: u.view + ':' + u.roomId, plan: !!u.plan, on: O.picking ? 'lamps' : O.selecting ? 'select' : '', picked: (O.picked || []).join(' '), psel: (u.psel || []).join(' '), msg: u.toast ? u.toast.text : '' }; });
  const ctl = () => U.peek(() => !!document.querySelector('[data-a="vw:toPlan"]')), lamps = async () => { await U.press('Devices', 1000); await U.press('Heat lamps', 1000); await U.press('Pick pens', 1400); };
  await U.farm(); await V.room('fr2'); await lamps(); await U.press('Up one level', 1600); let s = await st(); await U.shot('1up'); U.ok(!s.on && !s.plan && (await ctl()), 'Up one level: the bar is gone, the map in 3D again: ' + JSON.stringify(s));
  await V.room('fr4'); s = await st(); U.ok(!s.on, 'Room 4 opens without it'); await V.pen('A3', 1300); U.ok(/A3/.test(await V.txt()), 'a click on a pen opens it: ' + (await V.txt()).slice(0, 40)); await V.back('fr4');
  await lamps(); await V.pen('A3', 700); await V.pen('A5', 700); const t = (await U.tags('room')).find((q) => q.room === 'fr3' || q.room === 'fr2'); await U.at(t.x, t.y, 1200); s = await st(); await U.shot('2other'); U.ok(s.at !== 'room:fr4' && !s.on && /2 pens/.test(s.msg), 'a click on another room says what became of the pens: ' + JSON.stringify(s));
  await U.press('Undo', 1500); s = await st(); await U.shot('3undo'); U.ok(s.at === 'room:fr4' && s.on === 'lamps' && s.picked === 'A3 A5' && s.psel === 'A3 A5' && s.plan, 'Undo: back in Room 4 with both: ' + JSON.stringify(s));
  await U.press('Apply to 2 pens', 1500); s = await st(); await U.shot('4applied'); U.ok(/2\s*of 52 on/.test(await V.txt()) && !s.plan, 'and Apply works there: ' + (await V.txt()).slice(0, 80));
  U.ok(!U.errs.length, 'no errors');
});
