// 07: the card of a new, empty lane starts with the pen types, and first with those the farm uses most; the name waits below and takes no cursor
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('f07', async (U) => {
  await U.farm(); await U.edit();
  const top = () => U.peek(() => { const s = document.querySelector('[data-scroll]'), out = []; if (!s) return out; s.querySelectorAll('div,button,input').forEach((e) => { if (e.matches('[data-pre]')) out.push('type ' + e.querySelector('span span span').textContent); else if (e.matches('[data-fl^="pgrp:"]')) out.push((e.getAttribute('aria-expanded') === 'true' ? 'OPEN ' : 'stage ') + e.getAttribute('data-fl').slice(5)); else if (e.matches('[data-fl-in="name"]')) out.push('NAME'); else if (e.matches('[data-fl="rowsturn"]')) out.push('OTHER WAY'); else if (e.matches('[data-fl^="like"]')) out.push('SAME'); else if (e.matches('[data-fl="dellane"]')) out.push('DELETE'); else if (!e.children.length && e.tagName === 'DIV' && e.textContent.trim()) out.push('# ' + e.textContent.trim()); }); return out; });
  const cursor = () => U.peek(() => { const a = document.activeElement; return a && a.tagName === 'INPUT' ? a.getAttribute('data-fl-in') : ''; });
  // a new room: nothing in it says what it is for
  await U.press('Add room', 900); const z = await U.page.viewportSize(); await U.at(z.width * 0.45, z.height * 0.8, 1600); await U.key('Escape', 500); await U.press('Add lane', 1100); if (await U.has('[data-fl^="spot:"], [data-fl="newlane"]')) await U.tap('[data-fl^="spot:"], [data-fl="newlane"]', 1100); await U.shot('new');
  let t = await top(); U.say(t.join(' · ')); U.ok(/^# Most used/.test(t[0] || ''), 'the first thing on the card: ' + t[0]);
  const used = t.slice(1, t.findIndex((x, i) => i && x[0] === '#')); U.ok(used.length >= 3 && used.length <= 4 && used.every((x) => /^type /.test(x)) && new Set(used).size === used.length, 'three or four types, each once: ' + used.join(', '));
  U.ok(/Gestation stall/.test(used.join()) && /Farrowing/.test(used.join()), 'the ones the farm has most of');
  const at = (k) => t.findIndex((x) => x === k), lastType = t.map((x) => /^(type|stage|OPEN)/.test(x)).lastIndexOf(true); U.ok(at('NAME') > lastType && at('OTHER WAY') > lastType, 'the name and the other way stand below the pen types'); U.ok(t[t.length - 1] === 'DELETE', 'Delete is still the last'); U.ok((await cursor()) === '', 'no cursor in a field');
  // the card works: a letter for the lane, then pens with one click
  await U.tap('[data-fl-in="name"]', 200); await U.key('ControlOrMeta+a', 50); await U.type('K', 200); await U.key('Enter', 600); U.ok(/^K/.test(((await U.state()).room.lanes[0]) || ''), 'the lane can still be named: ' + (await U.state()).room.lanes[0]);
  await U.tap('[data-pre]', 1000); U.ok((await U.state()).room.pens > 0, 'a click on the first type puts pens in: ' + (await U.state()).room.lanes[0]); await U.shot('pens');
  // the sick room: its section is Breeding, its name says what it is for
  await U.tap('[data-fl="back"]', 700); while (await U.A.locator('[data-fl="back"]').first().isVisible().catch(() => false)) await U.tap('[data-fl="back"]', 1200); if (await U.has('[data-tw="no"]')) await U.tap('[data-tw="no"]', 700); await U.tag('Sick', 'room', 1600); await U.press('Add lane', 1100); await U.tap('[data-fl^="spot:"], [data-fl^="endrow:"]', 1200); t = await top(); U.say(t.join(' · ')); await U.shot('sick');
  U.ok(!t.includes('OPEN Breeding and gestation') && !t.includes('stage Sick pigs') , 'the Sick room does not open Breeding and gestation: ' + t.filter((x) => /^OPEN/.test(x)).join()); U.ok(at('NAME') === -1 || (await cursor()) === '', 'no cursor in a field here either');
});
