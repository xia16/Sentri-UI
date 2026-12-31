// Round 47: a farm or a zone without a room says "Add the first room" in Farm view too, where Edit layout has it, and has no bar entries that lead nowhere. The lamp card names the pens that are off, and the view menu says Day at night
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('r47first', async (U) => {
  const { V } = require('../view_see.cjs')(U), first = () => U.peek(() => { const b = [...document.querySelectorAll('button')].filter((e) => /Add the first room/.test(e.innerText) && e.offsetParent); return b.length; });
  const rooms = () => U.peek(() => window.__l3.M().rooms.map((r) => r.name + '/' + window.__l3.zoneOfRoom(r)));
  await U.farm(); U.ok((await first()) === 0, 'a farm with rooms has no such button');
  await V.room('fr2'); await U.press('Devices', 900); await U.press('Heat lamps', 900); let t = await U.peek(() => document.querySelector('[data-zone="panel"]').innerText.replace(/\s+/g, ' ')); U.ok(/50 of 52 on/.test(t) && /Off: A26, B26/.test(t), t);
  await U.key('Escape', 400); await U.key('Escape', 400);
  const menu = () => U.peek(() => { const b = document.querySelector('[data-a="vw:toNight"]'); return b ? b.innerText.trim() : ''; });
  await U.tap('[data-a="viewmenu"]', 600); if (!(await menu())) await U.tap('[data-a="viewmenu"]', 600); U.ok((await menu()) === 'Night', 'by day: ' + (await menu())); await U.tap('[data-a="vw:toNight"]', 1200); if (!(await menu())) await U.tap('[data-a="viewmenu"]', 600); U.ok((await menu()) === 'Day', 'at night: ' + (await menu())); await U.shot('night'); await U.tap('[data-a="vw:toNight"]', 1200); if (await menu()) await U.tap('[data-a="viewmenu"]', 600);
  // a zone without a room, on a farm that has others
  await U.edit(); await U.peek(() => { const f = window.__l3, u = f.ui(); f.put({ view: 'farm', zoneId: null, secId: null }); }); await U.press('Fit to the screen', 1500);
  await U.press('Add zone', 1200); await U.shot('addzone'); const z0 = await U.peek(() => window.__l3.M().zones.length), sp = await U.peek(() => ({ W: window.__l3.W, H: window.__l3.H })); U.say(sp);
  await U.at(1330, 860, 1800); await U.shot('zone'); const z1 = await U.peek(() => window.__l3.M().zones.length); U.ok(z1 === z0 + 1, 'a zone is put down: ' + z0 + ' → ' + z1);
  await U.press('Done', 2500); await U.shot('zoneview'); U.ok((await first()) === 1, 'Farm view of the empty zone has the button');
  const bar = () => U.peek(() => [...document.querySelectorAll('[data-a="select"],[data-a="devices"],[data-a="pigspanel"],[data-a="find"]')].map((e) => e.getAttribute('data-a')).join(' ')); U.ok((await bar()) === 'find', 'and no Pigs, Devices or Select, which would lead nowhere: ' + (await bar()));
  await U.tap('[data-a="find"]', 900); U.ok((await first()) === 0, 'it does not lie under the search'); await U.key('Escape', 900); U.ok((await first()) === 1, 'and is back after it');
  const n = (await rooms()).length; await U.tap('[data-a="firstroom"]', 3500); await U.shot('room'); const r = await rooms(); U.ok(r.length === n + 1 && /zone-3$/.test(r[r.length - 1]), 'one press: the room stands in that zone: ' + r[r.length - 1]); U.ok(/New room/.test(await U.panel()), 'and its card is open');
  await U.key('Escape', 500); await U.press('Undo', 1500); U.ok((await rooms()).length === n, 'one Undo takes it back');
});
