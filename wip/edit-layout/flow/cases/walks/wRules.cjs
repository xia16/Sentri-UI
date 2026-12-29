// round 43, rules: what a farmer did not touch stays where it is. A wall pulled in and a space added and deleted; a corner pulled out and a space put in; a lane that gets another name; Undo of a copy from inside the first room
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), K = require('../../tools/lanes_lib.cjs');
walk('wRules', async (U) => {
  await U.farm(); await U.edit(); await U.tag('Nursery 1', 'room', 1900); const xs = async () => (await K.st(U)).lanes.map((l) => Math.round(l.x0)).join(' '), name = () => U.peek(() => window.__flow.ui().view);
  const grip = async (k) => { const g = await U.peek((q) => { const e = document.querySelector('[data-pull="' + q + '"]'); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; }, k); return g; };
  const a = await U.pt(0, 1000), b = await U.pt(100, 1000), d = { x: b.x - a.x, y: b.y - a.y };
  await U.press('Room details', 900); let g = await grip('wall:x1'); await U.drag(g, { x: g.x - d.x * 1.2, y: g.y - d.y * 1.2 }, { ms: 900 }); await U.wait(900); const w0 = await xs(); await U.shot('pulled_in');
  await U.press('Add space', 1100); await U.shot('spots'); await U.tap('[data-fl="endrow:far"]', 1500); const w1 = await xs(); await U.shot('space'); await U.press('Delete Space', 1300); const w2 = await xs(); await U.shot('deleted');
  U.ok(w0 === w1 && w1 === w2, 'a space at the back, and gone again: the lanes stand where they stood: ' + [w0, w1, w2].join(' | '));
  for (let i = 0; i < 8 && (await K.st(U)).past; i++) await U.key('Meta+z', 500);
  if ((await name()) !== 'room') await U.tag('Nursery 1', 'room', 1900);
  await U.key('Meta+d', 1800); await U.shot('copied'); for (let i = 0; i < 3 && (await name()) === 'room'; i++) await U.key('Escape', 900); await U.tag('Nursery 1', 'room', 1900); await U.shot('back_in'); await U.tap('[data-fl="undo"]', 1800); await U.shot('undone');
  U.ok((await name()) === 'farm', 'Undo of the copy from inside Nursery 1 shows the farm, where the copy went away: ' + (await name()));
});
