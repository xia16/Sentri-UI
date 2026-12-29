// Farm view: pens that are picked are still picked after Edit layout and Done, those that are still there. From another room that is said, with Undo
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('wPicks', async (U) => {
  const V = require(process.env.FLOW + '/tools/viewhands.cjs')(U), st = () => U.peek(() => { const f = window.__l3, u = f.ui(), O = f.ovS(), t = u.toast; return { at: u.view + ':' + (u.view === 'room' ? u.roomId : ''), plan: !!u.plan, on: O.selecting ? 'select' : O.picking ? 'lamps' : '', n: (O.picked || []).join(), psel: (u.psel || []).join(), msg: (t && t.text) || '' }; }), j = JSON.stringify;
  await U.farm(); await V.room('fr2'); await U.press('Select', 1400); await V.pen('A3', 600); await V.pen('A5', 600); let s = await st(); U.ok(s.n === 'A3,A5', 'two picked ' + j(s));
  // nothing changed
  await U.edit(); await U.press('Done', 2400); s = await st(); U.ok(s.on === 'select' && s.n === 'A3,A5' && s.psel === 'A3,A5' && s.plan && !s.msg, 'Edit layout, Done: still picked ' + j(s));
  // something changed: a pen in lane B is deleted, the name of the room gets longer
  await U.edit(); await U.tap('[aria-label*="details:" i]', 900); await U.tap('[data-fl-in="rmname"]', 200); await U.key('End', 100); await U.type(' x', 200); await U.key('Enter', 700); await U.press('Done', 2600); s = await st(); await U.shot('changed'); U.ok(s.on === 'select' && s.n === 'A3,A5' && /^Layout saved/.test(s.msg), 'changed, Done: still picked ' + j(s));
  U.ok(/2 pens/.test(await V.bar()), 'the bar says so: ' + (await V.bar()).slice(-120));
  // a lane is deleted, with one of them in it
  await V.pen('B4', 600); await U.edit(); await U.tag('B', 'lane', 900); await U.key('Delete', 1200); await U.press('Done', 2600); s = await st(); await U.shot('laneb'); U.ok(s.on === 'select' && s.n === 'A3,A5', 'lane B is deleted: the other two are still picked ' + j(s));
  // for the lamps
  await U.press('Cancel', 1400); await U.press('Devices', 1000); await U.tap('[data-zone="panel"] [data-a="dv:fr2-heat"]', 1000); await U.press('Pick pens', 1400); await V.pen('A7', 600); await U.edit(); await U.press('Done', 2400); s = await st(); U.ok(s.on === 'lamps' && s.n === 'A7', 'picked for the lamps: ' + j(s)); await U.press('Cancel', 1400); await V.up(); await V.room('fr2');
  // done in another room
  await U.press('Select', 1400); await V.pen('A3', 600); await V.pen('A5', 600); s = await st(); U.ok(s.n === 'A3,A5', 'picked with Select again ' + j(s)); await U.edit(); await U.tap('[aria-label*="details:" i]', 900); await U.tap('[data-fl-in="rmname"]', 200); await U.key('End', 100); await U.type('y', 200); await U.key('Enter', 700); for (let i = 0; i < 6 && (await U.peek(() => window.__flow.ui().view)) !== 'farm'; i++) await U.key('Escape', 900); await U.press('Done', 2600); s = await st(); await U.shot('farm'); U.ok(s.at === 'farm:' && !s.on && /^Layout saved · .*2 pens no longer picked$/.test(s.msg), 'Done on the farm: ' + j(s)); await U.press('Undo', 2400); s = await st(); await U.shot('undo'); U.ok(s.at === 'room:fr2' && s.on === 'select' && s.n === 'A3,A5', 'Undo: ' + j(s)); await U.key('Escape', 1300); s = await st(); U.ok(!s.on && /^2 pens no longer picked/.test(s.msg), 'Esc: ' + j(s));
  U.ok(!U.errs.length, 'no errors');
});
