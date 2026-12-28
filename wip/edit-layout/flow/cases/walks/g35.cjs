// 35: a section or a zone is dragged to where it can't stand: the shadow is red and says what is in the way, and what is said after it is let go names that too
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('g35', async (U) => {
  const H = require('../../tools/farmat.cjs')(U), tag = async (t, k) => (await U.tags(k)).find((q) => q.text === t), ghost = async () => ((await U.tags('ghost'))[0] || {}).text || '';
  // drags by the name, by so many metres on the ground, and says what the shadow says before it is let go
  const pull = async (t, k, dx, dz, name) => { const a = await tag(t, k), g = await H.ground(a), b = await H.screen([g[0] + dx, g[1] + dz]); await U.page.mouse.move(a.x, a.y); await U.page.mouse.down(); for (let i = 1; i <= 14; i++) { await U.page.mouse.move(a.x + (b.x - a.x) * i / 14, a.y + (b.y - a.y) * i / 14); await U.wait(20); } await U.wait(400); const s = await ghost(); await U.shot(name + '_held'); await U.page.mouse.up(); U.drags++; await U.wait(900); await U.shot(name + '_up'); return { shadow: s, text: await H.text() }; };
  await U.farm(); await U.edit(); const n0 = await H.box('Nursery 1');
  let r = await pull('Nursery', 'sec', 7, 18, 'free'), n = await H.box('Nursery 1'); U.say(r); U.ok(/^Nursery · 7 m east, 18 m south/.test(r.shadow) && Math.abs(n.z0 - n0.z0 - 18) < 0.1, 'on free ground it lands where the shadow was: ' + r.shadow); await U.key('ControlOrMeta+z', 900);
  await pull('Quarantine 1', 'room', 9, 11, 'nearer'); const n1 = await H.box('Nursery 1');
  r = await pull('Nursery', 'sec', 7, 18, 'way'); n = await H.box('Nursery 1'); const far = Math.hypot(n.x0 - n1.x0 - 7, n.z0 - n1.z0 - 18); U.say(r, far);
  U.ok(far < 0.1 || /Isolation Zone is in the way/.test(r.shadow), 'the shadow says what is in the way: ' + r.shadow); U.ok(far < 0.1 || /to stay clear of Isolation Zone/.test(r.text), 'and so does the message: ' + r.text); await U.key('ControlOrMeta+z', 900); await U.key('ControlOrMeta+z', 900);
  r = await pull('Isolation Zone', 'zone', -9, 17, 'zone'); U.say(r); U.ok(/Production Zone 1 is in the way/.test(r.shadow) && /clear of Production Zone 1/.test(r.text), 'a zone over a zone: ' + r.shadow + ' / ' + r.text);
});
