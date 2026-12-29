// E7: Room details of a turned room with a notch in its wall, 1280 x 720: no lane loses its letter where a dot of the walls stands beside it (Space at the door 30, then 1.9), and no letter lies under what is seen of a dot
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('yE7', async (U) => {
  await U.farm(); await U.edit(); await U.tag('Gestation 1', 'room', 2500);
  const ask = async (t) => { const s = await U.peek(() => { const f = window.__flow, u = f.ui(), b = f.flEl.getBoundingClientRect(), R = [...document.querySelectorAll('[data-pull],[data-wall],[data-corner],[data-rsz]')].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0 && r.width < 60), L = [...f.labels.values()].filter((q) => q.kind === 'lane' && q.roomId === u.roomId); return { all: L.map((q) => q.text).join(''), see: L.filter((q) => q.vis && q.shown).map((q) => q.text).join(''), on: L.filter((q) => q.vis && q.shown && R.some((r) => { const x = (r.left + r.right) / 2 - b.left, y = (r.top + r.bottom) / 2 - b.top; return Math.abs(q.sx - x) < 23 + 9 && Math.abs(q.sy - y) < 17 + 9; })).map((q) => q.text).join('') }; }); await U.shot(t.replace(/[^A-Za-z0-9]+/g, '_')); U.ok(s.see.length === s.all.length && s.all.length >= 5, t + ': letters ' + s.see + ' of ' + s.all); U.ok(!s.on, t + ': none on a dot ' + s.on); };
  const type = async (f, t) => { await U.tap('[data-fl-in="' + f + '"]', 300); await U.key('ControlOrMeta+a', 100); await U.type(t); await U.key('Enter', 1200); };
  await U.tap('[data-fl="rsz:open"]', 900); await U.tap('[data-fl^="rmturn:"]', 1500); await ask('turned');
  await U.tap('[data-fl="shape:open"]', 1200); await U.drag({ x: 292, y: 517 }, { x: 370, y: 490 }); await U.shot('notch'); const n = await U.peek(() => (window.__flow.flRoom().outline || []).length); U.ok(n > 4, 'the wall has a notch: ' + n + ' corners'); await U.tap('[data-fl="shape:close"]', 1200); await ask('notched');
  if (!(await U.has('[data-fl="exact"]'))) await U.tap('[data-fl="rsz:open"]'); if (!(await U.has('[data-fl-in="dw"]'))) await U.tap('[data-fl="exact"]', 900);
  for (const w of ['30', '1.9', '3', '1.2', '6']) { await type('dw', w); await ask('door ' + w); }
  await U.tap('[data-fl="selback"]', 1500); await ask('closed');
}, { vw: 1280, vh: 720 });
