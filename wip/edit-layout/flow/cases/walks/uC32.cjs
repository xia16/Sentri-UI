// C32: a walkway goes by Delete on its card and by the Delete key, with one word and an Undo; one through all lanes goes from all of them. Closed by a typed 0 or by its dot it says the same
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), K = require(process.env.FLOW + '/tools/lanes3_lib.cjs');
walk('uC32', async (U) => {
  const st = async () => { const s = await K.see(U); return { t: s.lanes.map((l) => l.name + ' ' + K.str(l)).join('; '), msg: s.msg, past: s.past, pk: s.pk }; }, gaps = (s) => (s.t.match(/\|/g) || []).length / 2;
  await U.farm(); await U.edit(); await U.tag('Gestation 1', 'room'); const s0 = await st();
  const add = async () => { await U.tag('B', 'lane', 1200); await U.press('Add a walkway across', 1000); await U.press('Add the walkway', 1300); await U.press('Walkway 1 m', 1100); return st(); };
  let s = await add(); const n = gaps(s) - gaps(s0); U.say(s.t); U.say(await U.panel()); U.ok(n >= 4, 'the walkway goes through ' + n + ' lanes'); await U.shot('1_card');
  U.ok(await U.has('[data-fl="walkdel"]'), 'its card has Delete walkway');
  if (await U.has('[data-fl="walkdel"]')) { await U.tap('[data-fl="walkdel"]', 1300); s = await st(); U.ok(s.t === s0.t, 'Delete takes it out of every lane: ' + s.t); U.ok(/no walkway/i.test(s.msg), 'it says so: ' + s.msg); await U.shot('2_deleted'); await U.press('Undo', 1200); U.ok(gaps(await st()) === n, 'Undo brings it back in all of them'); await U.key('Meta+Shift+z', 1200); U.ok((await st()).t === s0.t, 'Redo takes it out'); await U.key('Meta+z', 1200); await U.key('Escape', 600); await U.key('Escape', 600); if (!(await U.tags('lane')).length) await U.tag('Gestation 1', 'room'); await U.key('Meta+z', 900); }
  while (gaps(await st()) > gaps(s0)) await U.key('Meta+z', 900);
  for (const k of ['Delete', 'Backspace']) { await add(); await U.key(k, 1200); s = await st(); U.ok(s.t === s0.t && /no walkway/i.test(s.msg), k + ' takes it away and says it: ' + s.msg); await U.key('Meta+z', 900); while (gaps(await st()) > gaps(s0)) await U.key('Meta+z', 900); }
  await add(); await K.set(U, 'ww', '1.5'); await K.set(U, 'ww', '0'); s = await st(); U.ok(s.t === s0.t && /no walkway/i.test(s.msg), 'a typed 0 says it too: ' + s.msg); await U.key('Meta+z', 1000); s = await st(); U.ok(/150/.test(s.t), 'Undo gives the last width back, not the one before: ' + s.t); while (gaps(await st()) > gaps(s0)) await U.key('Meta+z', 900);
  await add(); const d = (await K.dots(U, '[data-gap]'))[0], v = await U.peek(() => { const f = window.__flow, q = f.flScale(f.flRm(), 300, 800); return { x: q.vx, y: q.vy }; }); await U.drag(d, { x: d.x - v.x * 1.6, y: d.y - v.y * 1.6 }, { ms: 1000 }); s = await st(); await U.shot('3_dot'); U.ok(s.t === s0.t && /no walkway/i.test(s.msg) && (await U.peek(() => window.__flow.FL.msgUndo)), 'pushed shut by its dot: the same words, with Undo: ' + s.msg);
  await U.key('Meta+z', 900); U.ok(gaps(await st()) === n, 'one Undo'); await U.key('Meta+z', 900);
  // the number on the lane's own card
  await add(); await U.key('Escape', 500); await U.tag('B', 'lane', 1000); await U.tap('[data-fl="grp:1"]', 600).catch(() => 0); await K.set(U, 'gw:1', '1.4'); s = await st(); U.ok((s.t.match(/140/g) || []).length === n, 'typed on the card of the lane it changes in all of them: ' + s.t); await U.shot('4_lanecard');
});
