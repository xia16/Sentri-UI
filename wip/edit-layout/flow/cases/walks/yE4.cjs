// yE4 (with E5): a section that gets the name of one in another zone gives its new room a number that is free on the whole farm, and Delete does not say the word section twice. PART: name (E4), again (named again), del1, del0 (E5: with a room, without)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
(async () => { for (const part of (process.env.PART || 'name,del1').split(',')) await walk('yE4_' + part, async (U) => {
  const H = require(process.env.FLOW + '/cases/zone_hand.cjs')(U); await U.farm(); await U.edit(); await U.tag('Isolation Zone', 'zone', 1800); await U.press('Add section', 900); const z = H.by(await H.st(), 'Isolation Zone', 'zones').b; await H.click(await H.pt(z[2] + 9, (z[1] + z[3]) / 2), 2200); await U.key('Enter', 600);
  if (part !== 'del0') { await U.press('Add the first room', 2200); await U.key('Enter', 500); await U.press('Back', 1800); }
  if (part === 'name' || part === 'again') {
    await U.press('Section details: name, code, rooms, delete', 1000); const put = async (t) => { await U.tap('[data-pa-in="plc:name"]', 300); await U.key('Meta+a', 100); await U.type(t); await U.key('Enter', 1000); return (await H.st()).secs.find((s) => s.zone === 'Isolation Zone' && s.n === t).rooms; };
    const l = await put('Nursery'); await U.shot('named'); U.ok(l.join() === 'Nursery 3', 'its room: ' + l); if (part === 'again') { const m = await put('Weaners'); U.ok(/^Weaners \d$/.test(m.join()), 'named again: ' + m); }
    const all = (await H.st()).rooms.map((r) => r.n); U.ok(new Set(all).size === all.length, 'every name once: ' + all); return;
  }
  if (!(await U.find('Delete section')) && !(await U.find('Delete section and 1 room'))) await U.press('Section details: name, code, rooms, delete', 1000); await U.shot('card'); await U.tap('[data-pa="plcdel"]', 1800); const s = await H.st(); await U.shot('deleted');
  U.ok(s.toast === (part === 'del1' ? 'Section 5 and its room deleted' : 'Section 5 deleted'), 'it says: ' + s.toast);
}); })();
