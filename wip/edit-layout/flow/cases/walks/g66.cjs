// something is tried in a room and saved; when Edit layout is opened again, the room can still be put back as it was
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('g66', async (U) => { await U.farm(); await U.edit();
  const see = () => U.peek(() => { const f = window.__flow, r = f.M().rooms.find((q) => q.name === 'Nursery 1'); return f.E.insideOf(r) + '|' + f.E.doorsOf(r); }), pens = () => U.peek(() => { const f = window.__flow, r = f.M().rooms.find((q) => q.name === 'Nursery 1'); return r.lanes.map((l) => l.runs.map((u) => u.n).join('+')).join(' '); });
  await U.tag('Nursery 1', 'room', 1500); const a = await see(), p0 = await pens(); await U.tag('A', 'lane', 900); await U.tap('[data-fl^="nminus"]', 700); const p1 = await pens(); U.ok(p1 !== p0, 'one pen fewer: ' + p0 + ' > ' + p1); await U.shot('less');
  const done = async () => { for (let i = 0; i < 4 && (await U.panel()); i++) await U.key('Escape', 400); await U.press('Done', 2200); }; await done(); await U.shot('saved');
  // (opened and saved once more with another room changed in between: Nursery 1 is not forgotten)
  const up = async () => { await U.tap('[data-a="vw:back"], [aria-label^="Back"]', 1300); if (await U.has('[data-tw="no"]')) await U.tap('[data-tw="no"]', 700); };
  await U.edit(); await up(); await U.tag('Nursery 2', 'room', 1500); await U.tag('B', 'lane', 900); await U.tap('[data-fl^="nminus"]', 700); await done();
  await U.edit(); await up();
  await U.tag('Nursery 1', 'room', 1500); await U.tap('[data-fl="rsz:open"]', 900); await U.shot('card'); const t = await U.peek(() => (document.querySelector('[data-fl="rmback"]') || { innerText: '' }).innerText.replace(/\s+/g, ' ')); U.ok(/Put it back as it was Before it was last changed/.test(t), 'the card still offers it: ' + t);
  if (t) { await U.tap('[data-fl="rmback"]', 1200); U.ok((await see()) === a, 'the room is as it was: ' + (await pens())); await U.shot('back'); }
  await U.key('ControlOrMeta+z', 900); U.ok((await pens()) === p1, 'Undo works for it too: ' + (await pens()));
});
