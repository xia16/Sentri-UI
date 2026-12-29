// round 42, F9 besides: the name written on an area or a thing does not cover a dot, of the part or of the pen
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const P = require(process.env.FLOW + '/tools/pened.cjs');
walk('zF9c', async (U) => {
  const over = () => U.peek(() => { const ds = [...document.querySelectorAll('[data-edpull]')].map((e) => { const b = e.getBoundingClientRect(); return { id: e.getAttribute('data-edpull'), x: b.left + b.width / 2, y: b.top + b.height / 2 }; }), ns = [...document.querySelectorAll('[data-flow] div, div')].filter((e) => !e.children.length && /^(Rack|Lying)/.test(e.textContent) && e.style.pointerEvents === 'none').map((e) => ({ t: e.textContent, r: e.getBoundingClientRect() })); return { dots: ds.length, names: ns.map((n) => n.t), on: ds.filter((d) => ns.some((n) => d.x > n.r.left - 8 && d.x < n.r.right + 8 && d.y > n.r.top - 8 && d.y < n.r.bottom + 8)).map((d) => d.id) }; });
  await P.open(U, 'Nursery 1'); const look = async (n) => { const o = await over(); await U.shot(n); U.ok(o.names.length > 0 && !o.on.length, n + ': ' + JSON.stringify(o)); };
  await P.add(U, 'thing', 40, -40); await U.tap('[data-fl-in="edarea"]', 300); await U.type('Rack', 300); await U.key('Enter', 400); await look('thing'); await U.tap('[data-fl="ed:keep"]', 500);
  await P.add(U, 'area', 40, 40); await U.tap('[data-fl-in="edarea"]', 300); await U.type('Lying area', 300); await U.key('Enter', 400); await look('area'); const n = (await U.peek(() => document.querySelectorAll('[data-edpull]').length)); U.ok(n === 4, 'all four dots of the area: ' + n); await U.tap('[data-fl="ed:keep"]', 500); await look('list');
  U.ok(!U.errs.length, 'no page error ' + U.errs[0]);
});
