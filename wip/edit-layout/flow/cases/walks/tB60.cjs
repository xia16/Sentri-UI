// B47, B48, B60: every kind of device can be added, has one name on its mark, its card and in the direction line (with a number where there are two), and Undo says it with the right small word
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('tB60', async (U) => {
  const NAMES = { climate: 'Climate controller', fan: 'Ventilation fan', temp: 'Temperature and humidity sensor', nh3: 'Ammonia sensor', heat: 'Heat lamps', floor: 'Moving floor', feeder: 'Feed line', water: 'Water line', camera: 'Camera', scale: 'Scale' }, SAY = { nh3: 'an ammonia sensor', heat: 'heat lamps' };
  await U.farm(); await U.edit(); await U.tag('Farrowing Room 4', 'room', 2600).catch(() => U.tag('Room 4', 'room', 2600)); let i = 0;
  for (const k of Object.keys(NAMES)) {
    await U.press('Add device', 800); const at = '[data-fl="devk:' + k + '"]'; if (!(await U.has(at))) { U.ok(false, k + ' is in the list'); await U.key('Escape', 600); continue; } if (k === 'climate') { const b = await U.peek(() => { const l = [...document.querySelectorAll('[data-fl^="devk:"]')], z = l[l.length - 1].getBoundingClientRect(); return [l.length, Math.round(z.bottom), innerHeight]; }); U.say('the list: how many, its end, the window', b); await U.shot('list'); }
    const row = await U.A.locator(at).innerText(); await U.tap(at, 900); const line = await U.peek(() => document.body.innerText.split('\n').filter((x) => /^(Drag along|Click a wall|Click where)/.test(x)).join('|'));
    if (await U.has('[data-fl="devlane:0"]')) await U.tap('[data-fl="devlane:0"]', 1000); else { const p = await U.pt(450, 900 + 150 * i++); await U.at(p.x, p.y, 1000); }
    const s = await U.peek(() => { const f = window.__flow, id = f.FL.pk && f.FL.pk.id, L = [...f.labels.values()].find((x) => x.devId === id), u = document.querySelector('[data-fl="undo"]'); return { mark: L ? L.el.title + '/' + L.el.getAttribute('aria-label') : '', undo: u.title || u.getAttribute('aria-label') }; }), card = (await U.panel()).trim(), n = NAMES[k];
    U.ok(row.startsWith(n) && line.includes(n.toLowerCase()) && s.mark.replace(/ \d+/g, '') === n + '/' + n && card.startsWith(n) && s.undo.includes('Add ' + (SAY[k] || 'a ' + n.toLowerCase())), k + ': ' + [row.replace(/\n/g, ' '), line, s.mark, card.slice(0, 40), s.undo].join(' | ')); if (k === 'floor') await U.shot('floor'); await U.key('Escape', 700);
  }
  await U.press('Add device', 800); await U.shot('list2'); await U.key('Escape', 600);
  await U.press('Done', 2600); await U.press('Devices', 1200).catch(() => 0); await U.shot('view'); const t = await U.peek(() => document.body.innerText); U.ok(!/Feeder/.test(t), 'no Feeder in Farm view');
  await U.press('Climate 1', 1200); /* (two of them: the short name on the tile, the full one on the page) */ await U.shot('page'); U.ok(/Climate controller/.test(await U.peek(() => document.body.innerText)), 'the page of a device has its full name');
});
