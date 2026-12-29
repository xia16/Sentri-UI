// A21: 'Continue lane B' left without pens leaves nothing behind (the arrow, Esc, a click elsewhere, Done), and with pens it is one step
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), K = require(process.env.K3 || '../../tools/lanes3_lib.cjs');
walk('tA21', async (U) => { await U.farm(); await U.edit(); await K.room(U); await U.press('Add lane', 1200); await U.press('Group pen', 1500); await U.key('Escape', 500); await U.press('Add lane', 1200); await U.tap('[data-fl="spot:0:right"]', 1300); await U.press('Group pen', 1600); await K.set(U, 'rn:0', 3); await U.key('Escape', 500);
 let s = await K.see(U); const h = s.past, go = async () => { await U.press('Add lane', 1200); await U.tap('[data-fl="spot:1:in"]', 1300); await U.press('Continue lane B', 1500); const q = await K.see(U); if (!K.lane(q, 'B').cont) U.ok(false, 'the lane carries on'); };
 const left = async (how) => { s = await K.see(U); if (!s.lanes.length) return U.ok(false, how + ': left the room'); U.ok(!K.lane(s, 'B').cont && s.past === h, how + ': ' + (K.lane(s, 'B').cont ? 'an empty part stays' : 'nothing stays') + ', steps ' + (s.past - h)); };
 await go(); await U.shot('list'); await U.tap('[data-fl="pick:close"]', 1000); await left('the arrow'); await U.shot('arrow');
 await U.key('Escape', 600); await go(); await U.key('Escape', 1000); await left('Esc');
 await U.key('Escape', 600); await go(); const a = await U.pt(300, 700); await K.held(U, a, 150, 1200); await left('a click on a pen of lane A');
 await U.key('Escape', 600); await go(); await U.press('Add door', 1000); await left('Add door'); await U.key('Escape', 600);
 await go(); await U.key('Meta+z', 900); s = await K.see(U); U.ok(!K.lane(s, 'B').cont, 'Undo takes it away'); await U.key('Escape', 700); await U.key('Meta+Shift+z', 900); s = await K.see(U); U.ok(K.lane(s, 'B').cont && s.pick, 'Redo: it is there, and so is the list'); await U.key('Escape', 900); await left('Esc after it');
 await U.key('Escape', 600); await go(); await U.press('Group pen', 1600); s = await K.see(U); await U.shot('pens'); U.ok(K.lane(s, 'B').runs.length === 2 && s.past === h + 1, 'with pens: ' + K.str(K.lane(s, 'B')) + ', steps ' + (s.past - h));
 await U.key('Escape', 500); await U.key('Meta+z', 1000); await left('one Undo'); await U.key('Meta+Shift+z', 1000); s = await K.see(U); U.ok(K.lane(s, 'B').runs.length === 2, 'Redo: ' + K.str(K.lane(s, 'B'))); await U.key('Meta+z', 1000);
 await U.key('Escape', 600); await go(); await U.press('Done', 2200); await U.press('Edit layout', 2400); s = await K.see(U); if (!s.lanes.length) { const t = (await U.tags('room')).find((x) => /5$/.test(x.text)); await U.at(t.x, t.y, 2400); } await left('Done and back'); await U.shot('back');
 await U.press('Add lane', 1200); const f = await U.peek(() => (window.__flow.FL.spots || []).map((x) => x.fl)); U.ok(f.indexOf('spot:1:in') >= 0, 'the place behind lane B is offered again: ' + f.join(' '));
});
