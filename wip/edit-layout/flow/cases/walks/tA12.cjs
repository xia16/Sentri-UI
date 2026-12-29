// A room that was made like another one and put back: leaving it asks nothing about the rooms it was like for a moment (round 38)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('tA12', async (U) => {
  const ask = () => U.peek(() => { const b = document.querySelector('[data-tw="go"]'); return b ? b.parentElement.innerText.replace(/\s+/g, ' ') : ''; }), size = (n) => U.peek((n) => { const f = window.__flow, r = f.M().rooms.find((q) => q.name === n), q = f.fp(r); return (f.Dv().room[r.id].pens.length) + ' pens, ' + (q.z1 - q.z0).toFixed(1) + ' m'; }, n);
  const open = async (n) => { await U.tag(n, 'room', 2200); }, card = () => U.tap('[data-fl="rsz:open"]', 800), out = () => U.tap('[data-fl="back"]', 1800), home = async () => { for (let i = 0; i < 4 && !(await U.tags('room')).some((t) => t.text === 'Room 2'); i++) await U.key('Escape', 1200); };
  await U.farm(); await U.edit(); const was = await size('Farrowing Room 2'), nur = await size('Nursery 1');
  const like = async () => { await open('Room 2'); await card(); await U.press('Make this like another room', 1500); const t = (await U.tags('room')).find((x) => x.text === 'Nursery 1'); await U.at(t.x, t.y, 2200); };
  await like(); U.ok((await size('Farrowing Room 2')) === nur, 'Room 2 is like Nursery 1: ' + nur); if (await U.has('[data-fl="sameno"]')) await U.tap('[data-fl="sameno"]', 700);
  if (!(await U.find('Put it back as it was'))) await card(); await U.press('Put it back as it was', 2200); await U.shot('1back'); U.ok((await size('Farrowing Room 2')) === was, 'put back: ' + was);
  await out(); await U.shot('2left'); U.ok(!(await ask()), 'the room is left: no question (' + (await ask()) + ')'); U.ok((await size('Nursery 1')) === nur, 'the nurseries are as they were'); await home();
  // a real change after it is still offered to the rooms it was like all along
  await open('Room 2'); await U.tag('B', 'lane', 1200); await U.key('Delete', 1300); await out(); const q = await ask(); await U.shot('3asked'); U.ok(/Farrowing Room 1, 3 and 4/.test(q), 'a change after it: ' + q); if (q) await U.tap('[data-tw="no"]', 800); await home();
  // the same by Undo: made like Nursery 1, undone, then changed: only the rooms it is like now are asked about
  await U.key('ControlOrMeta+z', 1500); await home(); await like(); if (await U.has('[data-fl="sameno"]')) await U.tap('[data-fl="sameno"]', 700); await U.key('ControlOrMeta+z', 1800); U.ok((await size('Farrowing Room 2')) === was, 'undone: ' + was); for (let i = 0; i < 2; i++) if (await U.has('[data-fl="selback"]')) await U.tap('[data-fl="selback"]', 700);
  await U.tag('B', 'lane', 1200); await U.key('Delete', 1300); await out(); const q2 = await ask(); await U.shot('4undone'); U.ok(!/Nursery/.test(q2), 'after an Undo and a change the nurseries are not asked about: ' + (q2 || 'no question'));
});
