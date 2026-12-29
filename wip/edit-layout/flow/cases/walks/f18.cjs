// 18: Custom pen goes straight to the screen of the pen editor, with the list to start from; Cancel goes back to the lane as it was
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('f18', async (U) => {
  await U.farm(); await U.edit(); await U.tag('Sick', 'room', 1600); await U.press('Add lane', 1100); await U.tap('[data-fl^="spot:"], [data-fl^="endrow:"]', 1200);
  const see = (t) => U.peek((t) => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n = 0; while (w.nextNode()) { const e = w.currentNode.parentElement; if (w.currentNode.textContent.trim() !== t || !e) continue; const b = e.getBoundingClientRect(), s = getComputedStyle(e); if (b.width > 1 && b.height > 1 && s.visibility !== 'hidden' && s.display !== 'none') n++; } return n; }, t);
  const card = () => U.peek(() => { const p = document.querySelector('[data-edcard], [data-flow] [data-panel]') || document.querySelector('[data-scroll]').parentElement; return p.innerText.replace(/\s+/g, ' ').trim(); }), line = () => U.peek(() => (document.querySelector('[data-guide]') || {}).innerText || '');
  const before = await card(), lanes = async () => (await U.state()).room.lanes.join(' / '), l0 = await lanes(); await U.shot('lane'); U.zero();
  await U.tap('[data-fl="np:open"]', 1500); await U.shot('start'); const c = await card(); U.say(c.slice(0, 260));
  U.ok(await U.peek(() => !!window.__flow.flE), 'the room is gone: the screen of the pen editor'); U.ok((await see('Cancel')) === 1 && (await see('Custom pen type')) === 1 && !(await see('Add lane')), 'its own top bar, with Cancel'); U.ok(/^Start from/.test(c), 'the first card is the list to start from');
  U.ok(!(await see('Drag a pen type here')), 'the map does not say Drag a pen type here'); U.ok(/Click the pen to start from/.test(await line()), 'the line says: ' + (await line()));
  U.ok(/Your pen types/.test(c) && /Group pen/.test(c) && /Sick pen, large/.test(c), 'the farm’s own types are in the list');
  // Cancel, and Esc: the lane is as it was
  await U.press('Cancel', 1500).catch((e) => U.ok(false, String(e.message))); U.ok((await card()) === before && (await lanes()) === l0, 'Cancel: the card of the lane as it was'); await U.shot('cancel');
  await U.tap('[data-fl="np:open"]', 1500); await U.key('Escape', 1500); U.ok((await card()) === before && (await lanes()) === l0, 'Esc: the same');
  // one of the farm's own, two clicks
  U.zero(); await U.tap('[data-fl="np:open"]', 1500); await U.press('Sick pen, large', 1500); const t = await card(), ed = await U.peek(() => { const e = window.__flow.FL.ed; return e ? [e.from, e.w, e.l, e.per].join() : ''; }); U.ok(ed === 'Sick pen, large,700,400,12' || ed === 'Sick pen, large,400,700,12', 'a type of the farm opens in the editor, in its own size: ' + ed); U.ok(U.cost().clicks === 2, 'two clicks, as before: ' + U.cost().clicks); await U.shot('editor');
  if (ed) { await U.tap('[data-fl-in="edname"]', 200); await U.type('Big sick pen'); await U.press('Save', 1800); await U.shot('made'); U.ok(/Big sick pen/.test(await card()), 'saved, it stands in the list of the lane'); await U.tap('[data-pre="big-sick-pen"]', 1200); await U.shot('in'); U.say(await lanes()); U.ok(/Big sick pen/.test(await lanes()), 'and goes into the lane'); }
});
