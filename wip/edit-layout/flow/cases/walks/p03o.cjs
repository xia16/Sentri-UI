// the rest of the table, in a small window (1280x720): a section, a space, a device's code, Custom pen type
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('p03o', async (U) => {
  const T = require('../keys_hand.cjs')(U), K = require('../hold_hand.cjs')(U), P = U.page, on = T.on, at = { x: 700, y: 640 }; await P.setViewportSize({ width: 1280, height: 720 }); await U.farm(); await U.edit(); const t = async (n, k) => (await U.tags(k)).find((q) => q.text === n);
  const sec = async () => { if (!/farm z1/.test(await T.see())) await U.tag('Production Zone 1', 'zone', 1700); if (!/farm z1 s/.test(await T.see())) await U.tag('Nursery', 'sec', 1200); };
  await sec(); U.say('sec', await T.see()); await U.shot('section');
  await T.row('A section', on(sec), { at: at, enter: 'same', rest: true });
  for (let i = 0; i < 4 && !/farm \| undo/.test(await T.see()); i++) await U.key('Escape', 800);
  await U.tag('Nursery 1', 'room', 2200); const home = async () => { await T.undo(); };
  await T.row('A space', on(async () => { await U.press('Add space', 700); const p = await U.pt(200, 900); await U.at(p.x, p.y, 1000); }), { at: at, esc: /lane:0\/1 \| undo:1$/, enter: /lane:0\/1 \| undo:1$/, shot: 'space', clean: home });
  await T.row('A device, its code typed', on(async () => { const d = await K.dev('camera'); await U.at(d.x, d.y, 800); await U.tap('[data-fl-in="dvcode"]', 300); await U.key('Meta+a', 60); await U.type('X9', 150); }), { at: at, esc: /card:dev \| undo:0$/, enter: /undo:1/, clean: home });
});
