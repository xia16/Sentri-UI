// F16: nothing in Farm view changes the layout: every sign on the map, the walls, the ground and the pens are clicked, held, double clicked and dragged
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const room = async (U, id) => { const t = (await U.tags('room')).find((q) => q.room === id); if (!t) throw new Error('no name for ' + id); await U.at(t.x, t.y, 2400); };
walk('zF16', async (U) => {
  await U.farm(); const doc = () => U.peek(() => JSON.stringify(window.__l3.M())); const d0 = await doc(); let was = d0;
  const same = async (what) => { const d = await doc(); if (d !== was) { U.ok(false, what + ' changes the layout'); was = d; } };
  await U.tag('Farrowing', 'sec'); await room(U, 'fr2');
  const door = async () => (await U.tags('door'))[0], at0 = await door();
  await U.hover(at0, 500);
  U.ok(await U.peek(() => { const e = document.querySelector('[data-k="door"]:not([style*="display: none"])'), s = getComputedStyle(e).cursor; return s !== 'grab' && !/drag/i.test(e.getAttribute('aria-label')); }), 'the sign of the door does not say that it can be dragged');
  await U.page.mouse.down(); await U.wait(180); await U.page.mouse.up(); await U.wait(900); await same('a click on the door'); U.ok(await U.peek(() => !window.__l3.ui().sel), 'a click on the door picks nothing'); U.ok(!!(await door()), 'and one stays in the room'); await U.shot('click');
  let t = await door(); await U.drag(t, { x: t.x - 130, y: t.y - 45 }, { hold: 150, ms: 1000, mid: 'middrag' }); await same('a drag on the door');
  U.ok(d0 === (await doc()), 'the door is where it was'); await U.shot('dragged');
  await U.press('Up one level', 1500); await room(U, 'fr2');
  for (const plan of [0, 1]) { if (plan) await U.press('Plan', 1500);
    for (const kind of ['door', 'lane', 'pen', 'flag', 'room']) { t = (await U.tags(kind))[0]; if (!t) continue; await U.drag(t, { x: t.x + 90, y: t.y + 50 }, { hold: 250, steps: 6, ms: 700 }); await same('a drag on a ' + kind); t = (await U.tags(kind))[0]; if (!t) continue; await U.page.mouse.dblclick(t.x, t.y); await U.wait(1400); await same('a double click on a ' + kind); await U.page.mouse.click(t.x, t.y, { button: 'right' }); await U.wait(500); await same('a right click on a ' + kind); if ((await U.state()).view !== 'room' || !(await U.tags('door')).length) { await U.key('Escape', 700); await U.key('Escape', 700); if (!(await U.tags('door')).length) await room(U, 'fr2'); } } }
  for (const k of ['Delete', 'Backspace', 'ControlOrMeta+z', 'ControlOrMeta+d', 'ControlOrMeta+g']) { await U.key(k, 400); await same('the key ' + k); }
  U.ok((await doc()) === d0, 'the layout is as it was');
  await U.edit(); U.ok(await U.peek(() => document.querySelector('[data-fl="undo"]').getAttribute('aria-label') === 'Undo'), 'nothing to undo in Edit layout');
  U.ok(await U.peek(() => { const e = [...document.querySelectorAll('[data-k="door"]')].find((x) => x.style.display !== 'none'); return !e || (getComputedStyle(e).cursor === 'grab' && /drag/.test(e.getAttribute('aria-label'))); }), 'in Edit layout the door can be dragged and says so');
});
