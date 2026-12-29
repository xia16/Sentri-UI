// E18: a space with a lane to itself has no letter anybody sees: the first lane of the room is A, and a letter is never refused because of a space
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('yE18', async (U) => {
  await U.farm(); await U.edit();
  const rows = () => U.peek(() => { const f = window.__flow, r = f.flRoom(); return f.flRows(f.flGeom()).map((l, i) => (f.rowSpace(r, i) || l.name) + ':' + l.runs.reduce((a, q) => a + (q.space ? 0 : q.n), 0)).join(' '); });
  const letters = async () => (await U.tags('lane')).map((t) => t.text.replace(/\s+/g, ' ')).sort().join('|');
  const typed = async (t) => { const b = await U.locBox(U.A.locator('[data-panel] [data-fl-in="name"]').first()); await U.at(b.x + b.width / 2, b.y + b.height / 2, 400); await U.key('ControlOrMeta+a', 200); await U.type(t); await U.key('Enter', 700); };
  await U.press('Add room', 900); await U.at(1100, 700, 1700); await U.key('Enter', 900); await U.press('Add space', 1500); await U.type('Wash'); await U.key('Enter', 900); await U.key('Escape', 900);
  await U.press('Add lane', 1500); await U.tap('[data-fl$=":right"]', 1500); await U.tap('[data-fl^="pickt:"]', 1500); await U.shot('1lane');
  U.ok(/^Wash:0 A:/.test(await rows()), 'the first lane of the room is A: ' + (await rows())); U.ok((await U.tags()).some((t) => t.text === 'A1'), 'its first pen is A1');
  await typed('B'); U.ok(/^Wash:0 B:/.test(await rows()), 'it can be called B: ' + (await rows())); await typed('A'); U.ok(/^Wash:0 A:/.test(await rows()) && !(await U.state()).msg, 'and A again: ' + (await rows()) + ' ' + (await U.state()).msg); await U.shot('2typed');
  await U.tap('[data-fl="undo"]', 900); await U.tap('[data-fl="undo"]', 900); U.ok(/^Wash:0 A:/.test(await rows()), 'two steps back: ' + (await rows())); await U.tap('[data-fl="redo"]', 900); U.ok(/^Wash:0 B:/.test(await rows()), 'Redo: ' + (await rows())); await U.tap('[data-fl="undo"]', 900);
  await U.press('Duplicate lane', 1800); U.ok(/^Wash:0 A:\d+ B:/.test(await rows()), 'a copy is B: ' + (await rows())); await U.shot('3copy'); await U.tap('[data-fl="undo"]', 900);
  await U.key('Escape', 700); await U.key('Escape', 700); await U.press('Done', 2500);
  // a room with lanes: the next letter is the one after the last lane, whatever spaces there are
  await U.farm().catch(() => {}); await U.edit(); await U.tag('Gestation 1', 'room', 2500); await U.press('Add space', 1200); await U.tap('[data-fl="spot:4:right"]', 1500); await U.type('Store'); await U.key('Enter', 900); await U.key('Escape', 900);
  const a = await rows(); await U.press('Add lane', 1500); await U.tap('[data-fl="spot:5:right"]', 1800); await U.tap('[data-fl="pickt:group"]', 1800); const b = await rows(); U.say(a, b); U.ok(/E:\d+ Store:0 F:\d+$/.test(b), 'the lane after E is F'); U.ok(b.startsWith(a), 'the others are as they were'); await U.shot('4store');
  await U.key('Escape', 700); await U.key('Escape', 700); U.say(await letters());
});
