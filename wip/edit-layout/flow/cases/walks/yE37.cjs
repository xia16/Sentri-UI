// yE37: a new name, then Tab or a click into the next field: the cursor is there, Backspace is for the text, and nothing is deleted. In every card with a name or a number.
// PART: sec (click), sectab, code (the other way round), new (a section that was just put down, Tab), newclick, zone, farm, room, size, lane, space, door, dev, path, pen
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
(async () => { const KEY = process.env.OUTBY || 'Tab'; for (const part of (process.env.PART || 'sec,sectab').split(',')) await walk((process.env.OUTBY ? 'zBack_' : 'yE37_') + part, async (U) => {
  const H = require(process.env.FLOW + '/cases/zone_hand.cjs')(U); await U.farm(); await U.edit();
  const at = () => U.peek(() => { const a = document.activeElement, n = ['data-pa-in', 'data-fl-in', 'data-pa', 'data-fl'].find((k) => a.hasAttribute && a.hasAttribute(k)); return { t: a.tagName, k: n ? a.getAttribute(n) : '', v: a.value, s: a.selectionStart, e: a.selectionEnd, all: [...document.querySelectorAll('[data-pa-in],[data-fl-in]')].filter((i) => i.getBoundingClientRect().width).map((i) => (i.getAttribute('data-pa-in') || i.getAttribute('data-fl-in')) + '=' + i.value).join(', ') }; });
  const sum = () => U.peek(() => { const f = window.__flow, M = f.M(); return JSON.stringify([M.zones.length, M.sections.length, M.rooms.map((r) => [r.id, (r.lanes || []).map((l) => (l.runs || []).map((q) => [q.type, q.n, q.space])), f.flGeom && r.id === f.ui().roomId ? f.flGeom().doors.length : 0, (r.devices || []).length]), (M.paths || []).length]); });
  const hit = async (sel) => { const b = await U.locBox(U.A.locator(sel).first()); await H.click({ x: b.x + b.width / 2, y: b.y + b.height / 2 }, 700); }, put = async (sel, t) => { await hit(sel); await U.key('Meta+a', 100); await U.type(t, 300); };
  const P = (k) => '[data-pa-in="plc:' + k + '"]', F = (k) => '[data-fl-in="' + k + '"]';
  // after: what has the cursor, then Backspace
  const test = async (go, want, no) => {
    const s0 = await sum(); await U.shot('1typed'); if (go === 'tab') await U.key(KEY, 1200); else { await hit(go); await U.wait(500); } const a = await at(); U.say(a); await U.shot('2next');
    if (KEY === 'Tab') U.ok(want ? a.k === want : a.t !== 'BODY' || no, 'the cursor is there: ' + a.t + ' ' + a.k); await U.key('Backspace', 1500); await U.key('Backspace', 1200); const s1 = await sum(); if (s1 !== s0) { let i = 0; while (s0[i] === s1[i]) i++; U.say('was', s0.slice(Math.max(0, i - 60), i + 80), 'is', s1.slice(Math.max(0, i - 60), i + 80)); } U.ok(s1 === s0, 'Backspace deletes nothing: ' + ((await H.st()).toast || (await H.st()).msg)); await U.shot('3back'); return a;
  };
  if (/^(sec|sectab|code)$/.test(part)) {
    await U.tag('Gestation', 'sec', 1800); await U.press('Section details: name, code, rooms, delete', 1200);
    if (part === 'code') { await put(P('code'), 'MAT'); await test(KEY === 'Tab' ? P('name') : 'tab', 'plc:name'); if (KEY === 'Tab') await U.key('Escape', 800); U.ok((await H.st()).secs.some((q) => q.n === 'Gestation'), 'Esc: the old name'); U.ok(/plc:code=MAT/.test((await at()).all), 'the code is saved: ' + (await at()).all); return; }
    await put(P('name'), 'Mating'); await test(part === 'sec' ? P('code') : 'tab', 'plc:code'); if (KEY !== 'Tab') return; await U.key('Meta+a', 100); await U.type('DS', 300); await U.key('Enter', 900); const e = await at(); U.ok(/plc:name=Mating, plc:code=DS/.test(e.all), 'both are saved: ' + e.all); return;
  }
  if (/^new/.test(part)) { await U.tag('Production Zone 1', 'zone', 1800); await U.press('Add section', 900); const z = H.by(await H.st(), 'Production Zone 1', 'zones').b; await H.click(await H.pt(z[0] + 14, z[1] + 9), 2200); await U.type('Weaners', 400); const a = await test(part === 'newclick' ? P('code') : 'tab', 'plc:code'); U.ok(/plc:name=Weaners, plc:code=WEA/.test(a.all), 'its code comes from the name: ' + a.all); return; }
  if (part === 'zone') { await U.tag('Isolation Zone', 'zone', 1800); await U.press('Zone details: name, rooms, delete', 1200); await put(P('name'), 'Quiet'); await test('tab'); await U.key('Tab', 500); await U.key('Escape', 700); U.ok((await H.st()).zones.some((z) => z.n === 'Quiet'), 'the name is saved'); return; }
  if (part === 'farm') { await U.press('Farm details: name', 1200); await put(P('name'), 'Hilltop'); await test('tab', '', true); return; }
  if (part === 'path') {
    const D = require('../../tools/farmat.cjs')(U), door = (n) => U.peek((n) => { const f = window.__flow, d = f.pathDoors().find((q) => f.roomById(q.rid).name === n); return [d.door.x, d.door.z]; }, n); await D.draw([await door('Gestation 1'), await door('Gestation 2')]); await U.press('Exact sizes', 700); await put('[data-pa-in="w"]', '2'); await test('tab'); U.ok((await U.peek(() => window.__flow.pathDoc()[0].w)) === 200, 'the width is saved'); return;
  }
  if (part === 'pen') {
    // the editor of a new pen: the name, then the next thing on the card, with a part of the pen picked
    await U.tag('Sick', 'room', 1600); await U.press('Add lane', 1100); await U.tap('[data-fl^="spot:"], [data-fl^="endrow:"]', 1200); await U.tap('[data-fl="np:open"]', 1500); await U.press('Group pen', 1500); const parts = () => U.peek(() => JSON.stringify(window.__flow.flE && window.__flow.flE.parts)); const p0 = await parts(); await put(F('edname'), 'Big pen'); await test('tab'); U.ok((await parts()) === p0, 'every part is there'); U.ok(/edname=Big pen/.test((await at()).all), 'the name is there: ' + (await at()).all); return;
  }
  await U.tag('Gestation 2', 'room', 2400);
  if (part === 'room' || part === 'size') { await U.tap('[data-fl="rsz:open"]', 1000); if (part === 'size') await U.press('Exact sizes', 900); await put(F('rmname'), 'Dry sows'); await test('tab'); const n = await H.st(); U.ok(n.rooms.some((r) => r.n === 'Dry sows'), 'the name is saved'); return; }
  if (part === 'lane') { await U.tag('B', 'lane', 1500); await put(F('name'), 'K'); await test('tab'); U.ok((await U.state()).room.lanes.some((l) => /^K /.test(l)), 'the letter is saved'); return; }
  if (part === 'space') { await U.press('Add space', 900); await U.tap('[data-fl^="spot:"],[data-fl^="stat:"]', 1300); await U.key('Enter', 700); const f = '[data-fl-in^="sp:"]'; await put(f, 'Feed store'); await test('tab'); U.ok(/Feed store/.test(JSON.stringify(await U.peek(() => [window.__flow.M().types, window.__flow.flRoom()]))), 'the name is saved'); return; }
  if (part === 'dev') { await U.press('Add device', 700); await U.tap('[data-fl="devk:water"]', 600); await U.tap('[data-fl="devlane:0"]', 900); await put(F('dvcode'), 'WL-7'); await test('tab'); U.ok(/WL-7/.test(JSON.stringify(await U.peek(() => window.__flow.flRoom().devices))), 'the code is saved'); return; }
  if (part === 'door') { const t = (await U.tags('door'))[0]; await H.click(t, 1200); await U.press('Exact sizes', 700); await put(F('drw'), '1.6'); await test('tab'); return; }
  U.say(await U.buttons()); U.say((await U.tags()).map((t) => t.kind + ':' + t.text).join(' | ').slice(0, 600));
}); })();
