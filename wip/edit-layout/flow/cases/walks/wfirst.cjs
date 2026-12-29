// 'Add the first room' of an emptied zone stands on its ground, also when a room lies behind the eye; a long path is picked where it is seen, close by (round 44)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('wfirst', async (U) => {
  const H = require(process.env.FLOW + '/cases/zone_hand.cjs')(U); await U.farm(); await U.edit(); const card = 'Section details: name, code, rooms, delete';
  const mid = () => U.peek(() => { const f = window.__flow, u = f.ui(), e = document.querySelector('[data-pa="first"]'), q = e.getBoundingClientRect(), b = f.renderer.domElement.getBoundingClientRect(), rc = f.rectOf('zone', u.zoneId), P = [[rc.x0, rc.z0], [rc.x1, rc.z0], [rc.x1, rc.z1], [rc.x0, rc.z1]].map((p) => f.pathScr(p[0], p[1])), X = P.map((p) => p.x), Y = P.map((p) => p.y); return { at: [q.left + q.width / 2, q.top + q.height / 2].map(Math.round), mid: [(Math.min(...X) + Math.max(...X)) / 2, (Math.min(...Y) + Math.max(...Y)) / 2].map(Math.round), ground: [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)].map(Math.round) }; });
  await U.tag('Isolation Zone', 'zone', 2200); await U.press('Add section', 1200); await U.at(1150, 500, 2500); await U.press('Add the first room', 3500); await U.at(112, 103, 2500);
  await U.press(card, 1200); await U.press('Add or take out rooms', 1500); { const s = await H.st(), q = H.by(s, 'Quarantine 1').b; await H.click(await H.pt((q[0] + q[2]) / 2, (q[1] + q[3]) / 2), 1500); }
  await U.key('Escape', 2000); await U.at(112, 103, 2500); await U.tag('Section 5', 'sec', 2500); await U.press(card, 1200); await U.press('Delete section and 2 rooms', 3000);
  const a = await mid(); U.say(a); await U.shot('1first'); U.ok(Math.abs(a.at[0] - a.mid[0]) < 60 && Math.abs(a.at[1] - a.mid[1]) < 60, 'the button stands in the middle of the empty zone ' + JSON.stringify(a));
  // a long path from the back of the farm to its front, seen from close by at its far end
  await H.farm(); await U.press('Add path', 900); await H.click(await H.pt(111, -80), 700); await H.click(await H.pt(111, 3), 700); await U.key('Enter', 1200); await U.key('Escape', 700);
  const p = await H.pt(111, -76); await U.page.mouse.move(p.x, p.y); for (let i = 0; i < 12; i++) { const q = await H.pt(111, -76); await U.page.mouse.move(q.x, q.y); await U.page.mouse.wheel(0, -240); await U.wait(250); } await U.wait(900); await U.shot('2close');
  const q = await H.pt(111, -76), hid = await U.peek(() => { const f = window.__flow, v = f.eyeSees ? f.eyeSees(new f.T.Vector3(111 + f.off.x, 0, 3 + f.off.z), true) : 0; return v; }); U.say('the near end lies ' + hid + ' m before the eye'); await H.click(q, 900); await U.shot('3picked'); U.ok(await U.peek(() => !!window.__flow.pathSel), 'a click on the path picks it');
  await U.key('Escape', 600); await H.click({ x: q.x + 230, y: q.y }, 900); U.ok(!(await U.peek(() => !!window.__flow.pathSel)), 'a click well beside it does not');
});
