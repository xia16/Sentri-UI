// Farm view: rooms of two kinds in one zone and without a section never share a short name: Nur 1 and Fin 1, not 1 and 1 (round 38)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('tB64', async (U) => {
  await U.farm(); await U.edit(); await U.press('Plan', 1500); await U.press('Zoom out', 800); await U.press('Zoom out', 800);
  await U.press('Add zone', 800); await U.drag({ x: 200, y: 200 }, { x: 700, y: 340 }); await U.wait(800); await U.type('Grow'); await U.key('Enter', 900);
  const pens = async (t, n, stage) => { await U.press('Add the first lane', 1200); if (stage) await U.press(stage, 700).catch(() => 0); await U.press(t, 900); await U.type(n); await U.key('Enter', 900); };
  const dup = async (name, more) => { await U.press('Back', 900); if (!(await U.has('[data-fl="dup:open"]'))) { await U.tag(name, 'room', 1800); await U.tap('[data-fl="rsz:open"]', 800); } await U.tap('[data-fl="dup:open"]', 900); for (let i = 0; i < more; i++) await U.tap('[data-fl="dup:more"]', 500); await U.tap('[data-fl="dup:go"]', 1800); };
  await U.press('Add the first room', 2000); await U.type('Nur 1'); await U.key('Enter', 500); await pens('Nursery pen', '13'); await dup('Nur 1', 1);
  await U.press('Add room', 900); await U.at(700, 440, 2300); await U.type('Fin 1'); await U.key('Enter', 500); await pens('Grow-finish pen', '12', 'Finishing, open'); await dup('Fin 1', 0); await U.press('Done', 2800);
  const look = async (what, all) => { await U.hover({ x: 480, y: 800 }, 700); const ids = await U.peek(() => (window.__l3 || window.__flow).M().rooms.filter((r) => /^(Nur|Fin) /.test(r.name)).map((r) => r.id)), t = (await U.tags('room')).filter((q) => ids.includes(q.room)), n = t.map((q) => (/^(Nur|Fin) \d(?=\d\d+ |Empty|$)/.exec(q.text) || [q.text])[0]); U.say(what, t.map((q) => q.text)); await U.shot(what.replace(/\W+/g, '_')); U.ok(new Set(n).size === n.length && !n.some((x) => /^\d+$/.test(x)), what + ': every name is another one'); if (all) U.ok(t.length === ids.length, what + ': all ' + ids.length + ' rooms have a name (' + t.length + ')'); };
  await look('zone in Plan', true); await U.press('3D', 2000); await look('zone in 3D', true); await U.tap('[aria-label="Up one level"]', 2500); await look('farm in 3D', true); await U.press('Plan', 2000); await look('farm in Plan', true);
});
