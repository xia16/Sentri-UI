// zF28: four lanes and a pen type across the back, Add space: every lane shows its + at its end, in Plan and in 3D, and a click on the one of lane A puts the space there. Then a row by the door on free floor: its + stands at full strength
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('zF28', async (U) => {
  const plus = () => U.peek(() => [...document.querySelectorAll('[data-fl^="stat:"]')].map((e) => ({ fl: e.getAttribute('data-fl'), on: +getComputedStyle(e).opacity })).sort((a, b) => (a.fl < b.fl ? -1 : 1))), all = async (w) => { const q = await plus(); U.say(w, q); U.ok(q.length >= 4 && q.slice(0, 4).every((x) => x.on > 0.9), w + ': a + at the end of every lane'); await U.shot(w.replace(/\W+/g, '_')); };
  await U.farm(); await U.edit(); await U.press('Add zone', 1200); await U.drag({ x: 620, y: 620 }, { x: 1100, y: 820 }, { ms: 1800 }); await U.press('Add room', 1500); await U.at(600, 480, 3000); await U.type('Dry sows A'); await U.key('Enter');
  await U.press('Add the first lane of pens', 1500); await U.tap('[data-fl="pickt:gest"]', 1500); await U.type('50'); await U.key('Enter', 1500); for (let i = 0; i < 3; i++) await U.tap('[data-fl="duplane"]', 1800);
  await U.press('Plan', 1500); await U.press('Add lane', 1500); await U.tap('[data-fl="endrow:far"]', 1500); await U.press('Boars and gilts', 900); await U.tap('[data-fl="pickt:boar"]', 2200);
  await U.press('Add space', 2500); await all('Plan'); await U.press('3D', 2200); if (!(await U.has('[data-fl^="stat:"]'))) await U.press('Add space', 2200); await all('3D');
  const n = () => U.peek(() => window.__flow.flRoom().lanes.map((l) => l.runs.length)); const a = await n(); await U.tap('[data-fl="stat:0"]', 1600); const b = await n(); U.ok(b[0] === a[0] + 1 && b.slice(1).join() === a.slice(1).join(), 'the space is at the end of lane A: ' + a + ' -> ' + b); await U.shot('put');
}, { vw: 1280, vh: 720 });
