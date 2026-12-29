// round 42, F2: names with marks of HTML are written as they were typed, everywhere: the parts of a pen, a new pen type, the lists and cards of the room, Farm view
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const P = require(process.env.FLOW + '/tools/pened.cjs');
walk('zF2', async (U) => {
  const T = '<b>Q&"', N = '<i>K&"x', panel = () => U.peek(() => { const p = document.querySelector('[data-edcard]') || document.querySelector('[data-flow] [data-panel]') || document.querySelector('[data-panel]'); return p ? p.innerText : ''; });
  // no element was made from a name, and no text shows a mark twice escaped
  const clean = async (n) => { const r = await U.peek(() => { const bad = []; document.querySelectorAll('b,i').forEach((e) => { if (/Q&|K&/.test(e.textContent) || !e.attributes.length) bad.push(e.outerHTML.slice(0, 60)); }); const t = document.body.innerText; if (/&amp;|&lt;|&quot;/.test(t)) bad.push('escaped twice: ' + /.{0,20}&(amp|lt|quot);.{0,10}/.exec(t)[0]); return bad; }); await U.shot(n); U.ok(!r.length, n + ': ' + r.join(' | ')); };
  await P.open(U, 'Nursery 1');
  for (const k of ['thing', 'area']) { await P.add(U, k, k === 'thing' ? -30 : 30, k === 'thing' ? -40 : 40); await U.tap('[data-fl-in="edarea"]', 400); await U.key('ControlOrMeta+a', 80); await U.type(T + k, 400); await U.key('Enter', 500); const t = await panel(); U.ok(t.split('\n')[0] === T + k, k + ', the title of its card: ' + t.split('\n')[0]); if (k === 'thing') U.ok(/Delete <b>Q&"thing/.test(t), 'and Delete says it: ' + (t.match(/Delete.*/) || [''])[0]); await clean(k); await U.tap('[data-fl="ed:keep"]', 700); }
  let t = await panel(); U.ok(t.indexOf(T + 'thing') >= 0 && t.indexOf(T + 'area') >= 0, 'both in the list of parts'); await clean('list');
  // a line that says the name: a wall put where the thing stands, a free feeder dragged on it
  await U.tap('[data-fl="ed:leave"]', 900); await clean('ask'); if (await U.has('[data-fl="ed:lose"]')) await U.tap('[data-fl="ed:lose"]', 900);
  await U.press('Add pens', 900); await U.press('Custom pen', 1500); await P.start(U, 'grow'); await U.tap('[data-fl-in="edname"]', 300); await U.type(N, 300); await U.key('Enter', 500); await U.tap('[data-fl="ed:save"]', 2000); await clean('saved'); t = await panel(); U.ok(t.indexOf(N) >= 0, 'the new pen type in the list: ' + t.slice(0, 120));
  await U.peek(() => { const e = [...document.querySelectorAll('[data-pre]')].find((q) => q.innerText.indexOf('<i>K&"x') >= 0); if (e) e.setAttribute('data-mine', '1'); }); await U.tap('[data-mine]', 1500); await clean('put'); t = await panel(); U.say(t.slice(0, 200)); if (await U.has('[data-fl="count:ok"]')) await U.tap('[data-fl="count:ok"]', 800); await U.key('Enter', 900); await clean('lane'); t = await panel(); U.ok(t.indexOf(N) >= 0, 'in the card of the lane: ' + t.slice(0, 160).replace(/\n/g, ' '));
  await U.key('Escape', 600); await U.key('Escape', 600); await clean('room'); 
  await U.press('Done', 2500); await clean('done'); await U.tag('Nursery 1', 'room', 2500); await clean('view'); const q = (await U.tags()).find((x) => x.text === 'A'); if (q) { await U.at(q.x, q.y, 1500); await clean('view_lane'); } U.ok(!U.errs.length, 'no page error ' + U.errs[0]);
});
