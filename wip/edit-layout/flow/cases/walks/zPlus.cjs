// zPlus: a room that grows, its only space taken far away from the door, Add lane and Add space: the + by the door lies on free floor and is as strong as the others
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('zPlus', async (U) => {
  await U.farm(); await U.edit(); await U.press('Add room', 1200); await U.at(1000, 760, 2500); await U.press('Add space', 1200); await U.type('Feed', 60); await U.key('Enter', 900);
  const s = await U.peek(() => { const q = window.__flow.Dv().room[window.__flow.flRoom().id].spaces[0]; return [q.u, q.v]; }); await U.drag(await U.pt(s[0], s[1]), await U.pt(s[0], 2100), { ms: 1300 }); await U.key('Escape', 1000); await U.press('Add lane', 1500);
  for (const w of ['Add lane', 'Add space']) { if (w === 'Add space') { await U.key('Escape', 900); await U.press(w, 1500); } const q = await U.peek(() => [...document.querySelectorAll('[data-fl^="endrow:"],[data-fl^="spot:"]')].map((e) => [e.getAttribute('data-fl'), +getComputedStyle(e).opacity])); U.say(w, q); const d = q.find((x) => x[0] === 'endrow:door'); U.ok(d && d[1] > 0.95, w + ': the + by the door is at full strength: ' + (d && d[1])); await U.shot(w.replace(' ', '_')); }
});
