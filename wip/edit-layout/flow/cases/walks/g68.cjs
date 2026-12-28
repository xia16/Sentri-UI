// Add device says what the room has already; the question about like rooms names the room, and after a No it does not come back for the same rooms, also after Done
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('g68', async (U) => { await U.farm(); await U.edit(); const here = () => U.peek(() => Object.fromEntries([...document.querySelectorAll('[data-fl-here]')].map((x) => [x.getAttribute('data-fl-here'), x.textContent.trim()]))), ask = () => U.peek(() => { const b = document.querySelector('[data-tw="go"]'); return b ? b.parentElement.innerText.replace(/\s+/g, ' ') : ''; }), back = () => U.tap('[data-a="vw:back"], [aria-label^="Back"]', 1400);
  await U.tag('Nursery 1', 'room', 1500); await U.press('Add device', 900); const h = await here(), n = await U.peek(() => { const o = {}; window.__flow.flRoom().devices.forEach((x) => { o[x.kind] = (o[x.kind] || 0) + 1; }); return o; }); U.say(h, n); await U.shot('list');
  U.ok(Object.keys(h).length > 2 && Object.keys(h).every((k) => h[k] === n[k] + ' here'), 'the list says how many of each kind are in the room'); await U.key('Escape', 700);
  const cut = async () => { await U.tag('A', 'lane', 900); await U.tap('[data-fl^="nminus"]', 1100); };
  await cut(); await back(); const q = await ask(); U.say(q); U.ok(/^Give Nursery 2 the pens( and devices)? of Nursery 1 too\?/.test(q), 'the question names both rooms'); await U.tap('[data-tw="no"]', 900);
  await U.press('Done', 1800); await U.edit(); await U.tag('Nursery 1', 'room', 1500); await cut(); await back(); U.ok(!(await ask()), 'after a No, Done and back in: not asked again'); await U.shot('quiet');
});
