// node jobs.cjs [file] : the usual jobs of a day, from Home, with real taps on a 390 x 844 phone.
// Prints for each job: taps, how many of them lie outside the reach of the thumb (upper 45% of the screen), how many need a swipe first because the key is not in sight, what the same job took in round 5, and whether the record is right.
// BAD: the job does not end with the right record (exit 1). MORE: the record is right, but the job takes more taps, more taps out of reach or more swipes than in round 5.
const { chromium } = require('../room-flow/tools/playwright'), { resolve } = require('path'), { pathToFileURL } = require('url');
const FILE = pathToFileURL(resolve(process.argv[2] || 'out/room.html')).href, H = 844;
const has = (f) => `M.log.filter((e) => !e.gone && e.who === 'You').some(${f})`;
/* [name, [taps, out of reach, swipes] in round 5 (rounds/tests-5/jobs.cjs on out/round-5.html), taps, what has to be in the log]. A tap is the text on a key, a selector that starts with . or [ , or # and a number on the keyboard of the phone */
const JOBS = [
  ['Heat check: a sow in heat, from Home', [4, 1, 0], ['Service 1', 'Morning heat check', '.pl:has-text("A02")', 'In heat'], has("(e) => e.do === 'heat' && e.a === 'in' && e.pig === 'A02'")],
  ['Heat check: ten sows, nothing seen, then finish', [15, 1, 0], ['Service 1', 'Morning heat check', '.pl:has-text("A01")', ...Array(9).fill('[data-do=step][data-a=R]'), '[data-do=close]', 'Finish', 'Finish morning heat check'], has("(e) => e.do === 'finish'")],
  ['In heat, breed her now, go on with the check', [7, 1, 0], ['Service 1', 'Morning heat check', '.pl:has-text("A02")', 'In heat', 'Start breeding', 'Record mating', '[data-do=step][data-a=R]'], has("(e) => e.do === 'mate' && e.pig === 'A02'") + " && __u.task === 'heat' && __u.pig === 'A03'"],
  /* three sows are past their hour (A07, B05, C11). B05 is the one in sight when the map opens */
  ['Second mating of a sow that is late', [4, 1, 0], ['Service 1', 'Breeding', '.pl:has-text("B05"):has-text("2nd now")', 'Record 2nd mating'], has("(e) => e.do === 'mate' && e.pig === 'B05'") + " && S(M.rooms.s1, 'B05').m.length === 2"],
  /* the drawer does not lead to a pen (owner, 23 December): the black key on the map does. One tap more than with a row that opened her */
  ['Give a dose', [3, 1, 0], ['Service 1', '.card > .tags .tag[data-a=treat]', '.edge', '.pl:has-text("D04")', 'Given'], has("(e) => e.do === 'did'") + " && !jobs(M.rooms.s1).some((j) => j.kind === 'treat' && j.open)"],
  ['Dose not given: she could not be caught', [5, 1, 0], ['Service 1', '.card > .tags .tag[data-a=treat]', '.edge', '.pl:has-text("D04")', 'Not given', 'Could not catch her'], has("(e) => e.do === 'skip'")],
  ['A drinker breaks where I stand', [7, 1, 1], ['Service 1', 'Morning heat check', '.pl:has-text("A02")', '[data-do=record]', 'Broken', 'Drinker', 'Save'], has("(e) => e.do === 'job' && e.job.kind === 'fix' && e.job.place === 'A02'")],
  ['Find a pig by number', [7, 1, 0], ['Service 1', '[data-do=find]', '#7', '#8', '#1', '#2', '.findv .hit'], "__u.pig === 'D04'"],
  ['Four sows of a pen pregnant', [6, 0, 0], ['Gestation barn', 'Pregnancy check', '.pl:has-text("A01")', 'Pick ?several.*', 'All 4', 'Pregnant'], has("(e) => e.do === 'preg' && e.a === 'yes'")],
  ['Vaccinate a row of stalls', [6, 0, 0], ['Gestation 1', '2 more tasks', 'Vaccination', 'Pick ?several.*', 'All 38', 'Vaccinated'], has("(e) => e.do === 'vac'")],
  /* the birth the room sends her to ("1 birth to look at"): A18, the same sow as in round 5, where she stood first in the list. Now the map leads there, with the amber key */
  ['A piglet is born', [4, 0, 0], ['Farrowing 1', '.rows [data-a=far]', '.edge.up.hot', '.pl:has-text("A18")', '+1 alive'], has("(e) => e.do === 'far' && e.a === 'born' && e.pig === 'A18'")],
  ['A dead piglet in a nursery pen', [6, 0, 0], ['Nursery 1', '.pl:has-text("A02")', '[data-do=record]', 'Dead', 'Found dead', 'Save'], has("(e) => e.do === 'gone' && e.n === 1")],
  ['Feed changed in all pens of a group', [4, 0, 0], ['Gestation 1', '.card > .tags .tag[data-a=feed]', '.card .row.one .hit', 'Changed in all.*'], has("(e) => e.do === 'did'")],
  /* no sheet that asks once more: the room is finished at once, and the message on Home takes it back */
  ['Leave the room', [3, 1, 0], ['Service 2', 'Finish visit'], has("(e) => e.do === 'visit'") + " && __u.view === 'home' && /Undo/.test(document.querySelector('.toast').innerText)"],
];
/* the part of a key that a finger can hit now, when it has come to rest. Null: less than 24 px of it is in sight, she has to swipe first (Playwright would slide it into sight by itself and say nothing) */
const SEEN = async (e) => { let a = '', r = e.getBoundingClientRect(); for (let i = 0; i < 40 && a !== (a = [r.x, r.y, r.width, r.height].join()); i++) { await new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f))); r = e.getBoundingClientRect(); }
  const x = r.x + r.width / 2; let best = [0, 0], from = null; for (let y = Math.ceil(r.top) + 1; y <= r.bottom + 2; y += 2) { const t = y < r.bottom && y >= 0 ? document.elementFromPoint(x, y) : null, on = !!t && e.contains(t); if (on && from === null) from = y; if (!on && from !== null) { if (y - from > best[1] - best[0]) best = [from, y]; from = null; } }
  const m = (best[0] + best[1]) / 2; return best[1] - best[0] < Math.min(24, r.height - 4) ? null : { x: r.width / 2, y: m, dy: m - r.top }; };
