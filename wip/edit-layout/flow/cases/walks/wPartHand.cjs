// round 45: a part in the hand stays there after a click on a spot that is refused, and nothing is refused before anything was pointed at
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), H = require(process.env.FLOW + '/tools/pened.cjs');
walk('wPartHand', async (U) => {
  const now = () => U.peek(() => { const e = window.__flow.FL.ed; return { n: e.parts.length, held: !!e.drag, line: [...document.querySelectorAll('[data-hint],[data-guide],[data-edmsg]')].map((x) => x.innerText.replace(/\s+/g, ' ').trim()).join(' / ') }; });
  await H.open(U, 'Room 1', 'A'); const n = (await now()).n;
  await U.tap('[data-fl="ed:addpart"]', 700); await U.tap('[data-edpart="stalls"]', 900); await H.click(U, await H.pt(U, 0, 0), 900); let q = await now(); await U.shot('refused'); U.ok(q.held && q.n === n && /Click another place: the stall would stand on the crate/.test(q.line), 'the stall is still in the hand: ' + JSON.stringify(q));
  await H.click(U, await H.pt(U, 10, 20), 600); q = await now(); U.ok(q.held && q.n === n, 'a second click there leaves it in the hand too'); await U.page.mouse.dblclick((await H.pt(U, 0, 0)).x, (await H.pt(U, 0, 0)).y); await U.wait(700); q = await now(); U.ok(q.held && q.n === n, 'so does a double click');
  // right click, Esc and a click on the card let go
  const o = await H.pt(U, 0, 0); await U.page.mouse.click(o.x, o.y, { button: 'right' }); await U.wait(800); q = await now(); U.ok(!q.held && q.n === n, 'a right click lets go of it: ' + JSON.stringify(q));
  if (!(await U.has('[data-edpart="thing"]'))) await U.tap('[data-fl="ed:addpart"]', 700); await U.tap('[data-edpart="stalls"]', 700); await H.click(U, o, 700); await U.key('Escape', 700); q = await now(); U.ok(!q.held && q.n === n, 'Esc lets go of it: ' + JSON.stringify(q));
  // refused on the crate, taken beside it with the next click
  if (!(await U.has('[data-edpart="wall"]'))) await U.tap('[data-fl="ed:addpart"]', 700); await U.tap('[data-edpart="thing"]', 700); await H.click(U, await H.pt(U, 55, -80), 1200); q = await now(); await U.shot('placed'); U.ok(!q.held && q.n === n + 1, 'on a free place it is put down: ' + JSON.stringify(q));
  // a pen with a feeding station in its middle: the line begins with where the part goes
  await U.press('Undo', 700); await U.press('Done', 1800); await U.press('Add pens', 900); await U.press('Custom pen type', 1500); await H.start(U, 'esf');
  for (const p of ['wall', 'gate', 'stalls']) { if (!(await U.has('[data-edpart="' + p + '"]'))) await U.tap('[data-fl="ed:addpart"]', 700); await U.tap('[data-edpart="' + p + '"]', 900); q = await now(); if (p === 'wall') await U.shot('begins'); U.ok(q.held && !/another place/.test(q.line), p + ' begins with: ' + q.line); await U.page.mouse.move(1200, 700, { steps: 3 }); await U.wait(400); q = await now(); U.ok(!/another place/.test(q.line), p + ', the pointer on the card: ' + q.line);
    const c = await H.pt(U, 0, -95); await U.page.mouse.move(c.x, c.y, { steps: 8 }); await U.wait(500); q = await now(); U.say(p, 'over the station:', q.line); if (p === 'wall') { U.ok(/another place/.test(q.line), 'over the station it is refused'); await U.shot('station'); } await U.key('Escape', 700); }
});
