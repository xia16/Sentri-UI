// A22: a lane across in a new room has the pens that fit in the width it was offered with, not in the room that has closed round the other lane; the letter of lane A stands at lane A
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), K = require(process.env.K3 || '../../tools/lanes3_lib.cjs');
walk('tA22', async (U) => { await U.farm(); await U.edit(); 
 for (const [first, want, tag] of [['Gestation stall', 2, 'a'], ['Group pen', 3, 'b']]) {
  await K.room(U); await U.press('Add lane', 1200); await U.press(first, 1500); await U.key('Escape', 500); await U.press('Add lane', 1200); await U.shot(tag + 'spots'); await U.tap('[data-fl="endrow:door"]', 1500); await U.press('Group pen', 1700);
  let s = await K.see(U); await U.shot(tag + 'filled'); U.ok(s.ends[0].runs[0].n >= want, first + ' first: ' + s.ends[0].runs[0].n + ' pens across, the room ' + s.W + ' x ' + s.L);
  await U.key('Escape', 700); const ls = await U.tags('lane'), a = ls.find((x) => x.text === 'A'), on = a ? await U.peek((q) => { const f = window.__flow; const p = f.flPenHit({ clientX: q.x, clientY: q.y }); return p ? p.code : ''; }, await (async () => { const fb = await (await U.A.frameElement()).boundingBox(), k = fb.width / (await U.peek(() => innerWidth)); return { x: (a.x - fb.x) / k, y: (a.y - fb.y) / k }; })()) : 'none'; await U.shot(tag + 'rest'); U.ok(a && !/^B/.test(on), 'the letter A stands on ' + (on || 'no pen'));
  const h = (await K.see(U)).past; await U.key('Meta+z', 900); s = await K.see(U); U.ok(!s.ends.length || !s.ends[0].runs.length, 'one Undo takes the pens across back'); await U.key('Meta+Shift+z', 900); s = await K.see(U); U.ok(s.ends[0].runs[0].n >= want && s.past === h, 'Redo: ' + s.ends[0].runs[0].n);
  for (let i = 0; i < 12; i++) { if (!(await K.see(U)).past) break; await U.key('Meta+z', 350); } await U.wait(700); if ((await K.see(U)).view === 'room') await U.key('Escape', 900);
 }
});
