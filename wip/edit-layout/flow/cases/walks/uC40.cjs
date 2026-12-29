// C40: "Put it back as it was" for a room whose old name belongs to another room by now says what is true
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('uC40', async (U) => {
  const H = require(process.env.FLOW + '/tools/u_rooms.cjs')(U), call = async (tag, n) => { await U.tag(tag, 'room', 2200); await U.tap('[data-fl="rsz:open"]', 900); await H.set('[data-fl-in="rmname"]', n); }, back = async () => { await U.press('Put it back as it was', 1200); return (await H.said()).msg; };
  await U.farm(); await U.edit(); await call('Gestation 1', 'Barn'); let m = await back(); U.ok(m === 'Gestation 1 is as it was', 'its name alone, still free: ' + m);
  await H.set('[data-fl-in="rmname"]', 'Barn').catch(async () => { await U.tap('[data-fl="rsz:open"]', 900); await H.set('[data-fl-in="rmname"]', 'Barn'); }); await H.up(); await call('Gestation 2', 'Gestation 1'); await H.up();
  await U.tag('Barn', 'room', 2200); await U.tap('[data-fl="rsz:open"]', 900); m = await back(); const s = await H.said(); await U.shot('1name'); U.ok(!/is as it was/.test(m) && /still called Barn/.test(m) && /another room is called Gestation 1/.test(m) && !s.msgUndo, 'only the name: ' + m + (s.msgUndo ? ' [Undo]' : ''));
  if (!(await U.has('[data-fl-in="rmname"]'))) await U.tap('[data-fl="rsz:open"]', 900); await H.set('[data-fl-in="rmw"]', '30'); m = await back(); const t = await H.said(); await U.shot('2size'); U.ok(/^Barn is as it was/.test(m) && /another room is called Gestation 1/.test(m) && t.msgUndo, 'a size too: ' + m + (t.msgUndo ? ' [Undo]' : ''));
}, { vw: 1280, vh: 720 });
