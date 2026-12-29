// round 42, F6: in a single stall Turn is there for what can turn (a drinker of its own: front, left, right), and dragging the trough is no step for Undo
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const P = require(process.env.FLOW + '/tools/pened.cjs');
walk('zF6', async (U) => {
  const st = () => U.peek(() => { const f = window.__flow, e = f.FL.ed, p = e.sel != null ? e.parts[e.sel] : null, g = document.querySelector('[data-guide]'); return { sel: p && p.kind, at: p && p.at, type: p && p.opt && p.opt.type, steps: e.hist.length, turn: !!document.querySelector('[data-fl="ed:turn"]'), kind: [...document.querySelectorAll('[data-fl^="ed:kind:"][aria-pressed="true"]')].map((x) => x.innerText).join(), line: g ? g.innerText.trim() : '', msg: e.msg }; }), box = async (k) => { const d = (await P.drawn(U)).filter((x) => x.k === k)[0]; return d && d.box; };
  await U.farm(); await U.edit(); await U.tag('Gestation 1', 'room', 2200); await U.tag('A', 'lane', 1200); await U.press('Edit pen', 2000);
  await U.tap('[data-fl^="ed:part:"]:has-text("Feeder")', 900); let s = await st(); await U.shot('trough'); U.say(s); U.ok(!s.turn, 'the trough has one place: no Turn'); U.ok(!s.line, 'and no line that says drag: ' + s.line);
  await U.drag(await P.pt(U, 0, 90, 0.25), await P.pt(U, 12, 88, 0.25), { hold: 200 }); s = await st(); U.ok(s.steps === 0, 'dragged a little and let go: ' + s.steps + ' steps'); await U.drag(await P.pt(U, 0, 90, 0.25), await P.pt(U, -30, 0, 0.25), { hold: 200 }); s = await st(); U.ok(s.steps === 0, 'dragged to the side: ' + s.steps + ' steps'); await U.shot('trough2');
  if (await U.has('[data-fl="ed:keep"]')) await U.tap('[data-fl="ed:keep"]', 900); await U.tap('[data-fl^="ed:part:"]:has-text("rinker")', 900); s = await st(); await U.shot('infeed'); U.say(s); U.ok(!s.turn && s.kind === 'Water in the trough', 'water in the trough: no Turn, its kind is marked: ' + s.kind);
  await U.tap('[data-fl="ed:kind:nipple"]', 1000); s = await st(); const n0 = s.steps, seen = []; let b = JSON.stringify(await box('drinker')); U.ok(s.turn, 'a nipple can turn'); await U.shot('nipple');
  for (let i = 0; i < 6; i++) { await U.tap('[data-fl="ed:turn"]', 1000); s = await st(); const c = JSON.stringify(await box('drinker')); if (c === b) U.ok(false, 'turn ' + (i + 1) + ' changed nothing one can see: ' + s.at); b = c; seen.push(s.at + ' ' + c); await U.shot('turn' + (i + 1)); }
  U.say(seen); U.ok(new Set(seen).size === 3 && s.at === 'front' && s.steps === n0 + 6, 'three places, and round again: ' + new Set(seen).size); U.ok(s.kind === 'Nipple', 'its kind stays marked: ' + s.kind);
  await U.tap('[data-fl="ed:undo"]', 900); s = await st(); U.say(s); await U.shot('undo'); U.ok(s.at !== 'front' && s.sel === 'drinker', 'Undo: back at ' + s.at + ', the card is open'); await U.tap('[data-fl="ed:redo"]', 900); s = await st(); U.ok(s.at === 'front', 'Redo: ' + s.at);
  // dragged to a side it is a nipple there, and the line is true
  await U.drag(await P.pt(U, 20, 100, 0.5), await P.pt(U, 32, 0, 0.5), { hold: 200 }); s = await st(); U.say(s); await U.shot('side');
  U.ok(!U.errs.length, 'no page error ' + U.errs[0]);
});
