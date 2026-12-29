// 01: the code of a device. A tick in the field while it is not saved, Enter, Esc, and every other way out of the field keeps what was typed
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('f01', async (U) => {
  await U.farm(); await U.edit(); await U.tag('Room 1', 'room', 1500);
  const dev = (k) => U.peek((k) => { const f = window.__flow, d = f.Dv().room[f.flRoom().id].devices.filter((x) => x.kind === k).pop(); return d ? d.code || '' : null; }, k), msg = async () => (await U.state()).msg, tick = () => U.has('[data-fl="txok:dvcode"]'), F = '[data-fl-in="dvcode"]';
  // where the mark of the water line stands that was added here (the room has others)
  const wat = () => U.peek(() => { const f = window.__flow, d = f.Dv().room[f.flRoom().id].devices.filter((x) => x.kind === 'water').pop(), L = [...f.labels.values()].find((x) => x.devId === d.id), b = L.el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
  const put = async (k, l) => { await U.press('Add device'); await U.tap('[data-fl="devk:' + k + '"]', 600); await U.tap('[data-fl="devlane:' + l + '"]', 800); };
  const type = async (t) => { await U.tap(F, 200); await U.key('ControlOrMeta+a', 50); await U.type(t, 250); };
  await put('water', 0); U.ok(!(await tick()), 'nothing typed: no tick');
  await type('WL-1'); U.ok(await tick(), 'while it is not saved a tick stands in the field'); await U.shot('tick');
  const b = await U.A.locator('[data-fl="txok:dvcode"]').boundingBox().catch(() => null), fr = (await U.page.viewportSize()).width / await U.A.evaluate(() => innerWidth); U.ok(b && b.width / fr >= 43.5 && b.height / fr >= 43.5, 'the tick is 44 px');
  if (b) await U.tap('[data-fl="txok:dvcode"]', 500); U.ok((await dev('water')) === 'WL-1' && !(await tick()), 'a click on the tick saves, and the tick goes'); U.ok((await msg()) === 'Code saved', 'it says so: ' + (await msg())); await U.shot('saved');
  if ((await msg()) === 'Code saved') { await U.tap('[data-flow] div > [data-fl="undo"]:last-child', 600); U.ok((await dev('water')) === '', 'Undo takes the code off again'); }
  await type('WL-2'); await U.key('Enter', 500); U.ok((await dev('water')) === 'WL-2' && (await msg()) === 'Code saved', 'Enter saves and says so');
  await type('WL-9'); await U.key('Escape', 500); U.ok((await dev('water')) === 'WL-2' && (await U.peek(() => (document.querySelector('[data-fl-in="dvcode"]') || {}).value)) === 'WL-2', 'Esc puts the old text back');
  await type('WL-3'); await U.key('Tab', 500); U.ok((await dev('water')) === 'WL-3' && (await msg()) === 'Code saved', 'Tab out of the field saves too');
  // a very short tap on the floor right after the last letter
  const p = await U.pt(-300, 900); for (const [n, ms] of [['WL-4', 0], ['WL-5', 3]]) { if (!(await U.has(F))) { const m = await wat(); await U.at(m.x, m.y, 800); }; await type(n); U.clicks++; await U.page.mouse.move(p.x, p.y); await U.page.mouse.down(); if (ms) await U.wait(ms); await U.page.mouse.up(); await U.wait(700); U.ok((await dev('water')) === n, 'a tap of ' + ms + ' ms elsewhere: ' + (await dev('water'))); U.ok((await msg()) === 'Code saved', 'and it says so: ' + (await msg())); if (!ms) await U.shot('tap'); }
  // over to another device while the code is not saved: each keeps its own
  await put('camera', 1); await type('CAM-7'); const w = (await U.tags('device')).filter((t) => t.w > 20), at = await wat();
  await U.at(at.x, at.y, 800); U.say(w.length + ' marks', await dev('camera'), await dev('water')); await U.shot('other'); U.ok((await dev('camera')) === 'CAM-7' && (await U.peek(() => (document.querySelector('[data-fl-in="dvcode"]') || {}).value)) === 'WL-5', 'a click on another device: the camera has its code, the water line shows its own'); await U.at(p.x, p.y, 700); U.ok((await dev('water')) === 'WL-5', 'and nothing was written over');
  // typed, then deleted: that press has its own message
  await put('scale', 0); await type('S-1'); await U.tap('[data-fl="dvdel"]', 700); U.ok(/deleted$/.test(await msg()), 'Delete right after typing: ' + (await msg()));
});
