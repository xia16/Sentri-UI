// D26: Duplicate room of a room with a very long name: the tag on the copy ends in dots, inside the map, and its number is there
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('uD26', async (U) => {
  const H = require(process.env.FLOW + '/tools/u_rooms.cjs')(U); await U.farm(); await U.edit(); await U.tag('Gestation 1', 'room', 2200); await U.tap('[data-fl="rsz:open"]', 900); await H.set('[data-fl-in="rmname"]', 'The big gestation barn on the north side behind the old silo that my father built in the wet year of 1987'); await U.press('Duplicate room', 1600); await U.tap('[data-fl="dup:more"]', 900); await U.shot('1');
  const t = await U.peek(() => { const f = window.__flow, m = f.flEl.getBoundingClientRect(); return [...f.flEl.querySelectorAll('div')].filter((e) => e.style.background === 'rgb(31, 93, 62)' && e.style.height === '24px').map((e) => { const b = e.getBoundingClientRect(); return { l: Math.round(b.left - m.left), w: Math.round(b.width), end: (/\d+$/.exec(e.textContent) || [''])[0], in: b.left >= m.left && b.right <= m.right }; }); });
  U.ok(t.length > 0 && t.every((q) => q.in && q.w < 320 && q.end), 'the tags: ' + JSON.stringify(t));
}, { vw: 1280, vh: 720 });