(async () => {
  const b = await chromium.launch(); let bad = 0; const out = [];
  await Promise.all(JOBS.map(async ([name, was, taps, want], n) => {
    const p = await b.newPage({ viewport: { width: 390, height: H }, hasTouch: true, isMobile: true }); p.on('pageerror', (e) => { bad++; console.log('ERROR ' + name + ': ' + e.message); }); await p.addInitScript(() => { window.__guard = 0; }); await p.goto(FILE); await p.evaluate(() => document.fonts.ready); let far = 0, swipe = 0, at = '';
    try {
      await p.evaluate(() => __go('home'));
      for (const t of taps) { at = t; if (t[0] === '#') { await p.keyboard.type(t.slice(1)); continue; } const top = await p.locator('.sheet, .findv').count() ? '.layer' : '.phone', q = /^[.[]/.test(t) ? p.locator((/findv/.test(t) ? '' : top + ' ') + t).first() : p.locator(top + ' button').filter({ hasText: new RegExp('(^|\\n)\\s*' + t.replace(/[+]/g, '\\+')) }).first();
        await q.waitFor({ timeout: 5000 }); const see = await q.evaluate(SEEN); if (!see) swipe++; const box = see || await q.boundingBox(); if (box && (see ? see.y : box.y + box.height / 2) < H * .45) far++; await q.tap(see ? { timeout: 5000, position: { x: see.x, y: see.dy } } : { timeout: 5000 }); await p.waitForTimeout(/step/.test(t) ? 60 : 30); }
      const ok = await p.evaluate(want); if (!ok) bad++; out[n] = [!ok ? 'BAD ' : taps.length > was[0] || far > was[1] || swipe > was[2] ? 'MORE' : 'ok  ', taps.length, far, name, was, swipe];
    } catch (e) { bad++; out[n] = ['BAD ', taps.length, far, name + ' | stopped at "' + at + '" ' + e.message.split('\n')[0].slice(0, 90), was, swipe]; }
    await p.close();
  }));
  console.log('       taps  out of reach  swipes  (round 5)'); out.forEach((o) => console.log(o[0] + '   ' + String(o[1]).padStart(3) + '   ' + String(o[2]).padStart(3) + '   ' + String(o[5]).padStart(3) + '   (' + o[4].join(', ') + ')   ' + o[3])); const more = out.filter((o) => o[0] === 'MORE').length;
  console.log((bad ? bad + ' wrong' : 'All ' + JOBS.length + ' jobs end with the right record, ' + out.reduce((s, o) => s + o[1], 0) + ' taps, ' + out.reduce((s, o) => s + o[2], 0) + ' out of reach (round 5: ' + JOBS.reduce((s, o) => s + o[1][0], 0) + ' and ' + JOBS.reduce((s, o) => s + o[1][1], 0) + ')') + (more ? ', ' + more + ' jobs take more than in round 5' : '')); await b.close(); process.exit(bad ? 1 : 0);
})();
