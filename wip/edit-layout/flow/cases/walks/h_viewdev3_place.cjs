// A click on a device in the list of a room: its mark is on the map, also beside a lane's letter or a door, and its page says where it is and the code on its label. (It looks at Farm view, so it sets DBG itself)
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('h_viewdev3_place', async (U) => {
  const V = require(process.env.FLOW + '/tools/viewhands.cjs')(U), mark = (id) => U.peek((id) => [...window.__l3.labels.values()].some((L) => L.kind === 'device' && L.vis && L.devId === id), id);
  const dev = async (id) => { const p = await V.scr(await U.peek((id) => { const f = window.__l3, r = [...f.labels.values()].find((x) => x.devId === id).el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, id)); return p; };
  await U.farm(); await V.room('g2'); await U.press('Devices', 900); await U.tap('[data-a="dv:g2-feed"]', 1200); await U.shot('feed'); let t = await V.txt(); U.ok(await mark('g2-feed'), 'the stopped feed line is marked on the map'); U.ok(/serves C1–C12 · FD-11872/.test(t), 'its pens and its code: ' + t.slice(0, 80));
  await U.press('Back', 700); await U.press('Ventilation fan', 1000); await U.shot('fan'); t = await V.txt(); U.ok(/Gestation 2 · on the back wall/.test(t) && (await mark('g2-fan')), 'the fan says its wall: ' + t.slice(0, 60)); await U.press('Devices', 500); await V.up();
  // a code and a new place in Edit layout: near the door, where the letters stand
  await V.room('fr1'); await U.edit(); const a = await dev('fr1-temp'); await U.at(a.x, a.y, 900); await U.tap('[data-fl-in="dvcode"]', 400); await U.type('TH-204'); await U.key('Enter', 700);
  const to = await U.pt(300, 260); await U.drag(await dev('fr1-temp'), to, { hold: 220 }); await U.shot('edit'); const said = (await U.panel()).slice(0, 80); await U.press('Done', 2200); if ((await V.view()) !== 'room') await V.room('fr1');
  if (!/^Devices/.test(await V.txt())) await U.press('Devices', 900); await U.tap('[data-a="dv:fr1-temp"]', 1300); await U.shot('temp'); t = await V.txt(); U.say(said, t.slice(0, 80)); const pen = (/near pen (\S+)/.exec(said) || [])[1]; U.ok(!!pen && t.includes('near pen ' + pen + ' · TH-204'), 'the place Edit layout says, and the code'); U.ok(await mark('fr1-temp'), 'and it is marked on the map');
  await U.press('Back', 800); U.ok(!(await mark('fr1-temp')) && (await U.tags('lane')).length === 2, 'Back: the mark goes, both letters are there');
  await U.tap('[data-a="dv:fr1-cam"]', 1500); await U.shot('cam'); U.ok(/watches A1–A13, B1–B13/.test(await V.txt()), 'a camera says what it watches');
});
