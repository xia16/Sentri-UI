// B35: back from a sow to the task she was opened from lets her pen go, and further back the card, the bar and the chat name the same sow. (round 38)
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('tB35', async (U) => {
  const { V, see } = require('../view_see.cjs')(U), esc = async () => { await U.key('Escape', 1400); };
  await U.farm(); await V.room('fr2'); await V.pen('A7'); await U.press('Batch 32', 1300); await U.tap('[data-a="task:post"]', 1300);
  await V.pen('B8'); let s = await see('her card'); U.ok(/^Pen B8/.test(s.bar) && /B8/.test(s.card), 'B8 over the task');
  await esc(); s = await see('Esc'); await U.shot('1task'); U.ok(/^Post-farrowing/.test(s.card) && /^Farrowing Room 2 (! \d+ )?Pigs 50/.test(s.bar) && !s.pick && s.batch === '32/post', 'the task is back, for the whole room, and no pen is picked');
  await V.pen('B8'); s = await see('B8 again'); U.ok(/B8/.test(s.card) && /^Pen B8/.test(s.bar), 'a click on the same pen opens her again');
  await esc(); await esc(); s = await see('batch'); U.ok(/^Batch 32/.test(s.card) && !s.pick, 'then the batch');
  await esc(); s = await see('first sow'); await U.shot('2first'); U.ok(/203976/.test(s.card) && /A7/.test(s.card) && /^Pen A7/.test(s.bar) && /^pen A7/.test(s.chip) && s.pick === 'A7' && !s.batch, 'then the sow one came from: the card, the bar and the chat say A7');
  await esc(); s = await see('room'); U.ok(!s.card && !s.pick && s.view === 'room', 'then the room');
  // her own way to the batch, from her card over the task: each step back is the one before
  await V.pen('A7'); await U.press('Batch 32', 1200); await U.tap('[data-a="task:post"]', 1200); await V.pen('B8'); await U.press('Batch 32', 1200); s = await see('her batch'); U.ok(/^Batch 32/.test(s.card), 'from B8 to the batch');
  await esc(); s = await see('back at B8'); await U.shot('3b8'); U.ok(/B8/.test(s.card) && /^Pen B8/.test(s.bar) && /^pen B8|^Batch 32/.test(s.chip) && s.pick === 'B8', 'back at B8, not at A7');
  await esc(); s = await see('back at the task'); U.ok(/^Post-farrowing/.test(s.card) && s.batch === '32/post' && !s.pick, 'and the task has its colours again');
  // a part of the task that is picked stays picked while one looks at a sow
  await U.press('To do', 900); const only = () => U.peek(() => { const c = window.__l3; return [c.ovS().only || '', c.ui().bvOnly || '']; }), o1 = await only(); const code = await U.peek(() => { const c = window.__l3; return c.bvMembers('32').find((x) => x.roomId === 'fr2' && c.bvState('32', 'fr2', x.code, 'post') === 'todo').code; }); await V.pen(code); await U.shot('4todo_sow'); await esc(); const o2 = await only(); U.ok(o1[0] && o1.join() === o2.join() && o2[0] === o2[1], 'To do is still picked, in the card and on the map: ' + o1 + ' | ' + o2); await U.shot('5todo');
  // the bar's arrow from her card: the room, with the task still open
  await V.pen('B8'); await U.press('Up one level', 1300); s = await see('arrow'); U.ok(/^Farrowing Room 2/.test(s.bar) && /^Post-farrowing/.test(s.card) && !s.pick && s.batch === '32/post', 'the arrow in the bar: the room, and the task');
  // the cross on her card shuts it all
  await V.pen('B8'); await U.press('Close', 1300); s = await see('cross'); U.ok(!s.card && !s.pick && !s.batch && s.view === 'room', 'the cross: nothing is open and nothing picked');
  U.ok(!U.errs.length, 'no errors');
});
