// 10: in the card of a lane it is plain what changes the picked pens and what changes the whole lane
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('f10', async (U) => {
  await U.farm(); await U.edit(); await U.tag('Gestation 2', 'room', 1500); await U.tag('D', 'lane', 1200);
  const lane = async () => (await U.state()).room.lanes[3], fields = () => U.peek(() => [...document.querySelectorAll('[data-scroll] input')].map((i) => i.getAttribute('data-fl-in'))), rows = () => U.peek(() => [...document.querySelectorAll('[data-exact]')].map((e) => (e.closest('[data-grow]') ? 'group' : 'lane') + ':' + e.getAttribute('data-exact') + ':' + e.querySelector('button').innerText.replace(/\s+/g, ' ').trim()));
  U.say(await rows(), await U.panel()); U.ok(/Turn the pens around/.test(await U.panel()), 'one group: Turn the pens around');
  // cut the lane in two: 20 and 30 pens
  await U.press('Add a walkway across', 700); await U.tap('[data-fl-in="xwn"]', 200); await U.key('ControlOrMeta+a', 50); await U.type('20'); await U.press('Add the walkway', 1000); U.say(await lane()); await U.shot('two');
  U.ok(/Turn all 50 pens around/.test(await U.panel()), 'two groups: it says how many it turns');
  if (!(await U.has('[data-grow="0"] [data-fl="swap:0"]'))) await U.tap('[data-fl="grp:0"]', 600); const arrow = await U.peek(() => { const b = document.querySelector('[data-fl="grp:1"]'); return !!b && !!b.querySelector('span svg path[d="M6 9l6 6 6-6"]'); }); U.ok(arrow, 'the closed group has an arrow'); await U.shot('open');
  let r = await rows(); U.say(r); U.ok(r.length === 2 && r[0] === 'group:0:Pen size 0.65 × 2.1 m' && r[1] === 'lane:0:Exact sizes', 'the size of the pens stands in the group, tucked away: ' + r.join(' | '));
  await U.tap('[data-exact] > button', 600); let f = await fields(); U.ok(f.includes('pz:w:0') && f.includes('pz:l:0') && !f.some((x) => /^wk:/.test(x)), 'opened: width and depth of these pens, nothing of the lane: ' + f.join(' ')); await U.shot('size');
  await U.tap('[data-fl-in="pz:w:0"]', 200); await U.key('ControlOrMeta+a', 50); await U.type('0.6'); await U.key('Enter', 900); U.say(await lane()); U.ok(/20 x [^,]* 60x210/.test(await lane()) && /30 x [^,]* 65x210/.test(await lane()), 'only the 20 pens are narrower');
  await U.key('ControlOrMeta+z', 700); U.ok(/20 x [^,]* 65x210/.test(await lane()), 'Undo');
  const ex = U.A.locator('[data-exact="0"] > button').last(), b = await U.locBox(ex); await U.at(b.x + 60, b.y + b.height / 2, 600); f = await fields(); U.ok(f.filter((x) => /^wk:/.test(x)).length >= 2 && !f.some((x) => /^pz:/.test(x)), 'Exact sizes of the lane: only its distances: ' + f.join(' ')); await U.shot('lane');
  const was = await U.peek(() => { const f = window.__flow, r = f.flRoom(); return JSON.stringify(r.lanes[3].flip || false); }); await U.press('Turn all 50 pens around', 900); U.ok((await U.peek(() => JSON.stringify(window.__flow.flRoom().lanes[3].flip || false))) !== was, 'and it turns them all'); await U.shot('turned');
});
