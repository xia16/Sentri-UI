// Farm view: search (point 02). One button in the bar opens one card with one field: rooms, lanes, pens, pigs by their ID, devices. A row opens the thing as a click on the map does
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('p02', async (U) => {
  const txt = () => U.peek(() => { const p = document.querySelector('[data-zone="panel"]'); return p ? p.innerText.replace(/\s+/g, ' ').trim() : ''; });
  const rows = () => U.peek(() => [...document.querySelectorAll('[data-findlist] [role="option"]')].map((b) => b.innerText.replace(/\s*\n\s*/g, ' | ')));
  const bar = () => U.peek(() => { const b = document.querySelector('[data-a="find"]'); return b ? b.parentElement.innerText.replace(/\s+/g, ' ').trim() : ''; });
  const focus = () => U.peek(() => !!(document.activeElement && document.activeElement.getAttribute('data-findin')));
  const field = () => U.peek(() => { const f = document.querySelector('[data-findin]'); return f ? f.value : null; });
  const open = async () => { await U.press('Search', 500); };
  const ask = async (q) => { if (await field()) { await U.page.keyboard.press('ControlOrMeta+a'); await U.key('Backspace', 100); } await U.type(q, 250); return rows(); };
  await U.farm(); await U.wait(600);
  if (!U.ok(await U.has('[data-a="find"]'), 'there is a search button on the farm')) return;
  await open(); let t = await txt(); U.ok(await focus(), 'the field has the cursor'); U.ok(t === '' && !(await rows()).length, 'nothing else until something is typed: ' + t); await U.shot('empty');
  let r = await ask('B14'); U.say(r); U.ok(r.length === 8 && r.every((x) => /B14/.test(x)), 'B14: every pen of that number'); U.ok(/Gestation 2/.test(r.join()) && /Gestation 1/.test(r.join()), 'and where it is'); await U.shot('b14');
  r = await ask('G2 B14'); U.say(r); U.ok(r.length === 1 && /B14 \| Gestation 2/.test(r[0]), 'G2 B14 is one pen'); r = await ask('Gestation 2 B14'); U.ok(r.length === 1 && /B14 \| Gestation 2/.test(r[0]), 'Gestation 2 B14 too: ' + r);
  await U.key('Enter', 2500); U.ok(!(await U.has('[data-find]')), 'Enter: the card is gone'); U.say(await bar()); U.ok(/^Pen B14/.test(await bar()), 'the pen is picked: ' + await bar()); U.say(await txt()); await U.shot('b14_open');
  const her = /\b(20\d{4})\b/.exec(await txt()); U.ok(!!her && /B14 · Gestation 2/.test(await txt()), 'her card is open');
  await U.key('Escape', 900); await U.key('Escape', 1200); U.ok(/^Gestation/.test(await bar()), 'Esc twice: the section: ' + await bar());
  await open(); r = await ask(her[1].slice(-4)); U.say(r); U.ok(r.some((x) => x.includes(her[1])), 'her last four digits find her'); r = await ask(her[1]); U.ok(r.length === 1 && /Lame · B14 · Gestation 2/.test(r[0]), 'her whole number, and what is the matter with her: ' + r);
  { const b = await U.page.frames().find((f) => /Main/.test(f.url())).locator('#fd-0').boundingBox(); U.ok(b.height >= 44, 'a row is high enough for a finger: ' + b.height); } await U.tap('#fd-0', 2600); t = await txt(); U.ok(t.includes(her[1]) && /B14/.test(t), 'a click on the row: her card'); await U.shot('sow');
  // in a room: what is there comes first, the arrows choose
  await open(); U.ok(await field() === '', 'opened again it is empty'); r = await ask('A7'); U.say(r); U.ok(/A7 \| Gestation 2/.test(r[0]), 'in Gestation 2 its own A7 comes first'); await U.key('ArrowDown', 200); await U.key('ArrowDown', 200); await U.key('ArrowUp', 200); const at = await U.peek(() => { const o = document.querySelector('[aria-selected="true"]'); return o ? o.innerText.replace(/\s*\n\s*/g, ' | ') : ''; }); U.ok(at === r[1], 'the arrows go from row to row: ' + at);
  await U.key('Enter', 2600); U.ok(/^Pen A7/.test(await bar()) && (await txt()).includes(r[1].split(' | ')[1]), 'Enter takes the one that is chosen: ' + (await txt()).slice(0, 80)); await U.shot('second');
  // boars, devices, lanes, sections
  await open(); r = await ask('B504'); U.ok(r.length >= 1 && /^B504 \| Boar · E2 · Gestation 1/.test(r[0]), 'a boar by his ID: ' + r); await U.key('Enter', 2600); U.ok(/B504/.test(await txt()), 'his card'); await U.shot('boar');
  await open(); r = await ask('FD-11872'); U.ok(r.length === 1 && /Feed line 3 \| Gestation 2/.test(r[0]), 'a device by its code: ' + r); await U.key('Enter', 2600); U.ok(/^Feed line/.test(await txt()) && /FD-11872/.test(await txt()), 'its page: ' + (await txt()).slice(0, 80)); await U.shot('device');
  await open(); r = await ask('ammonia'); U.say(r); U.ok(/^Ammonia sensor \| Gestation 2/.test(r[0]) && r.length > 4, 'devices by kind, those of this room first'); r = await ask('lane c'); U.ok(/^Lane C \| Gestation 2/.test(r[0]), 'a lane: ' + r); await U.key('Enter', 1600); U.ok(/^Lane C/.test(await txt()), 'its card'); await U.shot('lane');
  await open(); r = await ask('nurs'); U.say(r); U.ok(/^Nursery \| Section/.test(r[0]) && /^Nursery 1 \| Room/.test(r[1]), 'a section and its rooms'); await U.key('ArrowDown', 200); await U.key('Enter', 1800); U.ok(/^Nursery 1/.test(await bar()) && !(await U.has('[data-find]')), 'the room is open: ' + await bar());
  await open(); r = await ask('isolation'); U.ok(/^Isolation Zone \| Zone/.test(r[0]), 'a zone: ' + r); await U.key('Enter', 1800); U.ok(/^Isolation Zone/.test(await bar()), 'and it is open: ' + await bar()); await U.shot('zone');
  await open(); r = await ask('xyz9'); t = await txt(); U.ok(!r.length && /^Nothing found$/.test(t), 'nothing found is one line: ' + t); await U.shot('none');
  await U.key('Escape', 500); U.ok(!(await U.has('[data-find]')) && /^Isolation Zone/.test(await bar()), 'Esc closes the card and nothing else');
  await U.edit(); U.ok(!(await U.has('[data-a="find"]')) && !(await U.has('[data-find]')), 'not in Edit layout');
});
