// round 31: a farrowing room gets its devices: a camera on the first four pens, one on the last four, a water line on both lanes and a sensor; then the same in the other rooms, at once
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('e5', async (U) => { await U.farm(); await U.edit(); await U.tag('Room 1', 'room', 1500);
  const pen = (c) => U.peek((c) => { const f = window.__flow, r = f.flRoom(), rm = f.flRm(), p = f.Dv().room[r.id].pens.find((x) => x.code === c), q = f.flScr(rm, p.u, p.v), b = f.flEl.getBoundingClientRect(); return { x: q.x + b.left, y: q.y + b.top }; }, c);
  // (the sample rooms have their devices from the start: the walk looks at the ones it adds)
  const n0 = await U.peek(() => { const f = window.__flow; return f.Dv().room[f.flRoom().id].devices.length; });
  const devs = () => U.peek((n0) => { const f = window.__flow; return f.Dv().room[f.flRoom().id].devices.slice(n0).map((d) => d.kind + ' ' + (d.pens.length ? f.penRanges(d.pens) : d.where)); }, n0);
  const add = async (k) => { await U.press('Add device'); await U.tap('[data-fl="devk:' + k + '"]', 700); };
  await add('camera'); await U.shot('line'); await U.drag(await pen('A1'), await pen('A4')); U.say(await devs()); U.ok((await devs())[0] === 'camera A1–A4', 'dragged along four pens: it watches those four');
  await add('camera'); await U.drag(await pen('A26'), await pen('A23')); U.ok((await devs())[1] === 'camera A23–A26', 'the last four, dragged the other way');
  await add('water'); await U.tap('[data-fl="devlane:0"]', 800); await U.tap('[data-fl="dvlane:1"]', 700); U.ok((await devs())[2] === 'water A1–A26, B1–B26', 'a click takes the whole lane, and the other lane is one more click'); await U.shot('three');
  await add('temp'); const m = await pen('A13'), n = await pen('B13'); await U.at((m.x + n.x) / 2, (m.y + n.y) / 2, 900); U.say(await devs()); U.ok(/^temp Hangs near pen/.test((await devs())[3]), 'the sensor hangs in the middle of the walkway'); await U.shot('four');
  await U.key('Escape', 500); await U.tap('[data-a="vw:back"], [aria-label^="Back"]', 1500); await U.shot('ask'); const t = await U.peek(() => (document.querySelector('[data-twline]') || {}).innerText || ''); U.say(t.replace(/\s+/g, ' ')); U.ok(/Add the devices in Farrowing Room 2, 3 and 4 too\?/.test(t.replace(/\s+/g, ' ')), 'the other rooms are asked about');
  await U.tap('[data-tw="go"]', 1200); const all = await U.peek(() => { const f = window.__flow; return f.M().rooms.filter((r) => /^Farrowing Room/.test(r.name)).map((r) => (r.devices || []).length); }); U.say(all); U.ok(all.join() === [n0 + 4, n0 + 4, n0 + 4, n0 + 4].join(), 'all rooms have them, next to the ones they had');
});
