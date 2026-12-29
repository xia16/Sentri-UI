// 'Leave them' for the pens of other rooms counts when the room is left: the same rooms are not offered a second time (round 38)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('tB19', async (U) => {
  const ask = () => U.peek(() => { const b = document.querySelector('[data-tw="go"]'); return b ? b.parentElement.innerText.replace(/\s+/g, ' ') : ''; }), msg = () => U.peek(() => window.__flow.FL.msg || ''), back = async () => { for (let i = 0; i < 4; i++) { if ((await U.tags('room')).length > 1) return; if (await U.has('[data-fl="selback"]')) await U.tap('[data-fl="selback"]', 900); else await U.tap('[data-fl="back"]', 1800); } };
  const longer = async (cm) => { await U.tag('A', 'lane', 1300); await U.tap('[data-fl^="ed:edit:"]', 1700); await U.tap('[data-fl="ed:exact"]', 600); await U.tap('[data-fl-in="edl"]', 200); await U.key('ControlOrMeta+a', 100); await U.type(cm); await U.key('Enter', 600); await U.press('Done', 2200); };
  await U.farm(); await U.edit(); await U.tag('Room 4', 'room', 1800); await longer('3.5'); U.say(await msg()); await U.press('Change them too', 2200); const far = await msg(); await U.shot('1far'); U.ok(/3 other rooms/.test(far), far);
  await U.press('Leave them', 1200); await back(); await U.shot('2left'); U.ok(!(await ask()), 'the room is left: the same three rooms are not offered again (' + (await ask()) + ')');
  // the lanes of the same room: left as they are, and not asked about again when the lane is left; the other rooms were never asked about, so that question comes
  await U.tag('Nursery 1', 'room', 1800); await longer('3.1'); const here = await msg(); await U.shot('3here'); U.ok(/in this room/.test(here), here); await U.press('Leave them', 1200); await U.tap('[data-fl="selback"]', 900); await U.shot('4lane'); const m = await msg(); U.ok(!/^Give lane/.test(m), 'the lane is left: not asked about again (' + m + ')');
  await back(); const q = await ask(); await U.shot('5room'); U.ok(/^Give Nursery 2/.test(q), 'the other nursery was not asked about yet: ' + q);
});
