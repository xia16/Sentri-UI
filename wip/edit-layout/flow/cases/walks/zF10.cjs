// round 42, F10: as many drinkers are drawn as the card counts, with + pressed again and again, in a pen made shallow, and beside a feeder
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const P = require(process.env.FLOW + '/tools/pened.cjs');
walk('zF10', async (U) => {
  const st = () => U.peek(() => { const f = window.__flow, e = f.FL.ed, i = e.parts.findIndex((p) => p.kind === 'drinker'), p = e.parts[i], o = f.flEdObj(i), b = document.querySelector('[data-edcard]').innerText, del = /Delete (\d+) drinkers/.exec(b); return { n: p.opt.n || 1, at: p.at, drawn: o.children.filter((k) => !k.isMesh).length, card: P(), del: del ? +del[1] : 1, msg: e.msg, l: e.l, steps: e.hist.length }; function P() { const v = document.querySelector('[data-fl-in="eddn"]'); return v ? +v.value : 0; } }), same = (s) => s.n === s.drawn && s.card === s.n && s.del === s.n;
  const more = async (n) => { let s; for (let i = 0; i < n; i++) { await U.tap('[data-fl="ed:dn:1"]', 700); s = await st(); if (!same(s)) { U.ok(false, 'the card says ' + s.card + ', drawn ' + s.drawn + ' ' + JSON.stringify(s)); return s; } } return s; };
  await P.open(U, 'Nursery 1'); await U.press('2 drinkers', 900); const at0 = (await st()).at; let s = await more(9); await U.shot('eleven'); U.say(s); U.ok(same(s) && s.at === at0, s.card + ' on the card, ' + s.drawn + ' drawn, all on the ' + s.at + ' wall');
  await U.tap('[data-fl="ed:kind:bowl"]', 900); s = await st(); await U.shot('bowls'); U.say(s); U.ok(same(s), 'as bowls: ' + s.card + ' on the card, ' + s.drawn + ' drawn'); s = await more(3); await U.shot('bowls2'); U.ok(same(s) && s.at === at0, 'three more: ' + JSON.stringify(s));
  // the last + says why there are no more
  await U.tap('[data-fl="ed:leave"]', 900); if (await U.has('[data-fl="ed:lose"]')) await U.tap('[data-fl="ed:lose"]', 900);
  await U.press('Add pens', 900); await U.press('Custom pen', 1500); await P.start(U, 'floorfed'); await U.press('2 drinkers', 900); s = await more(4); await U.shot('six'); U.ok(same(s) && s.n === 6, 'six: ' + JSON.stringify(s)); await U.tap('[data-fl="ed:keep"]', 700);
  await P.pull(U, 'pen:b', 0, 450); await U.press('6 drinkers', 900); s = await st(); await U.shot('shallow'); U.say(s); U.ok(same(s), 'in the shallow pen: ' + s.card + ' on the card, ' + s.drawn + ' drawn, pen ' + s.l + ' cm deep'); await U.tap('[data-fl="ed:undo"]', 800); await U.shot('undo'); if (await U.has('[data-fl="ed:keep"]')) await U.tap('[data-fl="ed:keep"]', 600); await U.press('6 drinkers', 900); s = await st(); U.ok(same(s) && s.l === 600, 'Undo: ' + JSON.stringify(s));
  // a feeder on the same wall
  await U.tap('[data-fl="ed:keep"]', 600); await P.add(U, 'feeder', -240, 0); if (await U.has('[data-fl="ed:keep"]')) await U.tap('[data-fl="ed:keep"]', 600); await U.press('6 drinkers', 900); s = await st(); await U.shot('feeder'); U.ok(same(s), 'with a feeder on their wall: ' + JSON.stringify(s)); await U.tap('[data-fl="ed:dn:1"]', 700); s = await st(); await U.shot('feeder2'); U.ok(same(s), 'and one more: ' + JSON.stringify(s));
  U.ok(!U.errs.length, 'no page error ' + U.errs[0]);
});
