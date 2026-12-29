// B37, B38, B39: Esc on the search brings the open camera back; the search knows the names Edit layout uses; after a zoom one types on. (round 38)
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('tB37', async (U) => {
  const { V, see } = require('../view_see.cjs')(U), esc = async () => { await U.key('Escape', 1200); }, find = async () => { await U.tap('[data-a="find"]', 1100); }, cam = () => U.peek(() => { const c = window.__l3; return [c.ui().icam ? 1 : 0, c.ovS().dev || ''].join(':'); });
  await U.farm(); await V.room('g2'); await U.tap('[data-a="devices"]', 1200); await U.press('Camera 1', 1500); const c0 = await cam(), t0 = await V.txt(); await U.shot('1cam'); await find(); U.ok(/^0/.test(await cam()), 'the picture does not lie over the search'); await U.shot('2find'); await esc(); await U.shot('3back'); U.ok((await cam()) === c0 && (await V.txt()) === t0, 'B37: Esc: Camera 1 is back, with its picture: ' + c0 + ' | ' + (await cam()) + ' | ' + (await V.txt()).slice(0, 60));
  await esc(); let s = await see('Esc'); U.ok(/^Devices/.test(s.card) && /^0/.test(await cam()), 'the next Esc goes to the devices'); await U.press('Camera 1', 1300); await find(); await U.type('sick'); await U.wait(400); await U.key('Enter', 1900); s = await see('to the Sick room'); U.ok(/^Sick room/.test(s.bar) && /^0/.test(await cam()), 'a result that leads elsewhere does not take the camera along: ' + (await cam()));
  // ----- B38
  await V.back('sick'); await V.up(); await V.room('g2'); for (const w of ['Climate controller', 'controller', 'Ventilation fan', 'ventilation', 'climate', 'fan', 'Temperature and humidity sensor', 'Ammonia sensor', 'Feeder', 'Water line', 'Heat lamps', 'Camera', 'Moving floor', 'Scale']) { await find(); await U.type(w); await U.wait(350); const t = await V.txt(); U.say(w + ' -> ' + t.slice(0, 90)); if (!/Moving|Scale|Ammonia|Heat/.test(w)) U.ok(!/Nothing found/.test(t), 'B38: ' + w); if (w === 'Climate controller') await U.shot('4climate'); await esc(); }
  // ----- B39
  const val = () => U.peek(() => { const f = document.querySelector('[data-findin]'); return (f ? f.value : '-') + '|' + (document.activeElement === f || (f && f.getRootNode().activeElement === f)); });
  for (const b of ['Zoom in', 'Zoom out', 'Fit to the screen', '3D', 'Plan', '3D']) { await find(); await U.type('b1'); await U.press(b, 900); await U.type('4'); await U.wait(300); const v = await val(); U.ok(/^b14\|true/.test(v), 'B39: after ' + b + ' one types on: ' + v); if (b === 'Zoom in') { await U.key('Enter', 1800); s = await see('Enter'); U.ok(/B14/.test(s.card + s.bar), 'and Enter opens the marked row'); await V.back('g2'); } else await esc(); }
  U.ok(!U.errs.length, 'no errors');
});
